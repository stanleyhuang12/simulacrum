import type { RequestHandler } from './$types';
import { json, error } from '@sveltejs/kit';

export const POST: RequestHandler = async (event) => {
    const d = event.locals.session!.meeting;
    if (!d) error(404, 'No deliberation session found.');
    if (d.guardrail_triggered) {
        return json({ type: 'guardrail.triggered', reason: d.guardrail_reason }, { status: 403 });
    }

    const res = await event.request.json();
    const input: string = res.text;
    if (!input || !input.trim()) error(400, 'No transcribed text supplied.');

    const now = new Date();
    const responseAwaitTime = res.responseAwaitTime ? new Date(res.responseAwaitTime) : now;
    const responseStartTime = res.responseStartTime ? new Date(res.responseStartTime) : now;
    const responseEndTime = res.responseEndTime ? new Date(res.responseEndTime) : now;
    d.elapsed_time = d._diffMinSec(d.createdAt, now);

    // The first three replies are scripted. Moderate every third turn after that.
    const turn = d.conversation_turn;
    if (turn >= 3 && turn % 3 === 0) {
        const result = await d._guardrail_moderation(input, event.fetch);
        if (result.triggered) {
            return json({ type: 'guardrail.triggered', reason: result.reason }, { status: 403 });
        }
    }

    const response = await d.panel_discussion(
        input, event.fetch, responseAwaitTime, responseStartTime, responseEndTime
    );
    if (typeof response !== 'string') {
        error(502, 'The lawmaker could not respond. Please try again.');
    }
    return json({
        type: 'automated.response',
        response,
        episodeNumber: d.conversation_turn,
        winddown: d.shouldWindDown()
    });
};
