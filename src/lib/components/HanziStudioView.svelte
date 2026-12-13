<script lang="ts">
	import {
		Progress,
		ProgressIndicator,
		ProgressLabel,
		ProgressTrack,
	} from "@ui-sdk/svelte/progress";
	import { onMount } from "svelte";
	import CharacterDecompositionCard from "#lib/components/CharacterDecompositionCard.svelte";
	import CompoundWordsList from "#lib/components/CompoundWordsList.svelte";
	import MizigeCanvas from "#lib/components/MizigeCanvas.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
	import { COURSE_UNIT_BY_ID } from "#lib/data/course-units";
	import { t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";
	import { studio } from "#lib/state/hanzi-studio.svelte";

	const hintKeys = {
		start: "strokeHintStart",
		end: "strokeHintEnd",
		deviation: "strokeHintDeviation",
	} as const;

	let scope = $state<"unit" | "all">(
		course.activeStep?.step === "hanzi" ? "unit" : "all",
	);

	let current = $derived(studio.current);
	let activeUnit = $derived(
		course.activeStep?.step === "hanzi"
			? (COURSE_UNIT_BY_ID.get(course.activeStep.unitId) ?? null)
			: null,
	);
	let visibleCharacters = $derived.by(() => {
		if (scope === "unit" && activeUnit) {
			const targetSet = new Set(activeUnit.targetCharacters);
			const matched = studio.characters.filter((entry) =>
				targetSet.has(entry.character),
			);
			if (matched.length > 0) return matched;
		}
		return studio.characters;
	});
	let masteredInScope = $derived(
		visibleCharacters.filter((entry) =>
			studio.masteredCharacters.has(entry.character),
		).length,
	);

	let rejectionHint = $derived(
		studio.rejectionReason === null
			? null
			: t().hanziStudio[hintKeys[studio.rejectionReason]],
	);

	onMount(() => {
		void studio.ensureLoaded();
	});
</script>

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	<SectionHeader
		title={t().hanziStudio.title}
		subtitle={t().hanziStudio.subtitle}
	>
		<span class="data-pill px-2.5 py-1 text-xs font-mono tabular-nums font-bold">
			{t().hanziStudio.strokesLabel} {studio.completedStrokes}/{studio.totalStrokes}
		</span>
		<span class="data-pill px-2.5 py-1 text-xs font-mono tabular-nums font-bold bg-card">
			{t().hanziStudio.masteryProgress}: {masteredInScope}/{visibleCharacters.length}
		</span>
	</SectionHeader>

	<StudyGuideBanner module="studio" stepKind="hanzi" />

	<div class="grid items-start gap-6 lg:grid-cols-2">
		<div class="flex flex-col gap-4">
			{#if studio.status === "unavailable"}
				<p class="mech-card p-4 text-sm">{t().hanziStudio.unavailable}</p>
			{:else if studio.status === "offline"}
				<p class="mech-card p-4 text-sm">{t().common.offline}</p>
			{:else}
				<MizigeCanvas disabled={studio.status !== "idle"} />
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-sm font-display font-bold cursor-pointer"
						onclick={() => studio.clear()}
					>
						{t().hanziStudio.clearCanvas}
					</button>
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-sm font-display font-bold disabled:opacity-40 cursor-pointer"
						disabled={studio.playing || studio.audioUnavailable || !current?.syllable}
						onclick={() => void studio.playAudio()}
					>
						{t().common.playAudio}
					</button>
				</div>
				<div class="flex items-center gap-2">
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-sm font-display font-bold cursor-pointer"
						onclick={() => void studio.select(-1)}
					>
						{t().common.previous}
					</button>
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-sm font-display font-bold cursor-pointer"
						onclick={() => void studio.select(1)}
					>
						{t().common.next}
					</button>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-2" role="status" aria-live="polite">
				{#if studio.status === "loading"}
					<span class="data-pill px-2 py-1 text-xs">{t().common.loading}</span>
				{/if}
				{#if studio.audioUnavailable}
					<span class="data-pill px-2 py-1 text-xs">
						{t().common.audioUnavailable}
					</span>
				{/if}
				{#if studio.mastered}
					<span class="data-pill bg-success px-2 py-1 text-xs text-card font-bold">
						{t().hanziStudio.mastered}
					</span>
				{/if}
				{#if studio.feedback === "accepted"}
					<span class="data-pill bg-success px-2 py-1 text-xs text-card font-bold">
						{t().common.valid}
					</span>
				{:else if studio.feedback === "rejected" && rejectionHint}
					<span class="data-pill bg-alert px-2 py-1 text-xs text-card font-bold">
						{rejectionHint}
					</span>
				{/if}
			</div>
		</div>
		<div class="flex flex-col gap-4">
			{#if current}
				<CharacterDecompositionCard
					character={current.character}
					breakdown={current.breakdown}
					source={current.source}
					pinyin={current.pinyin}
					en={current.en}
					es={current.es}
				/>
			{/if}
			{#if studio.compoundWords.length > 0}
				<CompoundWordsList items={studio.compoundWords} />
			{/if}
		</div>
	</div>

	<section class="mech-card p-4 bg-card flex flex-col gap-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex items-center gap-2">
				<h2 class="font-display text-xs font-black uppercase tracking-wider text-ink">
					{t().hanziStudio.characterPicker}
				</h2>
				<span class="font-mono text-xs text-ink-muted tabular-nums">
					{masteredInScope} / {visibleCharacters.length}
				</span>
			</div>
			{#if activeUnit}
				<div class="flex items-center gap-1.5">
					<button
						type="button"
						onclick={() => { scope = "unit"; }}
						aria-pressed={scope === "unit"}
						class="data-pill px-2.5 py-0.5 text-xs font-mono font-bold cursor-pointer {scope === 'unit'
							? 'bg-card text-ink shadow-[1px_1px_0_0_var(--color-ink)]'
							: 'bg-panel text-ink-muted'}"
					>
						{t().hanziStudio.unitCharacters} ({activeUnit.targetCharacters.length})
					</button>
					<button
						type="button"
						onclick={() => { scope = "all"; }}
						aria-pressed={scope === "all"}
						class="data-pill px-2.5 py-0.5 text-xs font-mono font-bold cursor-pointer {scope === 'all'
							? 'bg-card text-ink shadow-[1px_1px_0_0_var(--color-ink)]'
							: 'bg-panel text-ink-muted'}"
					>
						{t().hanziStudio.allCharacters} ({studio.characters.length})
					</button>
				</div>
			{/if}
		</div>

		<Progress value={masteredInScope} max={visibleCharacters.length} class="w-full">
			<ProgressLabel class="sr-only">{t().hanziStudio.masteryProgress}</ProgressLabel>
			<ProgressTrack class="h-2 w-full bg-panel border border-ink overflow-hidden">
				<ProgressIndicator class="h-full bg-success transition-[width] duration-200" />
			</ProgressTrack>
		</Progress>

		<div class="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-0.5">
			{#each visibleCharacters as entry (entry.character)}
				{@const isActive = current?.character === entry.character}
				{@const isMastered = studio.masteredCharacters.has(entry.character)}
				<button
					type="button"
					onclick={() => void studio.selectCharacter(entry.character)}
					aria-pressed={isActive}
					class="relative w-10 h-10 border-[1.5px] border-ink font-hanzi text-lg font-bold flex items-center justify-center cursor-pointer transition-colors {isActive
						? 'bg-ink text-card shadow-[2px_2px_0_0_var(--color-tone-2-strong)]'
						: isMastered
							? 'bg-paper text-ink border-success'
							: 'bg-card text-ink hover:bg-panel'}"
					title="{entry.character} ({entry.pinyin})"
				>
					{entry.character}
					{#if isMastered}
						<span
							aria-hidden="true"
							class="absolute top-0 right-0.5 text-[9px] font-mono text-success leading-none"
						>
							✓
						</span>
					{/if}
				</button>
			{/each}
		</div>
	</section>
</div>
