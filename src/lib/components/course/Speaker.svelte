<script lang="ts">
	let { active }: { active: boolean } = $props();
</script>

<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0">
	{#if active}
		<rect x="5" y="5" width="14" height="14" fill="currentColor" />
	{:else}
		<path d="M11 4 5 9H2v6h3l6 5zM15 8a6 6 0 0 1 0 8M18 4a11 11 0 0 1 0 16" />
	{/if}
</svg>
