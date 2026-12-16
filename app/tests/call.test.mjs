// Run with node --test tests/call.test.mjs on Node 22.18+.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { playSpeech } from '../src/lib/speech.ts';
import { TranscriptionTurn } from '../src/lib/transcription.ts';

test('resuming speech before transcription completes produces one ordered turn', () => {
    const turn = new TranscriptionTurn();
    turn.start('first');
    turn.stop('first');
    turn.start('second');
    turn.stop('second');
    assert.equal(turn.complete('second', ' my proposal.'), undefined);
    assert.equal(turn.complete('first', 'Here is ').text, 'Here is my proposal.');
    assert.equal(turn.pending, false);
    turn.start('first');
    assert.equal(turn.complete('first', 'repeated'), undefined);
    assert.equal(turn.pending, false);
});

test('empty transcripts release the next turn', () => {
    const turn = new TranscriptionTurn();
    turn.start('silence');
    assert.equal(turn.complete('silence', '  ').text, '');
    turn.start('next');
    assert.equal(turn.complete('next', 'Hello').text, 'Hello');
});

function audioClock() {
    const sources = [];
    return {
        sources,
        currentTime: 1,
        createBuffer(channels, length, rate) {
            assert.equal(channels, 1);
            assert.equal(rate, 24000);
            const data = new Float32Array(length);
            return { duration: length / rate, getChannelData: () => data };
        },
        createBufferSource() {
            return {
                connect() {},
                disconnect() {},
                start(time) { this.startTime = time; sources.push(this); },
                stop() { this.stopped = true; }
            };
        }
    };
}

test('stream starts before EOF, preserves split samples and waits for playback', async () => {
    const clock = audioClock();
    const playing = [];
    const { readable, writable } = new TransformStream();
    const writer = writable.getWriter();
    const done = playSpeech(clock, readable, new AbortController().signal, state => playing.push(state));
    await writer.write(Uint8Array.of(0));
    const body = new Uint8Array(3839);
    body[0] = 128;
    await writer.write(body);
    assert.deepEqual(playing, [true]);
    assert.equal(clock.sources[0].buffer.getChannelData(0)[0], -1);
    await writer.write(Uint8Array.of(255, 127));
    await writer.close();
    const [a, b] = clock.sources;
    assert.equal(b.startTime, a.startTime + a.buffer.duration);
    assert.equal(b.buffer.getChannelData(0)[0], 32767 / 32768);
    a.onended();
    assert.deepEqual(playing, [true]);
    b.onended();
    await done;
    assert.deepEqual(playing, [true, false]);
});

test('skipping stops all scheduled audio and cancels the network reader', async () => {
    const clock = audioClock();
    const controller = new AbortController();
    let cancelled = false;
    const stream = new ReadableStream({
        start(c) { c.enqueue(new Uint8Array(9600)); },
        cancel() { cancelled = true; }
    });
    const done = playSpeech(clock, stream, controller.signal, () => {});
    await new Promise(resolve => setImmediate(resolve));
    controller.abort();
    await done;
    assert.ok(cancelled);
    assert.ok(clock.sources.length > 1);
    assert.ok(clock.sources.every(source => source.stopped));
    assert.equal(stream.locked, false);
});
