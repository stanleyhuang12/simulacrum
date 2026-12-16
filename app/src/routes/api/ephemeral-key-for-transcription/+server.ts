import { env } from "$env/dynamic/private";
import type { RequestHandler } from './$types';
import { json } from '@sveltejs/kit';

export const POST: RequestHandler = async () => {
    const apiKey = env.OPENAI_API_KEY?.trim();
    if (!apiKey) {
        return json({ message: "The server is missing OPENAI_API_KEY. Contact the site administrator." }, { status: 503 });
    }

    try {
        const response = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "expires_after": {
                    "anchor": "created_at",
                    "seconds": 900,
                },
                "session": {
                    "type": "transcription",
                    "audio": {
                        "input": {
                            "transcription": {
                                "language": "en",
                                "model": "gpt-4o-mini-transcribe",
                                "prompt": "The following is a conversation between a community advocate with a policymaker and their staff."
                            },
                            "turn_detection": {
                                "type": "server_vad",
                                "threshold": 0.5,
                                "prefix_padding_ms": 300,
                                "silence_duration_ms": 850
                            }
                        }
                    }
                }
            })
        });

        const data = await response.json();
        if (!response.ok || typeof data?.value !== "string" || !data.value.trim()) {
            // The upstream body may include credentials. Only return known messages.
            let message = "OpenAI could not start the transcription session. Please try again later.";
            if (response.status === 401) {
                message = data?.error?.code === "expired_secret_key"
                    ? "The server’s OpenAI API key has expired. The site administrator must replace it."
                    : "OpenAI rejected the server’s API key. Contact the site administrator.";
            } else if (response.status === 403) {
                message = "The server does not have access to OpenAI Realtime. Contact the site administrator.";
            } else if (response.status === 429) {
                message = "The OpenAI usage limit has been reached. Please try again later.";
            }
            return json({ message }, { status: 502 });
        }
        return json({ ephemeralKey: data.value }, { headers: { "Cache-Control": "no-store" } });
    } catch {
        return json({ message: "The server could not reach OpenAI Realtime. Please try again later." }, { status: 502 });
    }
};
