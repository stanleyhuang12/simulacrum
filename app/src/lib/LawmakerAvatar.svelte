<script lang="ts">
    import { tick } from "svelte";
    import { prefersReducedMotion } from "svelte/motion";
    import type { avatarAssets } from "./lawmakers";

    let { avatar, name, speaking }: {
        avatar: NonNullable<ReturnType<typeof avatarAssets>>;
        name: string;
        speaking: boolean;
    } = $props();

    let portraitFailed = $state(false);
    let listeningClip = $state<HTMLVideoElement>();
    let speakingClip = $state<HTMLVideoElement>();
    let listeningReady = $state(false);
    let showSpeaking = $state(false);
    let visibility = $state<DocumentVisibilityState>();

    $effect(() => {
        const listening = listeningClip;
        const talking = speakingClip;
        if (!listening || !talking) return;

        if (visibility !== "visible" || prefersReducedMotion.current) {
            listening.pause();
            talking.pause();
            return;
        }

        // Keep the current loop moving until the next clip plays and fades in.
        // Only the fully covered clip can stop decoding between turns.
        const next = speaking ? talking : listening;
        const previous = speaking ? listening : talking;
        let active = true;
        next.play().then(async () => {
            if (!active) return;
            if (next === listening) listeningReady = true;
            showSpeaking = next === talking;
            await tick();
            await Promise.allSettled(talking.getAnimations().map((animation) => animation.finished));
            if (active) previous.pause();
        }).catch(() => {
            if (!active) return;
            showSpeaking = false;
            if (next === listening) talking.pause();
        });

        return () => { active = false; };
    });
</script>

<svelte:document bind:visibilityState={visibility} />

{#if portraitFailed}
    <span class="initial">{name.slice(0, 1)}</span>
{:else}
    <img src={avatar.portrait} decoding="async" alt={`Simulated portrait of ${name}`} onerror={() => portraitFailed = true} />
{/if}

{#if !prefersReducedMotion.current}
    <video bind:this={listeningClip} aria-hidden="true" src={avatar.listening} muted preload="auto" loop playsinline
        class:visible={listeningReady} onerror={() => listeningReady = false}></video>
    <video bind:this={speakingClip} aria-hidden="true" src={avatar.speaking} muted preload="auto" loop playsinline
        class="speaking" class:visible={showSpeaking}
        onerror={() => showSpeaking = false}></video>
{/if}

<style>
    .initial, video, img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: cover;
        object-position: 50% 34%;
    }
    .initial {
        display: grid;
        place-items: center;
        color: var(--ls-stage-text-muted);
        font-size: 3rem;
    }
    video {
        opacity: 0;
        pointer-events: none;
    }
    video.speaking { transition: opacity 140ms ease; }
    video.visible { opacity: 1; }
</style>
