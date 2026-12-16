<script lang="ts">
    let { title, message, error = false, onClose }: {
        title: string;
        message: string;
        error?: boolean;
        onClose?: () => void;
    } = $props();
</script>

<div class="notice" class:error role={error ? "alert" : "status"}>
    <div>
        <strong>{title}</strong>
        <p>{message}</p>
    </div>
    {#if onClose}
        <button type="button" onclick={onClose} aria-label="Dismiss notification">×</button>
    {/if}
</div>

<style>
    .notice {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 0.75rem;
        padding: 0.9rem 1rem;
        background: var(--ls-accent-soft);
        border-block: 1px solid var(--ls-border);
        overflow-wrap: anywhere;
    }

    strong {
        color: var(--ls-accent);
        font: 600 1.05rem/1.3 var(--ls-serif);
    }

    p {
        margin: 0.2rem 0 0;
        font-size: 0.94rem;
    }

    .error { background: var(--ls-surface-sunken); }
    .error strong { color: var(--ls-danger); }

    button {
        flex: none;
        width: 2rem;
        height: 2rem;
        margin: -0.3rem -0.5rem 0 0;
        border: none;
        background: transparent;
        color: var(--ls-accent);
        font-size: 1.35rem;
        cursor: pointer;
    }

    button:hover { background: var(--ls-surface); }
</style>
