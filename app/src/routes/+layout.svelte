<script lang="ts">
	import "$lib/styles/app.css";

	import type { LayoutProps } from "./$types";

	let { children, data }: LayoutProps = $props();

	// Close active media and clear the displayed report when access expires.
	$effect(() => {
		if (!data.expires) return;
		const timer = setTimeout(() => location.replace("/"), data.expires - Date.now());
		return () => clearTimeout(timer);
	});
</script>

<svelte:window onpageshow={(event) => { if (event.persisted) location.reload(); }} />

<svelte:head>
	<title>Legislative Simulacrum</title>
	<meta
		name="description"
		content="Practice legislative and public policy advocacy with virtual lawmakers."
	/>
</svelte:head>

{@render children?.()}
