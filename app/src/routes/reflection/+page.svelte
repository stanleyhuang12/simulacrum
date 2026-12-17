<script lang="ts">
    import { onDestroy } from 'svelte';
    import { goto } from '$app/navigation';
    import { connectTranscription, TranscriptionTurn } from '$lib/transcription';
    import type { PageProps } from './$types';

    let { data }: PageProps = $props();
    let text = $state('');
    let message = $state('');
    let connecting = $state(false);
    let listening = $state(false);
    let pending = $state(false);
    let submitting = $state(false);
    let stream: MediaStream | undefined;
    let controller: AbortController | undefined;
    let turn = new TranscriptionTurn();
    let timeout: ReturnType<typeof setTimeout>;

    function stop() {
        clearTimeout(timeout);
        controller?.abort();
        stream = undefined;
        turn = new TranscriptionTurn();
        listening = pending = connecting = false;
    }
    onDestroy(stop);

    function receive(event: MessageEvent) {
        const { type, item_id: id, transcript } = JSON.parse(event.data);
        if (type === 'error' || type === 'conversation.item.input_audio_transcription.failed') {
            stop();
            message = 'Live transcription stopped. You can type or try speaking again.';
            return;
        }
        if (!id) return;
        if (type === 'input_audio_buffer.speech_started' || type === 'input_audio_buffer.committed') {
            turn.start(id);
            pending = turn.pending;
        } else if (type === 'conversation.item.input_audio_transcription.completed') {
            turn.start(id);
            const result = turn.complete(id, transcript ?? '');
            if (result?.text) text = [text.trim(), result.text].filter(Boolean).join(' ');
            pending = turn.pending;
        }
    }

    async function toggleMic() {
        message = '';
        if (listening) {
            stream!.getAudioTracks()[0].enabled = false;
            listening = false;
            // Allow the last phrase to arrive before closing the connection.
            pending = true;
            timeout = setTimeout(() => {
                if (!turn.pending) stop();
                else timeout = setTimeout(stop, 8000);
            }, 1200);
            return;
        }

        stop();
        connecting = true;
        controller = new AbortController();
        const { signal } = controller;
        try {
            stream = await connectTranscription(signal, event => {
                if (!signal.aborted) receive(event);
            });
            if (signal.aborted) return;
            stream.getAudioTracks()[0].enabled = true;
            listening = true;
            connecting = false;
        } catch {
            if (signal.aborted) return;
            stop();
            message = 'Could not start live transcription. Check your microphone or type your reflection.';
        }
    }

    async function submitReflection() {
        stop();
        submitting = true;
        message = '';
        try {
            const response = await fetch('/api/manage-user-sensemaking/reflection', {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain', 'X-Session-Id': data.sessionId },
                body: text.trim()
            });
            if (!response.ok) throw new Error();
            await goto(`/feedback/${data.sessionId}`);
        } catch {
            message = 'We could not submit your reflection. Please try again.';
        } finally {
            submitting = false;
        }
    }
</script>

<main class="ls-page ls-page--narrow">
    <p class="ls-eyebrow">Debrief</p>
    <h1>How did that go?</h1>
    <p class="ls-lede">Talk through the meeting out loud or type your reflection. You can edit the text before you continue.</p>
    <section class="ls-card">
        <h2>Prompts to think through</h2>
        <ul>
            <li>What did you say, and what were you trying to achieve?</li>
            <li>How did {data.lawmakerName} respond, and what surprised you?</li>
            <li>What would you do differently next time?</li>
        </ul>
        <label class="ls-field">
            <span>Your reflection</span>
            <textarea class="ls-textarea" bind:value={text} disabled={submitting} autocomplete="off"></textarea>
        </label>
        <div class="controls">
            <button class="ls-btn ls-btn--secondary" onclick={toggleMic}
                disabled={submitting || connecting || (pending && !listening)}>
                {connecting ? 'Connecting…' : listening ? 'Pause microphone' : 'Speak your reflection'}
            </button>
            <span role="status">{listening ? 'Listening…' : pending ? 'Transcribing…' : 'Microphone off'}</span>
        </div>
        <p class="ls-hint">Your reflection appears in your report. The project team won’t receive it.</p>
        {#if message}
            <p class="ls-error" role="alert">{message}</p>
        {/if}
        <div class="controls">
            <button class="ls-btn" onclick={submitReflection}
                disabled={submitting || connecting || listening || pending || !text.trim()}>
                {submitting ? 'Submitting…' : 'Submit and see my feedback'}
            </button>
            <form method="POST" action="/?/end">
                <button class="ls-btn ls-btn--secondary">End session and exit</button>
            </form>
        </div>
    </section>
</main>

<style>
    section { margin-top: 1.5rem; }
    ul { padding-left: 1.2rem; color: var(--ls-text-muted); }
    .controls { display: flex; flex-wrap: wrap; gap: 1rem; align-items: center; margin-top: 1rem; }
    .ls-hint { margin-top: 1.25rem; }
</style>
