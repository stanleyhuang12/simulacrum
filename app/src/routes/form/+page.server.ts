import type { Actions, PageServerLoad } from './$types';
import { redirect, fail } from '@sveltejs/kit';

const required = [
    'username', 'organization', 'policy_topic', 'lawmaker_name',
    'ideology', 'state', 'ethnicity', 'gender', 'age'
];

export const load: PageServerLoad = ({ locals }) => {
    if (locals.session!.meeting) redirect(303, '/');
    return { shareTranscript: locals.session!.shareTranscript };
};

export const actions = {
    submit: async ({ request, fetch, locals }) => {
        const session = locals.session!;
        if (session.meeting) redirect(303, '/');
        const formData = await request.formData();
        const payload = Object.fromEntries(required.map(key => [key, String(formData.get(key) ?? '').trim()]));
        payload.lawmaker_media = formData.get('lawmaker_media') === 'audio' ? 'audio' : 'video';
        const is_missing = required.filter(key => !payload[key]);
        if (is_missing.length) return fail(400, { is_missing, server_error: null });

        const res = await fetch('/api/create-deliberation-instance', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        if (!res.ok) {
            return fail(502, { is_missing, server_error: 'We could not start your session. Please try again.' });
        }
        redirect(303, `/preamble/${session.id}`);
    }
} satisfies Actions;
