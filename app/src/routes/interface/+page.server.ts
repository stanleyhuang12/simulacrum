import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
    const { meeting, id, avatar } = locals.session!;
    if (!meeting) redirect(303, '/form');
    if (meeting.guardrail_triggered) redirect(303, '/forbidden');

    return {
        sessionId: id,
        avatar,
        advocate: { username: meeting._username, organization: meeting._group },
        lawmaker: { name: meeting.lawmaker_name, state: meeting.state, ideology: meeting.ideology },
        policyTopic: meeting.policy_topic,
        conversationTurn: meeting.conversation_turn
    };
};
