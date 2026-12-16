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

## Developing

Run `npm run dev` with `DB_HOST`, `DB_USER`, `DB_PASS` and `DB_NAME` unset or empty
to use SQLite. The app creates `~/.simulacrum/sessions.sqlite` on first use.
Sessions and conversation history persist across restarts and are shared by
local copies of the app under the same user account.

Set `OPENAI_API_KEY` in `app/.env` for the AI features. Restart Vite after editing
the file. To use PostgreSQL, set all four database variables. Production builds
use PostgreSQL. Switching databases does not transfer saved sessions.

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Lawmaker portraits

Open `/form` to preview the 30 fictional lawmakers and their listening and speaking
clips. The [library guide](docs/lawmaker-library-proposal.md) lists the profiles,
matching rules, research-use limits and local rendering instructions.

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

> To deploy your app, you may need to install an [adapter](https://svelte.dev/docs/kit/adapters) for your target environment.
