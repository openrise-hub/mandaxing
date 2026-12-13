<script lang="ts">
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { toneBadgeStyle } from "#lib/data/pinyin";
	import {
		getPinyinChartCell,
		PINYIN_ARTICULATION_GROUPS,
		PINYIN_FINALS,
		PINYIN_INITIALS,
		type PinyinArticulationGroupId,
		type PinyinChartCell,
	} from "#lib/data/pinyin-chart";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { lab } from "#lib/state/tone-lab.svelte";

	const TONES = [1, 2, 3, 4] as const;

	let activeTone = $state<number>(1);
	let activeGroupId = $state<PinyinArticulationGroupId>("all");
	let selectedCell = $state<PinyinChartCell | null>(
		getPinyinChartCell("zh", "i") ?? getPinyinChartCell("m", "a"),
	);

	let activeGuide = $derived(
		PINYIN_ARTICULATION_GROUPS.find((group) => group.id === activeGroupId) ??
			PINYIN_ARTICULATION_GROUPS[0],
	);

	let visibleInitials = $derived.by(() => {
		if (!activeGuide || activeGroupId === "all") return PINYIN_INITIALS;
		const matching = PINYIN_INITIALS.filter((initial) =>
			activeGuide.matchesInitial(initial),
		);
		return matching.length > 0 ? matching : PINYIN_INITIALS;
	});

	let visibleFinals = $derived.by(() => {
		if (!activeGuide || activeGroupId === "all") return PINYIN_FINALS;
		const matching = PINYIN_FINALS.filter((final) =>
			activeGuide.matchesFinal(final),
		);
		return matching.length > 0 ? matching : PINYIN_FINALS;
	});

	function handleToneChange(values: string[]): void {
		const tone = Number(values[0]);
		if (tone >= 1 && tone <= 4) {
			activeTone = tone;
		}
	}

	function handleGroupChange(values: string[]): void {
		const next = values[0];
		if (
			next === "all" ||
			next === "jqx" ||
			next === "zhchshr" ||
			next === "zcs" ||
			next === "umlaut" ||
			next === "nasals"
		) {
			activeGroupId = next;
		}
	}

	function selectAndPlay(cell: PinyinChartCell): void {
		selectedCell = cell;
		const preferred =
			cell.tones.find((variant) => variant.tone === activeTone) ??
			cell.tones[0];
		if (preferred) {
			void lab.playSyllable(cell.syllable, preferred.tone);
		}
	}
</script>

<section class="mech-card p-5 bg-card flex flex-col gap-4">
	<div class="flex flex-col gap-1">
		<h2 class="font-display text-lg font-black text-ink">
			{t().toneLab.chartTitle}
		</h2>
		<p class="font-sans text-xs text-ink-muted">
			{t().toneLab.chartSubtitle}
		</p>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3 border-y border-ink/15 py-3">
		<div class="flex flex-wrap items-center gap-2">
			<span class="font-mono text-xs font-bold uppercase text-ink-muted">
				{t().toneLab.chartFocusGroup}:
			</span>
			<ToggleGroup
				deselectable={false}
				value={[activeGroupId]}
				onValueChange={handleGroupChange}
				aria-label={t().toneLab.chartFocusGroup}
				class="flex flex-wrap items-center gap-1.5"
			>
				{#each PINYIN_ARTICULATION_GROUPS as group (group.id)}
					<Toggle
						value={group.id}
						class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer data-pressed:bg-ink data-pressed:text-card"
					>
						{i18n.locale === "es" ? group.labelEs : group.labelEn}
					</Toggle>
				{/each}
			</ToggleGroup>
		</div>

		<div class="flex flex-wrap items-center gap-2">
			<span class="font-mono text-xs font-bold uppercase text-ink-muted">
				{t().toneLab.chartActiveTone}:
			</span>
			<ToggleGroup
				deselectable={false}
				value={[String(activeTone)]}
				onValueChange={handleToneChange}
				aria-label={t().toneLab.chartActiveTone}
				class="flex items-center gap-1.5"
			>
				{#each TONES as tone (tone)}
					<Toggle
						value={String(tone)}
						style={toneBadgeStyle(tone)}
						class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer opacity-75 data-pressed:opacity-100 data-pressed:ring-2 data-pressed:ring-ink"
					>
						T{tone}
					</Toggle>
				{/each}
			</ToggleGroup>
		</div>
	</div>

	{#if activeGuide}
		<p class="bg-paper border border-ink/20 px-3 py-2 font-sans text-xs text-ink">
			{i18n.locale === "es" ? activeGuide.tipEs : activeGuide.tipEn}
		</p>
	{/if}

	<div class="mech-card p-3 bg-paper flex flex-wrap items-center justify-between gap-3">
		{#if selectedCell}
			{@const currentCell = selectedCell}
			<div class="flex flex-wrap items-center gap-2">
				<span class="font-mono text-xs font-bold uppercase text-ink-muted">
					{t().toneLab.chartSelectedSyllable}:
				</span>
				<span class="data-pill px-2.5 py-0.5 text-sm font-mono font-bold bg-ink text-card">
					{currentCell.display}
				</span>
			</div>
			<div class="flex flex-wrap items-center gap-2">
				{#each currentCell.tones as variant (variant.tone)}
					<button
						type="button"
						onclick={() => void lab.playSyllable(currentCell.syllable, variant.tone)}
						class="mech-btn px-3 py-1 text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer bg-card"
					>
						<span class="px-1.5 py-0.5 text-[10px] border border-ink" style={toneBadgeStyle(variant.tone)}>
							T{variant.tone}
						</span>
						<span>{variant.pinyin}</span>
					</button>
				{/each}
			</div>
		{:else}
			<span class="font-sans text-xs text-ink-muted">
				{t().toneLab.chartClickPrompt}
			</span>
		{/if}
	</div>

	<div class="w-full overflow-x-auto border border-ink bg-card">
		<table class="w-full border-collapse text-center font-mono text-xs">
			<thead>
				<tr class="bg-panel border-b border-ink">
					<th
						scope="col"
						class="sticky left-0 z-10 bg-panel border-r border-ink px-2 py-2 text-[11px] font-bold text-ink uppercase whitespace-nowrap"
					>
						{t().toneLab.chartInitialHeader}
					</th>
					{#each visibleFinals as final (final)}
						<th scope="col" class="border-r border-ink/20 px-2 py-2 font-bold text-ink whitespace-nowrap">
							{final}
						</th>
					{/each}
				</tr>
			</thead>
			<tbody>
				{#each visibleInitials as initial (initial)}
					<tr class="border-b border-ink/15 last:border-b-0">
						<th
							scope="row"
							class="sticky left-0 z-10 bg-paper border-r border-ink px-2.5 py-1.5 font-bold text-ink whitespace-nowrap"
						>
							{initial === "" ? "ø" : initial}
						</th>
						{#each visibleFinals as final (final)}
							{@const cell = getPinyinChartCell(initial, final)}
							{@const isSelected = selectedCell?.syllable === cell?.syllable && cell !== null}
							{@const hasTone = cell?.tones.some((v) => v.tone === activeTone) ?? false}
							<td class="border-r border-ink/15 p-0.5">
								{#if cell}
									{@const variant = cell.tones.find((v) => v.tone === activeTone) ?? cell.tones[0]}
									<button
										type="button"
										onclick={() => selectAndPlay(cell)}
										class="w-full min-w-[46px] px-1.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors {isSelected
											? 'bg-ink text-card'
											: hasTone
												? 'bg-card text-ink hover:bg-paper'
												: 'bg-panel/60 text-ink-muted hover:bg-paper'}"
										title={variant?.pinyin ?? cell.display}
									>
										{cell.display}
									</button>
								{:else}
									<span class="inline-block min-w-[46px] py-1 text-ink-muted/25" aria-hidden="true">·</span>
								{/if}
							</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
