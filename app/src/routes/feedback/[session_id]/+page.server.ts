import type { PageServerLoad } from './$types';
import { redirect } from '@sveltejs/kit';

export const load: PageServerLoad = ({ locals, params }) => {
    const { id, meeting } = locals.session!;
    if (!meeting || id !== params.session_id) redirect(303, '/form');
    return { sessionId: id, review: locals.session!.shareTranscript, shared: !!locals.session!.shared };
};
