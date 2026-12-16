import { redirect } from '@sveltejs/kit';
import { validateAndRetrieveDeliberation } from '$db/+server';
import { sessionAvatar } from '$lib/server/lawmaker-avatar';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies, params }) => {
    const sessionId = cookies.get('session-id-delibs');
    if (!sessionId || sessionId !== params.session_details) redirect(303, '/form');

    const record = await validateAndRetrieveDeliberation(sessionId);
    if (!record) redirect(303, '/form');

    return {
        avatarUrl: sessionAvatar(cookies, sessionId)?.portrait ?? null,
        form: {
            username: record.getDataValue('username'),
            lawmaker_name: record.getDataValue('lawmaker_name'),
            ideology: record.getDataValue('ideology'),
            state: record.getDataValue('state'),
            policy_topic: record.getDataValue('policy_topic')
        }
    };
};
