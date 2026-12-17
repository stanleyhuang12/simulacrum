import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import type { Cookies } from '@sveltejs/kit';
import type { Deliberation } from '$models/+deliberations';
import type { avatarAssets } from '$lib/lawmakers';

export type Session = {
    id: string;
    expires: number;
    shareTranscript: boolean;
    review?: { id: string; lines: string[] };
    shared?: boolean;
    meeting?: Deliberation;
    avatar?: ReturnType<typeof avatarAssets>;
};

const lifetime = 2 * 60 * 60;
const cookie = 'simulacrum-access';
const sessions = new Map<string, Session>();

// Only the random cookie authenticates requests. The ID used in page URLs is public.
export function startSession(cookies: Cookies, shareTranscript: boolean) {
    endSession(cookies);
    const token = randomUUID();
    sessions.set(token, {
        id: randomUUID(),
        expires: Date.now() + lifetime * 1000,
        shareTranscript
    });
    setTimeout(() => sessions.delete(token), lifetime * 1000).unref();
    cookies.set(cookie, token, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: lifetime });
}

export function getSession(cookies: Cookies) {
    const session = sessions.get(cookies.get(cookie) ?? '');
    if (session && session.expires > Date.now()) return session;
}

export function endSession(cookies: Cookies) {
    sessions.delete(cookies.get(cookie) ?? '');
    cookies.delete(cookie, { path: '/' });
}

const failures = new Map<string, number>();
const hash = (value: string) => createHash('sha256').update(value).digest();

export function checkPassword(address: string, password: string, expected: string) {
    const key = hash(address).toString('hex');
    const count = failures.get(key) ?? 0;
    if (count >= 10) return 'limited';
    if (expected && timingSafeEqual(hash(password), hash(expected))) return 'ok';
    if (!count) setTimeout(() => failures.delete(key), 60_000).unref();
    failures.set(key, count + 1);
    return 'incorrect';
}
