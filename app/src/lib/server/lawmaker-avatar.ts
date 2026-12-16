import type { Cookies } from '@sveltejs/kit';
import { avatarAssets, matchLawmaker } from '$lib/lawmakers';

const COOKIE = 'persistent-avatar-cache';

// Scope the choice to the current session and reset it on every new submission.
export function saveAvatar(cookies: Cookies, sessionId: string, fields: Record<string, string>) {
    const person = matchLawmaker(fields);
    if (!person) {
        cookies.delete(COOKIE, { path: '/' });
        return;
    }
    cookies.set(COOKIE, `${sessionId}|${person.id}`, {
        path: '/', httpOnly: true, sameSite: 'lax', maxAge: 7200
    });
}

export function sessionAvatar(cookies: Cookies, sessionId: string) {
    const [owner, id] = (cookies.get(COOKIE) ?? '').split('|');
    return owner === sessionId ? avatarAssets(id) : null;
}
