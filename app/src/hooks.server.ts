import { json, redirect, type Handle } from '@sveltejs/kit';
import { getSession } from '$lib/server/session';

export const handle: Handle = async ({ event, resolve }) => {
    const session = getSession(event.cookies);
    if (!session && event.route.id !== '/') {
        if (event.url.pathname.startsWith('/api/')) {
            return json({ message: 'Enter the session password to continue.' }, {
                status: 401, headers: { 'Cache-Control': 'no-store' }
            });
        }
        redirect(303, '/');
    }

    // A tab from a previous meeting must not read or contribute to the new one.
    const expected = event.request.headers.get('X-Session-Id');
    if (expected && expected !== session?.id) {
        return json({ message: 'This meeting has ended.' }, { status: 409 });
    }
    event.locals.session = session;
    const response = await resolve(event);
    if (!response.headers.has('Cache-Control')) response.headers.set('Cache-Control', 'no-store');
    response.headers.set('Referrer-Policy', 'no-referrer');
    return response;
};
