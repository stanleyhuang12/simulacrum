import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = ({ locals }) => {
    const { id, meeting } = locals.session!;
    if (!meeting) redirect(303, '/form');
    return { sessionId: id, lawmakerName: meeting.lawmaker_name };
};
