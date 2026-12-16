import type { RequestHandler } from './$types';
import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

export const GET: RequestHandler = async () => new Response();

export const POST: RequestHandler = async ({ request }) => {
    const input = (await request.text()).trim();
    if (!input) error(400, 'No message supplied.');

    // The meeting schedules raw samples as they arrive. Keep WAV for other clients.
    const pcm = request.headers.get('accept') === 'audio/pcm';
    const audio = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        signal: request.signal,
        headers: {
            Authorization: `Bearer ${env.OPENAI_API_KEY?.trim()}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: 'gpt-4o-mini-tts',
            input,
            voice: 'alloy',
            instructions: 'Speak in an appropriate and professional manner.',
            response_format: pcm ? 'pcm' : 'wav',
            stream_format: 'audio'
        })
    });

    if (!audio.ok || !audio.body) error(502, 'Could not generate speech.');
    return new Response(audio.body, {
        headers: {
            'Content-Type': pcm ? 'audio/pcm' : 'audio/wav',
            'Cache-Control': 'no-store, no-transform',
            'X-Accel-Buffering': 'no'
        }
    });
};
