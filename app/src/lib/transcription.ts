// A pause can produce multiple Realtime items before the first transcript
// finishes. Keep the speaker's order even if completions arrive in reverse.
export class TranscriptionTurn {
    private segments = new Map<string, { text: string; complete: boolean }>();
    private finished = new Set<string>();
    private started = new Date();
    private stopped?: Date;

    get pending() {
        return this.segments.size > 0;
    }

    start(id: string) {
        if (this.finished.has(id) || this.segments.has(id)) return;
        if (!this.pending) this.started = new Date();
        this.stopped = undefined;
        this.segments.set(id, { text: '', complete: false });
    }

    stop(id: string) {
        if (this.segments.has(id)) this.stopped = new Date();
    }

    complete(id: string, transcript: string) {
        const segment = this.segments.get(id);
        if (!segment || segment.complete) return;
        segment.text = transcript.trim();
        segment.complete = true;
        this.finished.add(id);
        const parts = [...this.segments.values()];
        if (parts.some((part) => !part.complete)) return;

        this.segments.clear();
        return {
            text: parts.map((part) => part.text).filter(Boolean).join(' '),
            start: this.started,
            end: this.stopped ?? new Date()
        };
    }
}

// Both the meeting and reflection use a live, initially muted audio track.
// Aborting also releases the microphone if permission arrives after navigation.
export async function connectTranscription(signal: AbortSignal, receive: (event: MessageEvent) => void) {
    const res = await fetch('/api/ephemeral-key-for-transcription', { method: 'POST', signal });
    const session = await res.json();
    if (!res.ok || !session?.ephemeralKey) {
        throw new TranscriptionError(session?.message || 'Could not start live transcription.');
    }

    signal.throwIfAborted();
    const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }
    });
    const track = stream.getAudioTracks()[0];
    track.enabled = false;
    let peer: RTCPeerConnection | undefined;
    function close() {
        track.stop();
        peer?.close();
    }
    try {
        signal.throwIfAborted();
        signal.addEventListener('abort', close, { once: true });
        peer = new RTCPeerConnection();
        const channel = peer.createDataChannel('oai-events');
        channel.addEventListener('message', receive);
        peer.addTrack(track);
        const offer = await peer.createOffer();
        await peer.setLocalDescription(offer);
        const answer = await fetch('https://api.openai.com/v1/realtime/calls', {
            method: 'POST',
            signal,
            body: offer.sdp,
            headers: {
                Authorization: `Bearer ${session.ephemeralKey}`,
                'Content-Type': 'application/sdp'
            }
        });
        if (!answer.ok) throw new Error('Transcription connection failed.');
        await peer.setRemoteDescription({ type: 'answer', sdp: await answer.text() });
        return stream;
    } catch (error) {
        close();
        throw error;
    }
}

export class TranscriptionError extends Error {}
