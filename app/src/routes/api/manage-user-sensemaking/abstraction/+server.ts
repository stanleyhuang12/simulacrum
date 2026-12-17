import type { RequestHandler } from './$types';
import { error, json } from '@sveltejs/kit';

export const GET: RequestHandler = ({ locals }) => {
    const meeting = locals.session!.meeting;
    if (!meeting) error(404, 'Meeting not found.');
    return json({ data: meeting.userSensemaking.abstraction ?? null, success: true });
};

export const POST: RequestHandler = async ({ locals, request }) => {
    const meeting = locals.session!.meeting;
    if (!meeting) error(404, 'Meeting not found.');
    const { userAbstraction } = await request.json();
    if (!userAbstraction) error(400, 'No abstraction supplied.');
    meeting.logUserAbstraction(userAbstraction);
    return json({ data: meeting.userSensemaking.abstraction });
};
