import type { RequestHandler } from './$types';
import { json, error } from '@sveltejs/kit';

export const GET: RequestHandler = async (event) => {
    const { id, meeting } = event.locals.session!;
    if (!meeting) error(404, 'Deliberation session not found.');
    const transcript = meeting.lawmaker.retrieve_memory('long_term');
    if (!transcript) error(400, 'No conversation history available. Please complete a session first.');

    const feedback = await meeting.trainer_end_of_session(event.fetch);
    if (!feedback) error(502, 'Failed to generate trainer feedback.');
    return json({
        identifier: id,
        username: meeting._username,
        organization: meeting._group,
        policy_topic: meeting.policy_topic,
        lawmaker_name: meeting.lawmaker_name,
        state: meeting.state,
        ideology: meeting.ideology,
        full_transcript: transcript,
        reflection: meeting.userSensemaking.reflection?.trim() || null,
        trainer_agent_feedback: feedback,
        conversation_turns: meeting.conversation_turn,
        timestamp: new Date().toISOString()
    });
};
