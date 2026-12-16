import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';
import { avatarAssets, matchLawmaker } from '$lib/lawmakers';

// Keep the existing response shape for clients that request a portrait directly.
export const POST: RequestHandler = async ({ request }) => {
    const form = await request.json().catch(() => null);
    if (!form || typeof form !== 'object') return json({ data: [] }, { status: 400 });

    const avatar = avatarAssets(matchLawmaker(form)?.id);
    return json({ data: avatar ? [{ url: avatar.portrait }] : [] });
};
