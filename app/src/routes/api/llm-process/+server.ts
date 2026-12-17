import { env } from '$env/dynamic/private';
import type { RequestHandler } from '@sveltejs/kit';
import { json, error } from '@sveltejs/kit';

export const GET: RequestHandler = async () => {
    return new Response("This is a vanilla text/chat completions API call.");
}; 


export const POST: RequestHandler = async ( event ) => {
  try {
    const body = await event.request.json();

    const agentResponse = await event.fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${env.OPENAI_API_KEY}`
      },
      body: JSON.stringify({ ...body, store: false })
    });

    const res = await agentResponse.json();

    return json(res);

  } catch {
    return error(500, "Failed to call OpenAI API"); 
  }
};