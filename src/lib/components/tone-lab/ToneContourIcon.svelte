<script lang="ts">
	interface Props {
		tone: number;
		class?: string;
	}

	let { tone, class: className = "w-8 h-5" }: Props = $props();
</script>

{#if tone === 1}
	<svg class={className} viewBox="0 0 32 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
		<line x1="4" y1="5" x2="28" y2="5" />
	</svg>
{:else if tone === 2}
	<svg class={className} viewBox="0 0 32 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
		<line x1="4" y1="15" x2="28" y2="5" />
	</svg>
{:else if tone === 3}
	<svg class={className} viewBox="0 0 32 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
		<path d="M4 8 L14 16 L28 4" />
	</svg>
{:else if tone === 4}
	<svg class={className} viewBox="0 0 32 20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
		<line x1="4" y1="5" x2="28" y2="15" />
	</svg>
{:else}
	<svg class={className} viewBox="0 0 32 20" fill="currentColor" aria-hidden="true">
		<circle cx="16" cy="10" r="3.5" />
	</svg>
{/if}
