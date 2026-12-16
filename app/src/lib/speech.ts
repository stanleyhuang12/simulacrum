// OpenAI PCM is mono signed 16-bit little-endian audio at 24 kHz.
const sampleRate = 24_000;
const blockBytes = 2 * sampleRate * 0.08;

export async function playSpeech(
    context: AudioContext,
    stream: ReadableStream<Uint8Array>,
    signal: AbortSignal,
    onPlaying: (playing: boolean) => void
) {
    const reader = stream.getReader();
    const sources = new Set<AudioBufferSourceNode>();
    let nextStart = 0;
    let drained: (() => void) | undefined;

    function schedule(bytes: Uint8Array) {
        const samples = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const buffer = context.createBuffer(1, bytes.length / 2, sampleRate);
        const channel = buffer.getChannelData(0);
        for (let i = 0; i < channel.length; i++) {
            channel[i] = samples.getInt16(2 * i, true) / 32768;
        }

        // Use the audio clock so frames stay contiguous across network chunks
        // and the browser can render the camera independently of playback.
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.connect(context.destination);
        source.onended = () => {
            source.disconnect();
            sources.delete(source);
            if (!sources.size) {
                onPlaying(false);
                drained?.();
            }
        };
        const start = Math.max(nextStart, context.currentTime);
        source.start(start);
        nextStart = start + buffer.duration;
        sources.add(source);
        if (sources.size === 1) onPlaying(true);
    }

    function stop() {
        void reader.cancel().catch(() => {});
        for (const source of sources) {
            source.onended = null;
            source.stop();
            source.disconnect();
        }
        sources.clear();
        drained?.();
    }

    signal.addEventListener('abort', stop, { once: true });
    try {
        // Network chunks may split a sample or contain only a few bytes.
        const block = new Uint8Array(blockBytes);
        let used = 0;
        while (!signal.aborted) {
            const { value, done } = await reader.read();
            if (done || signal.aborted) break;
            for (let offset = 0; offset < value.length;) {
                const count = Math.min(block.length - used, value.length - offset);
                block.set(value.subarray(offset, offset + count), used);
                used += count;
                offset += count;
                if (used === block.length) {
                    schedule(block);
                    used = 0;
                }
            }
        }
        if (signal.aborted) return;
        if (used % 2) throw new Error('Incomplete audio sample');
        if (used) schedule(block.subarray(0, used));
        if (!nextStart) throw new Error('Empty audio stream');
        if (sources.size) await new Promise<void>((resolve) => { drained = resolve; });
    } finally {
        signal.removeEventListener('abort', stop);
        stop();
        reader.releaseLock();
    }
}
