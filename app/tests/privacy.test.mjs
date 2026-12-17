import assert from 'node:assert/strict';
import { test } from 'node:test';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createServer } from 'vite';

test('access, consent, review, storage and sign out', async t => {
    const home = mkdtempSync(join(tmpdir(), 'simulacrum-test-'));
    const database = join(home, '.simulacrum', 'sessions.sqlite');
    // Run in the isolated Node test process. Never use the developer's database or AI service.
    Object.assign(process.env, {
        HOME: home, DB_HOST: '', DB_USER: '', DB_PASS: '', DB_NAME: '',
        SIMULACRUM_PASSWORD: 'test-only', OPENAI_API_KEY: 'mock'
    });
    const originalFetch = globalThis.fetch;
    let redactionReady = false;
    globalThis.fetch = async (input, init) => {
        const url = input instanceof Request ? input.url : String(input);
        if (!url.startsWith('https://api.openai.com/')) return originalFetch(input, init);
        const body = await new Request(input, init).json();
        assert.equal(body.store, false);
        if (!body.response_format) return Response.json({ choices: [{ message: { content: 'Coach advice' } }] });
        assert.doesNotMatch(body.messages[1].content, /Jordan|Rivera|Acme|555|@|Michigan|Whitfield/i);
        const content = redactionReady ? JSON.stringify({ identifiers: ['Beacon Street'] }) : 'bad response';
        return Response.json({ choices: [{ message: { content } }] });
    };
    const server = await createServer({ server: { port: 0, host: 'localhost', hmr: false }, logLevel: 'error' });
    t.after(async () => {
        globalThis.fetch = originalFetch;
        await server.close();
        rmSync(home, { recursive: true, force: true });
    });
    await server.listen();
    const origin = 'http://localhost:' + server.httpServer.address().port;
    let cookie = '';
    function request(path, body, type = 'application/json') {
        return fetch(origin + path, {
            redirect: 'manual',
            headers: { origin, cookie, accept: 'text/html', 'content-type': type },
            method: body === undefined ? 'GET' : 'POST',
            body: type === 'application/json' ? JSON.stringify(body) : body
        });
    }
    const form = (path, fields) => request(path, new URLSearchParams(fields), 'application/x-www-form-urlencoded');
    const share = fields => request('/api/transcript', fields);
    for (const path of ['/form', '/interface', '/reflection', '/feedback/test', '/preamble/test']) {
        const response = await request(path);
        assert.equal(response.status, 303);
        assert.equal(response.headers.get('location'), '/');
    }
    assert.equal((await request('/api/ephemeral-key-for-transcription', {})).status, 401);
    const denied = await form('/?/enter', { password: 'bad' });
    assert.equal(denied.status, 400);
    assert.equal(denied.headers.has('set-cookie'), false);

    for (const [optIn, media] of [[false, 'audio'], [true, 'video']]) {
        const entered = await form('/?/enter', { password: 'test-only', shareTranscript: optIn ? 'yes' : '' });
        assert.equal(entered.status, 303);
        assert.match(entered.headers.get('set-cookie'), /HttpOnly/);
        cookie = entered.headers.get('set-cookie').split(';')[0];
        const setup = await form('/form?/submit', {
            username: 'Jordan Rivera', organization: 'Acme', policy_topic: 'Public libraries',
            lawmaker_name: 'Dana Whitfield', ideology: 'Moderate', state: 'Michigan',
            ethnicity: 'asian', gender: 'female', age: '45-54', lawmaker_media: media
        });
        assert.equal(setup.status, 303);
        const sessionId = setup.headers.get('location').split('/').at(-1);
        assert.ok(!cookie.includes(sessionId));
        for (const path of [setup.headers.get('location'), '/interface']) {
            const page = await request(path);
            assert.equal(page.status, 200);
            const html = await page.text();
            if (media === 'audio') {
                assert.doesNotMatch(html, /\/lawmakers\//);
                assert.match(html, /audio only/i);
            } else {
                assert.match(html, /\/lawmakers\/16\/portrait\.jpg/);
            }
        }
        const turn = await request('/api/manage-deliberation-instance', {
            text: 'Jordan Rivera from Acme, Michigan. Contact jordan@example.com or 555-1234. I live on Beacon Street. Support libraries!'
        });
        assert.equal(turn.status, 200);
        const reflection = await request('/api/manage-user-sensemaking/reflection', 'Private reflection', 'text/plain');
        assert.equal(reflection.status, 200);
        const feedback = await request('/api/end-of-call-feedback');
        assert.equal(feedback.headers.get('cache-control'), 'no-store');
        assert.match((await feedback.json()).full_transcript, /Jordan Rivera/);
        assert.equal(existsSync(database), false);
        const prepare = () => share({ sessionId, action: 'prepare' });
        if (!optIn) {
            assert.equal((await prepare()).status, 403);
            assert.equal((await share({ sessionId, action: 'save', confirmed: true })).status, 403);
        } else {
            assert.equal((await prepare()).status, 503);
            assert.equal((await share({ sessionId, action: 'save', confirmed: true, omit: [] })).status, 400);
            redactionReady = true;
            const review = await (await prepare()).json();
            assert.equal(review.lines.length, 2);
            assert.doesNotMatch(review.lines.join(' '), /Jordan|Rivera|Acme|555|@|Michigan|Whitfield|Beacon Street/i);
            const save = { sessionId, action: 'save', reviewId: review.id, omit: [1], transcript: 'untrusted' };
            assert.equal((await share(save)).status, 400);
            assert.equal(existsSync(database), false);
            assert.equal((await share({ ...save, confirmed: true })).status, 200);
            const db = new DatabaseSync(database, { readOnly: true });
            const rows = db.prepare('SELECT * FROM consented_transcripts').all();
            db.close();
            assert.equal(rows.length, 1);
            assert.deepEqual(Object.keys(rows[0]), ['id', 'transcript']);
            assert.notEqual(rows[0].id, sessionId);
            assert.equal(rows[0].transcript, review.lines[0]);
            assert.match(rows[0].transcript, /Support libraries!/);
        }
        const exit = await form('/?/end', {});
        assert.equal(exit.status, 303);
        assert.equal((await request('/api/end-of-call-feedback')).status, 401);
    }
});
