<script lang="ts">
	import type { Component } from "svelte";

	interface Props {
		title: string;
		subtitle?: string | undefined;
		badge?: string | null | undefined;
		stepBadge?: string | undefined;
		visual: Component<{ class?: string }>;
		onclick?: () => void;
		class?: string;
	}

	let {
		title,
		subtitle,
		badge = null,
		stepBadge,
		visual: Visual,
		onclick,
		class: className = "",
	}: Props = $props();

	const uid = $props.id();
	const titleId = `${uid}-title`;
	const subtitleId = `${uid}-subtitle`;
	const badgeId = `${uid}-badge`;

	let describedBy = $derived(
		[subtitle ? subtitleId : null, badge ? badgeId : null]
			.filter(Boolean)
			.join(" ") || undefined,
	);
</script>

<button
	type="button"
	{onclick}
	class="retro-badge-card relative flex flex-col justify-between p-0 cursor-pointer text-left focus-visible:ring-2 focus-visible:ring-offset-2 w-full max-w-[178px] mx-auto rounded-t-none rounded-b-[24px] overflow-hidden {className}"
	aria-labelledby={titleId}
	aria-describedby={describedBy}
>
	<div class="relative w-full bg-card border-b-[1.5px] border-ink px-2 py-2 text-center flex flex-col items-center gap-0.5">
		{#if stepBadge}
			<span
				aria-hidden="true"
				class="absolute top-1 left-1.5 font-mono text-[10px] font-bold text-ink-muted tabular-nums"
			>
				{stepBadge}
			</span>
		{/if}
		<span id={titleId} class="font-display text-sm md:text-base font-black text-ink tracking-tight block text-center uppercase leading-tight">
			{title}
		</span>
		{#if subtitle}
			<span id={subtitleId} class="font-sans text-[11px] text-ink-muted leading-tight line-clamp-1">
				{subtitle}
			</span>
		{/if}
	</div>

	<div class="relative w-full aspect-square bg-ink flex items-center justify-center p-3 sm:p-4 rounded-b-[22px] overflow-hidden">
		{#if badge}
			<span
				id={badgeId}
				class="data-pill absolute top-2 right-2 z-10 px-2 py-0.5 text-[11px] font-bold text-card bg-tone-2-strong shadow-[2px_2px_0_0_var(--color-ink)] tabular-nums"
			>
				{badge}
			</span>
		{/if}
		<Visual class="w-full h-full" />
	</div>
</button>
