import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, params }) => {
    const { id, meeting, avatar } = locals.session!;
    if (!meeting || id !== params.session_details) redirect(303, '/form');

    return {
        avatarUrl: avatar?.portrait ?? null,
        form: {
            username: meeting._username,
            lawmaker_name: meeting.lawmaker_name,
            ideology: meeting.ideology,
            state: meeting.state,
            policy_topic: meeting.policy_topic
        }
    };
};
