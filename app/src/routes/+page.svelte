<script lang="ts">
    import type { PageProps } from './$types';

    let { form }: PageProps = $props();
    let visible = $state(false);
</script>

<svelte:head>
    <title>Before you begin | Legislative Simulacrum</title>
</svelte:head>

<div class="welcome">
    <header>
        <div class="brand">
            <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
                <path d="M3 30h30M5 26h26M7 15h22M9 12a9 9 0 0 1 18 0M18 3V1M9 18v5m6-5v5m6-5v5m6-5v5M2 33h32"/>
            </svg>
            Legislative Simulacrum
        </div>
        <span class="duration">
            <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                <circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>
            </svg>
            About 20 minutes
        </span>
    </header>

    <main>
        <section aria-labelledby="intro">
            <h1 id="intro">Before you begin</h1>
            <p class="ls-lede">Practice making your case to a virtual lawmaker in a one-on-one meeting, then get feedback on your advocacy.</p>

            <div class="notice">
                <span class="icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <circle cx="10" cy="8" r="3.5"/><path d="M3 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M19 3v6m-3-3h6"/>
                    </svg>
                </span>
                <div>
                    <h2>A fictional lawmaker</h2>
                    <p>The AI-generated portrait, voice and responses are fictional. They do not represent any real person or their views. Any resemblance to a real person is coincidental.</p>
                </div>
            </div>
            <div class="notice">
                <span class="icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M9 22h6"/>
                    </svg>
                </span>
                <div>
                    <h2>No audio recordings</h2>
                    <p>We stream your voice to OpenAI for live transcription. This app never records or saves your audio. Your camera preview stays on your device.</p>
                </div>
            </div>
            <div class="notice">
                <span class="icon">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5zM8.5 12l2.5 2.5 5-5"/>
                    </svg>
                </span>
                <div>
                    <h2>Your session data</h2>
                    <p>OpenAI processes the conversation for replies and feedback. The app clears session data when you select “End session” or after two hours. We save only a transcript you approve.</p>
                </div>
            </div>
        </section>

        <form method="POST" action="?/enter" autocomplete="off">
            <div class="access">
                <svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true">
                    <rect x="4.5" y="10" width="15" height="11" rx="2"/><path d="M8 10V7a4 4 0 1 1 8 0v3M12 14v3"/>
                </svg>
                <h2>Session access</h2>
            </div>
            <p>Enter the password provided by your session organizer.</p>
            <label for="password">Session password</label>
            <div class="password">
                <input class="ls-input" id="password" name="password" required
                    type={visible ? 'text' : 'password'} autocomplete="current-password"
                    aria-invalid={!!form?.message} aria-describedby={form?.message ? 'error' : undefined} />
                <button type="button" class="reveal" onclick={() => visible = !visible}
                    aria-label={visible ? 'Hide password' : 'Show password'}>
                    <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
                        <path d="M2 12q10-16 20 0-10 16-20 0z"/><circle cx="12" cy="12" r="3"/>
                        {#if visible}<path d="M3 3l18 18"/>{/if}
                    </svg>
                </button>
            </div>
            {#if form?.message}
                <p class="ls-error" role="alert" id="error">{form.message}</p>
            {/if}

            <label class="choice">
                <input type="checkbox" name="shareTranscript" value="yes" autocomplete="off" />
                <span>
                    <strong>Share a de-identified transcript</strong> (optional)
                    <span class="detail">I’d like to review a copy with identifying details removed. The project team can save it only after I approve it.</span>
                </span>
            </label>

            <button type="submit" class="ls-btn">
                Continue to setup
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                    <path d="M4 12h16m-6-6 6 6-6 6"/>
                </svg>
            </button>
            <p class="ack">By continuing, you acknowledge this disclaimer.</p>
        </form>
    </main>
    <footer>Developed by STRIPED and the University of Michigan</footer>
</div>

<style>
    .welcome {
        width: min(100% - 3rem, 1080px);
        margin: auto;
        min-height: 100svh;
        display: flex;
        flex-direction: column;
        color: var(--ls-text-muted);
    }
    svg {
        fill: none;
        stroke: currentColor;
        stroke-width: 1.7;
        stroke-linecap: round;
        stroke-linejoin: round;
        flex-shrink: 0;
    }
    header, .brand, .duration, .access, .notice, .choice {
        display: flex;
        align-items: center;
        gap: 0.75rem;
    }
    header { justify-content: space-between; padding: 1.5rem 0; border-bottom: 1px solid var(--ls-border); }
    .brand { font: bold 1.28rem var(--ls-serif); color: var(--ls-accent); }
    .duration { gap: 0.45rem; font-size: 0.9rem; }
    main {
        display: grid;
        grid-template-columns: 1.24fr 1fr;
        gap: clamp(2rem, 7vw, 6.5rem);
        align-items: center;
        padding: clamp(2.5rem, 6vw, 5rem) 0;
        margin: auto;
    }
    h1 { font-size: clamp(2.4rem, 4.5vw, 3.4rem); margin-bottom: 0.75rem; }
    p { margin: 0; font-size: 0.95rem; }
    .ls-lede { font-size: 1.1rem; margin-bottom: 2rem; }
    .notice { align-items: flex-start; gap: 1rem; margin-top: 1.4rem; }
    .icon {
        flex: none;
        display: grid;
        place-items: center;
        width: 2.75rem;
        height: 2.75rem;
        border-radius: 50%;
        background: var(--ls-accent-soft);
        color: var(--ls-accent);
    }
    .icon svg { width: 1.4rem; }
    .notice h2 { font: bold 1.05rem/1.5 var(--ls-font); margin-bottom: 0.2rem; }
    form {
        background: #f2f8f7;
        border: 1px solid #cee2df;
        border-radius: 12px;
        padding: clamp(1.5rem, 3vw, 2.5rem);
    }
    .access { margin-bottom: 0.6rem; color: var(--ls-accent); }
    .access h2 { margin: 0; font-size: 1.85rem; }
    label { font-size: 0.93rem; }
    label[for] { display: block; margin: 1.5rem 0 0.35rem; font-weight: 600; }
    .password { position: relative; }
    .ls-input { padding-right: 3rem; min-height: 3rem; font-size: 1rem; border-radius: 5px; }
    .reveal {
        border: 0;
        background: none;
        color: var(--ls-text-muted);
        cursor: pointer;
        display: grid;
        place-items: center;
        position: absolute;
        inset: 0 0 0 auto;
        width: 3rem;
    }
    .choice { margin: 1.5rem 0; align-items: flex-start; cursor: pointer; }
    .choice input { flex: none; width: 1.15rem; height: 1.15rem; margin: 0.16rem 0 0; accent-color: var(--ls-accent); }
    .detail { display: block; margin-top: 0.3rem; font-size: 0.87rem; }
    .ls-error { margin-top: 0.5rem; font-size: 0.88rem; }
    .ls-btn { width: 100%; border-radius: 5px; min-height: 3rem; gap: 0.75rem; }
    .ack, footer { font-size: 0.81rem; color: var(--ls-text-faint); }
    .ack { text-align: center; margin-top: 0.8rem; }
    footer { padding: 1.25rem 0; border-top: 1px solid var(--ls-border); }
    @media (max-width: 800px) {
        .welcome { width: min(100% - 2rem, 560px); }
        main { grid-template-columns: 1fr; padding-block: 2rem; }
        .notice { gap: 0.8rem; }
        .icon { width: 2.25rem; height: 2.25rem; }
        header { flex-wrap: wrap; padding-block: 1rem; }
        .brand { font-size: 1.1rem; gap: 0.5rem; }
        .duration { font-size: 0.82rem; }
    }
</style>
