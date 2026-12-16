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
