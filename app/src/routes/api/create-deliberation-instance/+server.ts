import type { RequestHandler } from './$types';
import { json, error } from '@sveltejs/kit';
import { Deliberation } from '$models/+deliberations';
import { avatarAssets, matchLawmaker } from '$lib/lawmakers';

export const POST: RequestHandler = async ({ locals, request }) => {
    const session = locals.session!;
    const fields = await request.json();
    if (session.meeting) error(409, 'Start a new session to set up another meeting.');

    session.meeting = new Deliberation(
        fields.username, fields.organization, 'deliberations', fields.policy_topic,
        fields.state, 1, fields.ideology, fields.lawmaker_name, new Date(), new Date()
    );
    session.avatar = fields.lawmaker_media === 'audio' ? null : avatarAssets(matchLawmaker(fields)?.id);
    return json({ userID: session.id }, { status: 201 });
};
