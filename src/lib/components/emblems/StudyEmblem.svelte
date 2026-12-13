<script lang="ts">
	import type { Component } from "svelte";

	interface Props {
		title: string;
		visual: Component<{ class?: string }>;
		onclick?: () => void;
		class?: string;
	}

	let {
		title,
		visual: Visual,
		onclick,
		class: className = "",
	}: Props = $props();
</script>

<button
	type="button"
	{onclick}
	class="retro-badge-card flex flex-col justify-between p-0 cursor-pointer text-left focus-visible:ring-2 focus-visible:ring-offset-2 transition-transform w-full max-w-[170px] mx-auto rounded-t-none rounded-b-[24px] overflow-hidden {className}"
	aria-label={title}
>
	<div class="w-full bg-card border-b-[1.5px] border-ink py-2 text-center">
		<span class="font-display text-sm md:text-base font-black text-ink tracking-tight block text-center uppercase">
			{title}
		</span>
	</div>

	<div class="w-full aspect-square bg-[var(--color-ink)] flex items-center justify-center p-3 sm:p-4 rounded-b-[22px] overflow-hidden">
		<Visual class="w-full h-full" />
	</div>
</button>
