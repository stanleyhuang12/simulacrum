import { error, json } from '@sveltejs/kit';
import { prepareReview } from '$lib/server/redact';
import type { RequestHandler } from './$types';

export const POST: RequestHandler = async ({ request, locals, fetch }) => {
    const session = locals.session!;
    const body = await request.json();
    if (!session.shareTranscript || session.id !== body.sessionId) error(403, 'Sharing is off.');
    if (session.shared) return json({ shared: true });
    if (!session.meeting?.conversation_turn) error(400, 'No conversation available.');

    if (body.action === 'prepare') {
        try {
            const lines = await prepareReview(session.meeting, fetch);
            session.review = { id: crypto.randomUUID(), lines };
            return json(session.review);
        } catch {
            error(503, 'Could not remove identifying details. Nothing was shared.');
        }
    }

    // Only accept omissions from the reviewed server copy, never client-supplied text.
    const review = session.review;
    if (body.action !== 'save' || body.confirmed !== true || !review || review.id !== body.reviewId ||
        !Array.isArray(body.omit) || !body.omit.every(Number.isInteger)) {
        error(400, 'Review and confirm the transcript first.');
    }
    const selected = review.lines.filter((_, index) => !body.omit.includes(index));
    if (!selected.length) error(400, 'No lines selected.');
    try {
        const { saveReviewedTranscript } = await import('$db/+server');
        await saveReviewedTranscript(review.id, selected.join('\n'));
    } catch {
        error(503, 'Could not save the reviewed transcript.');
    }
    session.shared = true;
    session.review = undefined;
    return json({ shared: true });
};
