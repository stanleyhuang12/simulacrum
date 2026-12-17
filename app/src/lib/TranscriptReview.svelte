<script lang="ts">
    let { sessionId, shared }: { sessionId: string; shared: boolean } = $props();
    let review = $state<{ id: string; lines: string[] }>();
    let omitted = $state<number[]>([]);
    let confirmed = $state(false);
    let busy = $state(false);
    let saved = $state(false);
    let skipped = $state(false);
    let message = $state('');

    function toggle(index: number) {
        confirmed = false;
        omitted = omitted.includes(index) ? omitted.filter(i => i !== index) : [...omitted, index];
    }

    async function submit(action: 'prepare' | 'save') {
        busy = true;
        message = '';
        try {
            const response = await fetch('/api/transcript', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ sessionId, action, reviewId: review?.id, omit: omitted, confirmed })
            });
            if (!response.ok) throw new Error();
            const result = await response.json();
            if (result.shared) saved = true;
            else review = result;
        } catch {
            message = action === 'prepare'
                ? 'We could not remove identifying details. Nothing was shared.'
                : 'We could not confirm that your transcript was saved. Please try again.';
        } finally {
            busy = false;
        }
    }
</script>

<section class="ls-card">
    <h2>Optional transcript sharing</h2>
    {#if shared || saved}
        <p role="status">The project team received the copy you approved.</p>
    {:else if skipped}
        <p role="status">You skipped sharing. Your report is still available below.</p>
    {:else}
        {#if review}
            <p>Check each line for details that could identify you or someone else. Automatic removal can miss names, places or personal stories. Remove any line you are unsure about.</p>
            <ol>
                {#each review.lines as line, i}
                    <li>
                        <span>{omitted.includes(i) ? 'Line removed' : line}</span>
                        <button class="ls-btn ls-btn--secondary" disabled={busy} onclick={() => toggle(i)}
                            aria-label={`${omitted.includes(i) ? 'Restore' : 'Remove'} line ${i + 1}`}>
                            {omitted.includes(i) ? 'Restore' : 'Remove'}
                        </button>
                    </li>
                {/each}
            </ol>
            <label>
                <input type="checkbox" bind:checked={confirmed} disabled={busy} autocomplete="off"/>
                I’ve checked the remaining lines for identifying details and agree to share this copy with the project team.
            </label>
        {:else}
            <p>OpenAI will help remove identifying details from your conversation. Review the copy before sharing it. Your reflection and feedback stay out of the copy.</p>
        {/if}
        {#if message}<p class="ls-error" role="alert">{message}</p>{/if}
        <div class="actions">
            {#if review}
                <button class="ls-btn" disabled={busy || !confirmed || omitted.length === review.lines.length}
                    onclick={() => submit('save')}>{busy ? 'Sharing…' : 'Share reviewed copy'}</button>
            {:else}
                <button class="ls-btn" disabled={busy} onclick={() => submit('prepare')}>
                    {busy ? 'Removing identifying details…' : 'Review de-identified copy'}
                </button>
            {/if}
            <button class="ls-btn ls-btn--secondary" disabled={busy} onclick={() => skipped = true}>Skip sharing</button>
        </div>
    {/if}
</section>

<style>
    section { margin-bottom: 1.25rem; background: var(--ls-accent-soft); }
    p, label { display: block; max-width: var(--ls-measure); margin-bottom: 0; }
    ol { padding: 0; list-style: none; background: white; }
    li, .actions { display: flex; align-items: center; gap: 0.75rem; }
    li { padding: 0.75rem; border-bottom: 1px solid var(--ls-border); justify-content: space-between; }
    li span { overflow-wrap: anywhere; white-space: pre-wrap; }
    li button { font-size: 0.85rem; padding: 0.4rem 0.75rem; }
    .actions { flex-wrap: wrap; }
    .actions, .ls-error { margin-top: 1rem; }
    input { accent-color: var(--ls-accent); }
</style>
