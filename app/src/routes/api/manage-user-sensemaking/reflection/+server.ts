import type { RequestHandler } from './$types';
import { json, error } from '@sveltejs/kit';

export const GET: RequestHandler = ({ locals }) => {
    const meeting = locals.session!.meeting;
    if (!meeting) error(404, 'Meeting not found.');
    return json(meeting.userSensemaking);
};

export const POST: RequestHandler = async ({ locals, request }) => {
    const meeting = locals.session!.meeting;
    if (!meeting) error(404, 'Meeting not found.');
    const text = (await request.text()).trim();
    if (!text) error(400, 'Please enter a reflection.');
    meeting.logUserReflection(text);
    return json({
        data: meeting.userSensemaking,
        error: null,
        meta: { loggedAt: new Date().toISOString() }
    });
};
