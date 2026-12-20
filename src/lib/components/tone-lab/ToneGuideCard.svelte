<script lang="ts">
	import ToneContourIcon from "#lib/components/tone-lab/ToneContourIcon.svelte";
	import { toneBadgeStyle } from "#lib/data/pinyin";
	import { t } from "#lib/i18n/index.svelte";
	import type { LabMode } from "#lib/state/tone-lab.svelte";

	interface Props {
		mode: LabMode;
		selectedToneFilter: number | null;
		onToggleTone: (tone: number) => void;
	}

	let { mode, selectedToneFilter, onToggleTone }: Props = $props();

	const toneCards = [
		{
			tone: 1,
			badge: "T1",
			colorVar: "var(--color-tone-1)",
			iconClass: "w-8 h-5 text-tone-1-text",
			key: "tone1" as const,
			cueKey: "tone1Cue" as const,
		},
		{
			tone: 2,
			badge: "T2",
			colorVar: "var(--color-tone-2)",
			iconClass: "w-8 h-5 text-tone-2-strong",
			key: "tone2" as const,
			cueKey: "tone2Cue" as const,
		},
		{
			tone: 3,
			badge: "T3",
			colorVar: "var(--color-tone-3)",
			iconClass: "w-8 h-5 text-tone-3",
			key: "tone3" as const,
			cueKey: "tone3Cue" as const,
		},
		{
			tone: 4,
			badge: "T4",
			colorVar: "var(--color-tone-4)",
			iconClass: "w-8 h-5 text-tone-4",
			key: "tone4" as const,
			cueKey: "tone4Cue" as const,
		},
		{
			tone: 0,
			badge: "T0",
			colorVar: "var(--color-tone-neutral)",
			iconClass: "w-8 h-5 text-ink-muted",
			key: "neutral" as const,
			cueKey: "neutralCue" as const,
		},
	];
</script>

{#if mode === "single"}
	<div class="mech-card p-5 flex flex-col gap-4 bg-card">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<div class="flex h-3 w-8 overflow-hidden rounded-xs border border-ink/40">
					<span class="w-1/4 bg-tone-1"></span>
					<span class="w-1/4 bg-tone-2"></span>
					<span class="w-1/4 bg-tone-3"></span>
					<span class="w-1/4 bg-tone-4"></span>
				</div>
				<h3 class="font-display text-base font-bold text-ink">
					{t().toneLab.toneGuideTitle}
				</h3>
			</div>
			<p class="font-sans text-xs text-ink-muted">
				{t().toneLab.toneGuideSubtitle}
			</p>
		</div>

		<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
			{#each toneCards as card (card.tone)}
				<button
					type="button"
					class="mech-btn p-3 flex flex-col gap-1.5 text-left cursor-pointer border-l-4"
					style="border-left-color: {card.colorVar};"
					class:ring-2={selectedToneFilter === card.tone}
					class:ring-action={selectedToneFilter === card.tone}
					aria-pressed={selectedToneFilter === card.tone}
					onclick={() => onToggleTone(card.tone)}
				>
					<div class="flex items-center justify-between">
						<span class="data-pill px-2 py-0.5 text-xs font-bold" style={toneBadgeStyle(card.tone)}>
							{card.badge}
						</span>
						<ToneContourIcon tone={card.tone} class={card.iconClass} />
					</div>
					<div class="font-display text-xs font-bold text-ink">
						{t().toneLab.tones[card.key].name} · {t().toneLab.pitchShapes[card.key]}
					</div>
					<div class="font-sans text-[11px] text-ink-muted leading-tight">
						{t().toneLab[card.cueKey]}
					</div>
				</button>
			{/each}
		</div>
	</div>
{:else if mode === "pairs"}
	<div class="mech-card p-5 flex flex-col gap-4 bg-card">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<div class="flex h-3 w-8 overflow-hidden rounded-xs border border-ink/40">
					<span class="w-1/4 bg-tone-1"></span>
					<span class="w-1/4 bg-tone-2"></span>
					<span class="w-1/4 bg-tone-3"></span>
					<span class="w-1/4 bg-tone-4"></span>
				</div>
				<h3 class="font-display text-base font-bold text-ink">
					{t().toneLab.pairsGuideTitle}
				</h3>
			</div>
			<p class="font-sans text-xs text-ink-muted">
				{t().toneLab.pairsGuideSubtitle}
			</p>
		</div>

		<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
			<div class="mech-card p-3.5 flex flex-col gap-1.5 border-l-4" style="border-left-color: var(--color-tone-3);">
				<div class="font-display text-xs font-bold text-ink flex items-center gap-2">
					<span class="data-pill px-2 py-0.5 text-xs text-card font-bold bg-tone-3">3 + 3</span>
					<span>{t().toneLab.pairsGuideSandhiTitle}</span>
				</div>
				<p class="font-sans text-xs text-ink-muted leading-relaxed">
					{t().toneLab.pairsGuideSandhiDesc}
				</p>
			</div>

			<div class="mech-card p-3.5 flex flex-col gap-1.5 border-l-4" style="border-left-color: var(--color-tone-neutral);">
				<div class="font-display text-xs font-bold text-ink flex items-center gap-2">
					<span class="data-pill px-2 py-0.5 text-xs text-card font-bold bg-ink-muted">T0</span>
					<span>{t().toneLab.pairsGuideNeutralTitle}</span>
				</div>
				<p class="font-sans text-xs text-ink-muted leading-relaxed">
					{t().toneLab.pairsGuideNeutralDesc}
				</p>
			</div>
		</div>
	</div>
{:else}
	<div class="mech-card p-5 flex flex-col gap-4 bg-card">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<div class="flex h-3 w-8 overflow-hidden rounded-xs border border-ink/40">
					<span class="w-1/4 bg-tone-1"></span>
					<span class="w-1/4 bg-tone-2"></span>
					<span class="w-1/4 bg-tone-3"></span>
					<span class="w-1/4 bg-tone-4"></span>
				</div>
				<h3 class="font-display text-base font-bold text-ink">
					{t().toneLab.minimalGuideTitle}
				</h3>
			</div>
			<p class="font-sans text-xs text-ink-muted">
				{t().toneLab.minimalGuideSubtitle}
			</p>
		</div>

		<div class="grid grid-cols-1 md:grid-cols-3 gap-3">
			<div class="mech-card p-3 flex flex-col gap-1.5 border-l-4" style="border-left-color: var(--color-tone-1);">
				<div class="font-display text-xs font-bold text-ink">
					{t().toneLab.minimalGuideAspirationTitle}
				</div>
				<p class="font-sans text-[11px] text-ink-muted leading-relaxed">
					{t().toneLab.minimalGuideAspirationDesc}
				</p>
			</div>

			<div class="mech-card p-3 flex flex-col gap-1.5 border-l-4" style="border-left-color: var(--color-tone-2);">
				<div class="font-display text-xs font-bold text-ink">
					{t().toneLab.minimalGuideSibilantsTitle}
				</div>
				<p class="font-sans text-[11px] text-ink-muted leading-relaxed">
					{t().toneLab.minimalGuideSibilantsDesc}
				</p>
			</div>

			<div class="mech-card p-3 flex flex-col gap-1.5 border-l-4" style="border-left-color: var(--color-tone-4);">
				<div class="font-display text-xs font-bold text-ink">
					{t().toneLab.minimalGuideTonesTitle}
				</div>
				<p class="font-sans text-[11px] text-ink-muted leading-relaxed">
					{t().toneLab.minimalGuideTonesDesc}
				</p>
			</div>
		</div>
	</div>
{/if}
