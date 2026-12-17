# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project in the current directory
npx sv create

# create a new project in my-app
npx sv create my-app
```

## Access and privacy

Set `SIMULACRUM_PASSWORD` and `OPENAI_API_KEY` in the untracked `app/.env` file for
development. Use a strong, unique password. Restart Vite after changes. Set the
same private environment variables on the production server and serve over HTTPS.
The disclaimer is public at `/`. Without a password configured, entry is disabled.
The server checks access to all other pages and API routes. Static assets such as
fictional portraits are public.

A successful login opens one meeting. The app keeps session data in server memory
until the participant ends the session, starts a new one, or two hours pass.
Closing a tab alone does not sign out. Restarting the server clears active sessions.
Use a single Node process or route each participant to the same process throughout
their session. No database is required for the default flow.

In meeting setup, choose **With video** or **Audio only** for the lawmaker.
Audio only replaces the lawmaker’s portrait and clips with an initial.
Your camera starts off in both modes. **Start video** shows a local preview
without changing the lawmaker’s setting. **Stop video** releases the camera.

The browser streams microphone audio to OpenAI for live transcription.
The app creates no audio recordings. Conversation text is sent
to OpenAI for replies, moderation, speech and feedback. These app-level retention
controls do not configure provider retention or hosting logs. Downloaded reports
include the original transcript and display name.

Transcript sharing is off by default. Participants who opt in can prepare a copy
on the report page. The server removes speaker labels and known identifiers,
then asks OpenAI to flag identifying phrases. Automatic redaction can miss details.
The participant can remove lines and must approve the copy before it is saved.
The database receives only the reviewed text and a separate random key. The app
does not automatically delete approved copies. No historical database records
or old browser recordings are deleted by this change.

Development uses SQLite at `~/.simulacrum/sessions.sqlite` for approved copies
when all database settings are empty. For production or to use PostgreSQL locally,
set `DB_HOST`, `DB_USER`, `DB_PASS` and `DB_NAME`. The app creates the
`consented_transcripts` table on the first approved save. A failed redaction or
database connection leaves the private report available.

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Lawmaker portraits

Enter through `/` and open `/form` to preview the 30 fictional lawmakers and their listening and speaking
clips. The [library guide](docs/lawmaker-library-proposal.md) lists the profiles,
matching rules, research-use limits and local rendering instructions.

## Tests

Run `npm run check` and `node --test tests/*.test.mjs` on Node 22.18 or newer.
The privacy integration test uses a temporary database and mocked OpenAI responses.

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
