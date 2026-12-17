import { fail, redirect } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';
import { checkPassword, endSession, startSession } from '$lib/server/session';
import type { Actions } from './$types';

export const actions = {
    enter: async ({ request, cookies, getClientAddress }) => {
        const password = env.SIMULACRUM_PASSWORD;
        if (!password?.trim()) {
            return fail(503, { message: 'Access is not configured. Please contact the session organizer.' });
        }
        const data = await request.formData();
        const result = checkPassword(getClientAddress(), String(data.get('password') ?? ''), password);
        if (result === 'limited') {
            return fail(429, { message: 'Too many attempts. Please try again in a minute.' });
        }
        if (result !== 'ok') {
            return fail(400, { message: 'Incorrect password. Check with your session organizer and try again.' });
        }
        startSession(cookies, data.get('shareTranscript') === 'yes');
        redirect(303, '/form');
    },
    end: ({ cookies }) => {
        endSession(cookies);
        redirect(303, '/');
    }
} satisfies Actions;
