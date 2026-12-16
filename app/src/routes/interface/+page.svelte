<script lang="ts">
    import LawmakerAvatar from "$lib/LawmakerAvatar.svelte";
    import { playSpeech } from "$lib/speech";
    import { TranscriptionTurn } from "$lib/transcription";
    import Notification from "$models/Notification.svelte";
    import { onMount, onDestroy, tick } from "svelte";
    import { goto } from "$app/navigation";
    import { fade } from "svelte/transition";
    import type { PageProps } from "./$types";

    let { data }: PageProps = $props();

    /* ----------------------------------------------------------------- state */

    type CallStatus =
        | "connecting"
        | "muted"
        | "listening"
        | "transcribing"
        | "thinking"
        | "speaking"
        | "error";

    type Line = { speaker: "you" | "lawmaker"; text: string };

    let replyAudio = $state<AbortController>();
    const statusCopy: Record<CallStatus, string> = $derived({
        connecting: "Connecting…",
        muted: "Your mic is off",
        listening: "Listening",
        transcribing: "Transcribing…",
        thinking: replyAudio ? "Starting audio…" : "Preparing response…",
        speaking: `${data.lawmaker.name} is speaking`,
        error: "Meeting interrupted"
    });

    let status = $state<CallStatus>("connecting");
    let transcript = $state<Line[]>([]);
    let errorMessage = $state<string | null>(null);
    let winddown = $state(false);
    let micOn = $state(false);
    let mirrored = $state(false);
    let cameraBusy = $state(false);
    let cameraError = $state<string | null>(null);
    let cameraIds = $state<string[]>([]);
    let cameraId: string | undefined;
    let ending = $state(false);
    let transcriptEl = $state<HTMLDivElement | null>(null);

    /* The mic is a live input; the status is derived from what the system is doing. */
    const busy = $derived(
        status === "connecting" || status === "thinking" || status === "speaking"
    );

    /* ------------------------------------------------------------- media/rtc */

    let audioStream = $state<MediaStream | undefined>(undefined);
    let videoStream = $state<MediaStream>();
    const camOn = $derived(Boolean(videoStream));
    let videoElem = $state<HTMLVideoElement | null>(null);
    let playback: AudioContext | undefined;
    const call = new AbortController();
    const turn = new TranscriptionTurn();

    let peerConnection: RTCPeerConnection | null = null;
    let dc: RTCDataChannel | null = null;

    let awaitTime = new Date();

    onMount(async () => {
        navigator.mediaDevices?.addEventListener("devicechange", refreshCameras);
        try {
            const res = await fetch("/api/ephemeral-key-for-transcription", { method: "POST", signal: call.signal });
            const session = await res.json();
            if (!res.ok || !session?.ephemeralKey) {
                status = "error";
                errorMessage = session?.message || "Could not start OpenAI Realtime transcription. Please reload the page.";
                return;
            }
            if (ending) return;
            await establishOAIConnection(session.ephemeralKey);
            if (ending) return;
            status = "muted";
        } catch (err) {
            closeAudioConnection();
            if (ending) return;
            status = "error";
            errorMessage = err instanceof DOMException && ["NotAllowedError", "NotFoundError", "NotReadableError"].includes(err.name)
                ? "Check your microphone connection and browser permissions, then reload the page."
                : "The browser could not connect to OpenAI Realtime. Check your network and reload the page.";
            return;
        }
        if (!ending && !camOn) startCamera();
    });

    onDestroy(() => teardown());

    async function establishOAIConnection(ephemeralKey: string) {
        /* Start muted — the advocate opts in before anything is transcribed. */
        audioStream = await navigator.mediaDevices.getUserMedia({
            audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
        });
        if (ending) {
            closeAudioConnection();
            return;
        }
        audioStream.getAudioTracks().forEach((t) => (t.enabled = false));
        micOn = false;

        const pc = new RTCPeerConnection();
        peerConnection = pc;
        dc = pc.createDataChannel("oai-events");
        dc.addEventListener("message", receiveEmittedEvents);

        pc.addTrack(audioStream.getTracks()[0]);

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
            method: "POST",
            signal: call.signal,
            body: offer.sdp,
            headers: {
                Authorization: `Bearer ${ephemeralKey}`,
                "Content-Type": "application/sdp"
            }
        });

        if (!sdpResponse.ok) {
            throw new Error(`SDP negotiation failed: ${sdpResponse.status}`);
        }

        await pc.setRemoteDescription({ type: "answer", sdp: await sdpResponse.text() });

        awaitTime = new Date();
    }

    /* --------------------------------------------------------------- controls */

    function toggleMic() {
        if (!audioStream || busy) return;

        const next = !micOn;
        audioStream.getAudioTracks().forEach((t) => (t.enabled = next));
        micOn = next;
        status = next ? "listening" : "muted";
        if (next) {
            if (!turn.pending) awaitTime = new Date();
            // Unlock audio on the user gesture, before the first asynchronous reply.
            try {
                playback ??= new AudioContext({ latencyHint: "interactive" });
                void playback.resume().catch(() => {});
            } catch {
                // Text replies remain available on browsers without Web Audio.
            }
        }
    }

    async function refreshCameras() {
        if (!videoStream || !navigator.mediaDevices?.enumerateDevices) return;
        const devices = await navigator.mediaDevices.enumerateDevices().catch(() => []);
        cameraIds = devices.filter((d) => d.kind === "videoinput" && d.deviceId).map((d) => d.deviceId);
    }

    function stopCamera() {
        videoStream?.getTracks().forEach((track) => track.stop());
        videoStream = undefined;
        if (videoElem) videoElem.srcObject = null;
    }

    async function openPreview(lens: MediaTrackConstraints) {
        // Only the microphone goes to WebRTC. This is a small local preview.
        try {
            return await navigator.mediaDevices.getUserMedia({
                video: {
                    ...lens,
                    width: { ideal: 640, max: 640 },
                    height: { ideal: 480, max: 480 },
                    frameRate: { ideal: 20, max: 20 }
                }
            });
        } catch (err) {
            // Some cameras expose fixed resolutions or frame rates.
            if (ending || !(err instanceof DOMException) || err.name !== "OverconstrainedError") throw err;
            return navigator.mediaDevices.getUserMedia({
                video: { ...lens, width: 640, height: 480, frameRate: 20 }
            });
        }
    }

    async function startCamera(nextId?: string) {
        if (cameraBusy || ending) return;
        cameraBusy = true;
        cameraError = null;
        // Mobile browsers may require releasing the current lens before switching.
        stopCamera();
        try {
            const preferred = cameraId ? { deviceId: { ideal: cameraId } } : { facingMode: "user" };
            let stream: MediaStream;
            try {
                stream = await openPreview(nextId ? { deviceId: { exact: nextId } } : preferred);
            } catch (err) {
                if (!nextId || ending || (err instanceof DOMException && err.name === "NotAllowedError")) throw err;
                stream = await openPreview(preferred);
                cameraError = "The selected camera is unavailable. Your video has resumed.";
            }
            if (ending || !videoElem) {
                stream.getTracks().forEach((track) => track.stop());
                return;
            }
            videoStream = stream;
            videoElem.srcObject = stream;
            const track = stream.getVideoTracks()[0];
            cameraId = track.getSettings().deviceId;
            track.onended = () => {
                if (videoStream !== stream) return;
                stopCamera();
                cameraError = "The camera disconnected. Select Start video to reconnect.";
            };
            refreshCameras();
        } catch {
            cameraError = "Check your camera connection and browser permissions, then select Start video. You can continue with audio only.";
        } finally {
            cameraBusy = false;
        }
    }

    function switchCamera() {
        const current = cameraIds.indexOf(cameraId ?? "");
        startCamera(cameraIds[(current + 1) % cameraIds.length]);
    }

    /* ------------------------------------------------------ transcription in */

    function receiveEmittedEvents(evt: MessageEvent) {
        if (ending) return;
        try {
            const event = JSON.parse(evt.data);
            if (event.type === "error") {
                errorMessage = "Realtime reported a transcription error. If this continues, reload the meeting.";
                return;
            }

            const id = event.item_id;
            if (busy || !id) return;
            switch (event.type) {
                case "input_audio_buffer.speech_started":
                case "input_audio_buffer.committed":
                case "conversation.item.input_audio_transcription.started":
                    if (micOn) {
                        turn.start(id);
                        if (turn.pending) status = "transcribing";
                    }
                    break;
                case "input_audio_buffer.speech_stopped":
                    turn.stop(id);
                    break;
                case "conversation.item.input_audio_transcription.failed":
                case "conversation.item.input_audio_transcription.completed": {
                    const failed = event.type.endsWith(".failed");
                    if (failed) errorMessage = "Some speech could not be transcribed. Please repeat it.";
                    // Some sessions deliver only the completed transcription.
                    if (micOn) turn.start(id);
                    const result = turn.complete(id, failed ? "" : event.transcript ?? "");
                    if (!result) return;
                    if (result.text) void processUserInput(result.text, result.start, result.end);
                    else status = micOn ? "listening" : "muted";
                    break;
                }
            }
        } catch (err) {
            console.error("Error handling Realtime event:", err);
        }
    }

    async function appendLine(line: Line) {
        transcript = [...transcript, line];
        await tick();
        transcriptEl?.scrollTo({ top: transcriptEl.scrollHeight, behavior: "smooth" });
    }

    /* ------------------------------------------------------------ agent turn */

    async function processUserInput(text: string, startTime: Date, endTime: Date) {
        /* Hold the mic closed for the whole turn so the agent's voice is not
           transcribed back as the advocate. */
        audioStream?.getAudioTracks().forEach((t) => (t.enabled = false));
        status = "thinking";
        errorMessage = null;
        void appendLine({ speaker: "you", text });

        try {
            const res = await fetch("/api/manage-deliberation-instance", {
                signal: call.signal,
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                    text,
                    responseAwaitTime: awaitTime.toISOString(),
                    responseStartTime: startTime.toISOString(),
                    responseEndTime: endTime.toISOString()
                })
            });

            if (ending) return;
            if (res.status === 403) {
                teardown();
                goto("/forbidden");
                return;
            }

            if (!res.ok) {
                throw new Error(await res.text());
            }

            const payload = await res.json();

            if (ending) return;
            if (payload.type === "guardrail.triggered") {
                teardown();
                goto("/forbidden");
                return;
            }

            winddown = Boolean(payload.winddown);
            void appendLine({ speaker: "lawmaker", text: payload.response });
            await playAgentResponse(payload.response);
        } catch (err) {
            if (ending) return;
            console.error("Error processing text:", err);
            errorMessage = "The lawmaker could not respond just then. Please try saying that again.";
        } finally {
            if (!ending) restoreMic();
        }
    }

    async function playAgentResponse(text: string) {
        const controller = new AbortController();
        replyAudio = controller;
        try {
            if (!playback || playback.state !== "running") throw new Error("Playback unavailable");
            const res = await fetch("/api/text-to-speech", {
                method: "POST",
                signal: controller.signal,
                headers: { "Content-Type": "text/plain", Accept: "audio/pcm" },
                body: text
            });

            if (!res.ok || !res.body || !res.headers.get("content-type")?.startsWith("audio/pcm")) {
                throw new Error("Speech request failed");
            }
            await playSpeech(playback, res.body, controller.signal, (playing) => {
                status = playing ? "speaking" : "thinking";
            });
        } catch {
            if (!controller.signal.aborted) {
                errorMessage = "Audio unavailable. You can read the reply in the transcript and continue speaking.";
            }
        } finally {
            replyAudio = undefined;
        }
    }

    function restoreMic() {
        awaitTime = new Date();
        if (micOn && audioStream) {
            audioStream.getAudioTracks().forEach((t) => (t.enabled = true));
            status = "listening";
        } else {
            status = "muted";
        }
    }

    /* ----------------------------------------------------------------- teardown */

    function closeAudioConnection() {
        dc?.close();
        dc = null;

        if (peerConnection) {
            peerConnection.getSenders().forEach((s) => s.track?.stop());
            peerConnection.close();
            peerConnection = null;
        }

        audioStream?.getTracks().forEach((t) => t.stop());
        audioStream = undefined;
        micOn = false;
    }

    function teardown() {
        ending = true;
        if (typeof navigator !== "undefined") {
            navigator.mediaDevices?.removeEventListener("devicechange", refreshCameras);
        }
        call.abort();
        replyAudio?.abort();
        void playback?.close();
        playback = undefined;
        closeAudioConnection();
        stopCamera();
    }

    function completeSimulation() {
        teardown();
        goto("/reflection");
    }
</script>

<div class="call">
    <header class="call-header">
        <div>
            <p class="topic">{data.policyTopic}</p>
            <p class="subtitle">
                Meeting with {data.lawmaker.name} from {data.lawmaker.state}
            </p>
        </div>
        <div class="status" data-status={status}>
            {#if busy}<span class="ls-spinner"></span>{:else}<span class="dot"></span>{/if}
            <span>{statusCopy[status]}</span>
        </div>
    </header>

    {#if errorMessage}
        <Notification error title="Meeting connection" message={errorMessage} />
    {/if}

    {#if cameraError}
        <Notification error title="Camera access" message={cameraError} onClose={() => (cameraError = null)} />
    {/if}

    {#if winddown}
        <Notification
            title="Meeting ending soon"
            message={`Please summarize your request for ${data.lawmaker.name} before leaving the call.`}
        />
    {/if}

    <div class="stage">
        <div class="tiles">
            <figure class="tile" class:active={status === "speaking"}>
                {#if data.avatar}
                    {#key data.avatar.portrait}
                        <LawmakerAvatar avatar={data.avatar} name={data.lawmaker.name} speaking={status === "speaking"} />
                    {/key}
                {:else}
                    <div class="tile-placeholder" aria-hidden="true">
                        {data.lawmaker.name?.slice(0, 1) ?? "?"}
                    </div>
                {/if}
                <figcaption>
                    <span class="name">{data.lawmaker.name}</span>
                    <span class="meta">{data.lawmaker.state}</span>
                </figcaption>
            </figure>

            <figure class="tile" class:active={status === "listening" || status === "transcribing"}>
                <!-- svelte-ignore a11y_media_has_caption -->
                <video bind:this={videoElem} class:mirrored autoplay playsinline muted></video>
                {#if !camOn}
                    <div class="tile-placeholder camera-off" aria-hidden="true">
                        {data.advocate.username?.slice(0, 1) ?? "?"}
                    </div>
                {/if}
                <figcaption>
                    <span class="name">
                        {data.advocate.username}
                        {#if !micOn}<span class="muted-pill">muted</span>{/if}
                    </span>
                    <span class="meta">{data.advocate.organization}</span>
                </figcaption>
            </figure>
        </div>

        <aside class="transcript-panel">
            <h2>Transcript</h2>
            <div class="transcript" bind:this={transcriptEl}>
                {#if transcript.length === 0}
                    <p class="transcript-empty">
                        The transcript will appear here when you begin speaking.
                    </p>
                {/if}
                {#each transcript as line}
                    <div class="line line--{line.speaker}">
                        <span class="line-speaker">
                            {line.speaker === "you" ? "You" : data.lawmaker.name}
                        </span>
                        <p>{line.text}</p>
                    </div>
                {/each}
                {#if status === "thinking" && !replyAudio}
                    <div class="line line--lawmaker pending" transition:fade>
                        <span class="line-speaker">{data.lawmaker.name}</span>
                        <p><span class="ls-spinner"></span> Preparing response…</p>
                    </div>
                {/if}
            </div>
        </aside>
    </div>

    <div class="controls">
        {#if replyAudio}
            <button class="control" onclick={() => replyAudio?.abort()}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M5 4l12 8-12 8zM19 4v16" />
                </svg>
                Skip audio
            </button>
        {:else}
            <button
                class="control"
                class:on={micOn}
                onclick={toggleMic}
                disabled={busy || !audioStream}
                aria-pressed={micOn}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <rect x="9" y="3" width="6" height="12" rx="3" />
                    <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
                    {#if !micOn}<path d="M3 3l18 18" />{/if}
                </svg>
                {micOn ? "Mute" : "Unmute"}
            </button>
        {/if}

        <button class="control" class:on={camOn} onclick={() => camOn ? stopCamera() : startCamera()}
            disabled={cameraBusy || ending || status === "connecting"} aria-pressed={camOn}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="2" y="6" width="14" height="12" rx="2" />
                <path d="M16 10l6-3v10l-6-3" />
                {#if !camOn}<path d="M3 3l18 18" />{/if}
            </svg>
            {cameraBusy ? "Starting…" : camOn ? "Stop video" : "Start video"}
        </button>

        <button class="control" class:on={mirrored && camOn} onclick={() => (mirrored = !mirrored)}
            disabled={!camOn} aria-pressed={mirrored} title="Flip your preview horizontally">
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5 2 19h6ZM16 5l6 14h-6ZM12 3v18" />
            </svg>
            Mirror video
        </button>

        {#if cameraIds.length > 1}
            <button class="control" onclick={switchCamera} disabled={!camOn}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M4 11a8 8 0 0 1 14-4l2 2m0-5v5h-5M20 13a8 8 0 0 1-14 4l-2-2m0 5v-5h5" />
                </svg>
                Switch camera
            </button>
        {/if}

        <button class="control control--leave" onclick={completeSimulation} disabled={ending}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5" />
            </svg>
            Leave call
        </button>
    </div>

    {#if !micOn && status === "muted" && transcript.length === 0}
        <p class="hint" transition:fade>
            Select <strong>Unmute</strong> to introduce yourself. Pause briefly after speaking
            to allow {data.lawmaker.name} to respond.
        </p>
    {/if}
</div>

<style>
    .call {
        width: min(100% - 2rem, 1200px);
        margin-inline: auto;
        padding-block: clamp(1rem, 3vw, 2rem);
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }

    .call-header {
        display: flex;
        flex-wrap: wrap;
        gap: 1rem;
        align-items: center;
        justify-content: space-between;
    }

    .topic {
        margin: 0;
        font: 400 1.55rem/1.25 var(--ls-serif);
        color: var(--ls-accent);
        max-width: 60ch;
    }

    .subtitle {
        margin: 0.15rem 0 0;
        color: var(--ls-text-muted);
        font-size: 0.88rem;
    }

    .status {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.4rem 0.85rem;
        border-radius: var(--ls-radius);
        border: 1px solid var(--ls-border-strong);
        background: var(--ls-surface);
        font-size: 0.85rem;
        font-weight: 600;
        overflow-wrap: anywhere;
    }

    .status .dot {
        width: 0.55rem;
        height: 0.55rem;
        border-radius: 50%;
        background: var(--ls-text-faint);
    }

    .status[data-status="listening"],
    .status[data-status="transcribing"] {
        color: var(--ls-success);
        border-color: var(--ls-success);
        background: var(--ls-success-soft);
    }

    .status[data-status="listening"] .dot,
    .status[data-status="transcribing"] .dot {
        background: var(--ls-success);
        animation: pulse 1.6s ease-in-out infinite;
    }

    .status[data-status="speaking"],
    .status[data-status="thinking"],
    .status[data-status="connecting"] {
        color: var(--ls-accent);
        border-color: var(--ls-accent);
        background: var(--ls-accent-soft);
    }

    .status[data-status="error"] {
        color: var(--ls-danger);
        border-color: var(--ls-danger);
        background: var(--ls-surface);
    }

    @keyframes pulse {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.25; }
    }

    /* ------------------------------------------------------------ the stage */

    .stage {
        display: grid;
        grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
        gap: 1rem;
        align-items: stretch;
    }

    .tiles {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
        gap: 1rem;
        padding: 1rem;
        background: var(--ls-stage);
        border: 1px solid var(--ls-stage-border);
        border-radius: var(--ls-radius-lg);
    }

    .tile {
        position: relative;
        margin: 0;
        border-radius: var(--ls-radius);
        overflow: hidden;
        background: var(--ls-stage-raised);
        border: 2px solid transparent;
        transition: border-color 0.2s ease;
        aspect-ratio: 4 / 3;
    }

    .tile.active { border-color: var(--ls-seafoam); }

    .tile video.mirrored { transform: scaleX(-1); }

    .tile video {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
    }

    .tile-placeholder {
        position: absolute;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 3rem;
        font-weight: 700;
        color: var(--ls-stage-text-muted);
        background: var(--ls-stage-raised);
        text-transform: uppercase;
    }

    .tile figcaption {
        position: absolute;
        left: 0;
        right: 0;
        bottom: 0;
        display: flex;
        flex-direction: column;
        gap: 0.1rem;
        padding: 1.75rem 0.75rem 0.6rem;
        background: linear-gradient(to top, rgb(6 32 40 / 92%), transparent);
        color: var(--ls-stage-text);
    }

    .tile .name {
        font-weight: 650;
        font-size: 0.92rem;
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }

    .tile .meta {
        font-size: 0.78rem;
        color: var(--ls-stage-text-muted);
    }

    .muted-pill {
        font-size: 0.68rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        padding: 0.1rem 0.4rem;
        border-radius: var(--ls-radius);
        background: rgba(255, 255, 255, 0.16);
    }

    @media (max-width: 880px) {
        .stage { display: contents; }
        .transcript-panel { order: 1; }
    }

    @media (max-width: 560px) {
        .tiles {
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.5rem;
            padding: 0.5rem;
        }

        .tile { aspect-ratio: 3 / 4; }
        .tile figcaption { padding: 2rem 0.4rem 0.4rem; }
        .tile .name { flex-wrap: wrap; gap: 0.2rem; font-size: 0.82rem; }
        .tile .meta { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    }

    /* -------------------------------------------------------- transcript */

    .transcript-panel {
        display: flex;
        flex-direction: column;
        min-height: 0;
        background: var(--ls-surface);
        border: 1px solid var(--ls-border);
        border-radius: var(--ls-radius-lg);
        padding: 1rem;
    }

    .transcript-panel h2 {
        font-size: 1.4rem;
        margin-bottom: 0.75rem;
    }

    .transcript {
        flex: 1;
        overflow-y: auto;
        max-height: min(48vh, 420px);
        display: flex;
        flex-direction: column;
        gap: 0.85rem;
        scroll-behavior: smooth;
    }

    .transcript-empty {
        color: var(--ls-text-faint);
        font-size: 0.88rem;
    }

    .line-speaker {
        display: block;
        font-size: 0.72rem;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--ls-text-faint);
        margin-bottom: 0.2rem;
    }

    .line p {
        margin: 0;
        font-size: 0.92rem;
        padding: 0.55rem 0.75rem;
        border-radius: var(--ls-radius);
        background: var(--ls-surface-sunken);
    }

    .line--you p {
        background: var(--ls-accent-soft);
    }

    .line.pending p {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--ls-text-faint);
    }

    /* --------------------------------------------------------- controls */

    .controls {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        justify-content: center;
    }

    .control {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        justify-content: center;
        padding: 0.65rem 1rem;
        font: inherit;
        font-weight: 600;
        font-size: 0.92rem;
        border-radius: var(--ls-radius);
        border: 1px solid var(--ls-border-strong);
        background: var(--ls-surface);
        color: var(--ls-text);
        cursor: pointer;
        transition: background-color 0.15s ease, border-color 0.15s ease;
    }

    .control svg {
        width: 1.2rem;
        height: 1.2rem;
        fill: none;
        stroke: currentColor;
        stroke-width: 1.8;
        stroke-linecap: round;
        stroke-linejoin: round;
    }

    @media (max-width: 780px) {
        .controls {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 0.5rem;
        }

        .control { padding-inline: 0.3rem; }
        .control--leave:nth-child(odd) { grid-column: 1 / -1; }
    }

    .control:hover:not(:disabled) { background: var(--ls-surface-sunken); }

    .control.on {
        border-color: var(--ls-success);
        color: var(--ls-success);
        background: var(--ls-success-soft);
    }

    .control:disabled {
        opacity: 0.5;
        cursor: not-allowed;
    }

    .control--leave {
        border-color: var(--ls-accent);
        color: var(--ls-on-accent);
        background: var(--ls-accent);
    }

    .control--leave:hover:not(:disabled) { background: var(--ls-accent-hover); }

    .hint {
        text-align: center;
        color: var(--ls-text-muted);
        font-size: 0.88rem;
        max-width: 52ch;
        margin-inline: auto;
    }
</style>
