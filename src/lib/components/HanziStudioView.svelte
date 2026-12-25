<script lang="ts">
	import {
		Progress,
		ProgressIndicator,
		ProgressLabel,
		ProgressTrack,
	} from "@ui-sdk/svelte/progress";
	import { Toggle } from "@ui-sdk/svelte/toggle";
	import { onMount } from "svelte";
	import CharacterDecompositionCard from "#lib/components/CharacterDecompositionCard.svelte";
	import CompoundWordsList from "#lib/components/CompoundWordsList.svelte";
	import MizigeCanvas from "#lib/components/MizigeCanvas.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
	import { COURSE_UNIT_BY_ID } from "#lib/data/course-units";
	import { getRadicalGroup, RADICAL_GROUPS } from "#lib/data/radicals";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";
	import { studio } from "#lib/state/hanzi-studio.svelte";

	const hintKeys = {
		start: "strokeHintStart",
		end: "strokeHintEnd",
		deviation: "strokeHintDeviation",
	} as const;

	let scope = $state<"unit" | "all" | "radical">(
		course.activeStep?.step === "hanzi" ? "unit" : "all",
	);
	let selectedRadical = $state<string>(RADICAL_GROUPS[0]?.radical ?? "");
	let demoPlaying = $state(false);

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
		if (scope === "radical") {
			const group = getRadicalGroup(selectedRadical);
			if (group) return group.characters;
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

	function handleSelectCharacter(char: string): void {
		demoPlaying = false;
		void studio.selectCharacter(char);
	}

	function handleStep(delta: number): void {
		demoPlaying = false;
		void studio.select(delta);
	}

	function handleClear(): void {
		demoPlaying = false;
		studio.clear();
	}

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
		<div class="flex min-w-0 flex-col gap-4">
			{#if studio.status === "unavailable"}
				<p class="mech-card p-4 text-sm">{t().hanziStudio.unavailable}</p>
			{:else if studio.status === "offline"}
				<p class="mech-card p-4 text-sm">{t().common.offline}</p>
			{:else}
				<MizigeCanvas
					disabled={studio.status !== "idle"}
					{demoPlaying}
					onDemoStop={() => {
						demoPlaying = false;
					}}
				/>
			{/if}
			<div class="flex flex-wrap items-center justify-between gap-2">
				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold cursor-pointer"
						onclick={handleClear}
					>
						{t().hanziStudio.clearCanvas}
					</button>
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold disabled:opacity-40 cursor-pointer"
						disabled={!studio.strokeData || studio.status !== "idle"}
						onclick={() => {
							demoPlaying = !demoPlaying;
						}}
					>
						{demoPlaying ? t().hanziStudio.stopDemo : t().hanziStudio.watchDemo}
					</button>
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold disabled:opacity-40 cursor-pointer"
						disabled={studio.playing || studio.audioUnavailable || !current?.syllable}
						onclick={() => void studio.playAudio()}
					>
						{t().common.playAudio}
					</button>
					<Toggle
						pressed={studio.blindMode}
						onPressedChange={(next) => {
							demoPlaying = false;
							studio.setBlindMode(next);
						}}
						class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold cursor-pointer data-pressed:bg-ink data-pressed:text-card"
					>
						{t().hanziStudio.blindRecall}
					</Toggle>
					{#if studio.blindMode && studio.completedStrokes < studio.totalStrokes}
						<button
							type="button"
							class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold bg-paper cursor-pointer"
							onclick={() => studio.revealHint()}
						>
							{t().hanziStudio.showHint}
						</button>
					{/if}
				</div>
				<div class="flex items-center gap-2">
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold cursor-pointer"
						onclick={() => handleStep(-1)}
					>
						{t().common.previous}
					</button>
					<button
						type="button"
						class="mech-btn px-3 py-1.5 text-xs sm:text-sm font-display font-bold cursor-pointer"
						onclick={() => handleStep(1)}
					>
						{t().common.next}
					</button>
				</div>
			</div>

			<div class="flex flex-wrap items-center gap-2 min-h-7" role="status" aria-live="polite">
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
					{#if !studio.blindMode}
						<button
							type="button"
							onclick={() => {
								demoPlaying = false;
								studio.setBlindMode(true);
							}}
							class="data-pill bg-card px-2 py-1 text-xs font-bold text-ink hover:bg-panel cursor-pointer"
						>
							{t().hanziStudio.practiceBlind}
						</button>
					{/if}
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
		<div class="flex min-w-0 flex-col gap-4">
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
				<h2 class="font-display text-xs font-bold text-ink">
					{t().hanziStudio.characterPicker}
				</h2>
				<span class="font-mono text-xs text-ink-muted tabular-nums">
					{masteredInScope} / {visibleCharacters.length}
				</span>
			</div>
			<div class="flex flex-wrap items-center gap-1.5">
				{#if activeUnit}
					<button
						type="button"
						onclick={() => { scope = "unit"; }}
						aria-pressed={scope === "unit"}
						class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer {scope === 'unit'
							? 'bg-card text-ink shadow-[1px_1px_0_0_var(--color-ink)]'
							: 'bg-panel text-ink-muted'}"
					>
						{t().hanziStudio.unitCharacters} ({activeUnit.targetCharacters.length})
					</button>
				{/if}
				<button
					type="button"
					onclick={() => { scope = "all"; }}
					aria-pressed={scope === "all"}
					class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer {scope === 'all'
						? 'bg-card text-ink shadow-[1px_1px_0_0_var(--color-ink)]'
						: 'bg-panel text-ink-muted'}"
				>
					{t().hanziStudio.allCharacters} ({studio.characters.length})
				</button>
				<button
					type="button"
					onclick={() => { scope = "radical"; }}
					aria-pressed={scope === "radical"}
					class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer {scope === 'radical'
						? 'bg-card text-ink shadow-[1px_1px_0_0_var(--color-ink)]'
						: 'bg-panel text-ink-muted'}"
				>
					{t().hanziStudio.byRadical} ({RADICAL_GROUPS.length})
				</button>
			</div>
		</div>

		{#if scope === "radical"}
			<div class="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-1 bg-paper/70 border border-ink/20">
				{#each RADICAL_GROUPS as group (group.radical)}
					{@const isActiveRad = selectedRadical === group.radical}
					<button
						type="button"
						onclick={() => {
							selectedRadical = group.radical;
						}}
						aria-pressed={isActiveRad}
						class="content-auto data-pill min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer {isActiveRad
							? 'bg-ink text-card'
							: 'bg-card text-ink hover:bg-panel'}"
					>
						<span class="font-hanzi">{group.radical}</span>
						<span class="ml-1 font-sans font-normal opacity-85">
							{i18n.locale === "es" ? group.meaningEs : group.meaningEn}
						</span>
						<span class="ml-1 opacity-75">({group.characters.length})</span>
					</button>
				{/each}
			</div>
		{/if}

		<Progress value={masteredInScope} max={visibleCharacters.length} class="w-full">
			<ProgressLabel class="sr-only">{t().hanziStudio.masteryProgress}</ProgressLabel>
			<ProgressTrack class="h-2 w-full bg-panel border border-ink overflow-hidden">
				<ProgressIndicator class="h-full bg-success" />
			</ProgressTrack>
		</Progress>

		<div class="flex flex-wrap gap-1.5 max-h-44 overflow-y-auto p-0.5">
			{#each visibleCharacters as entry (entry.character)}
				{@const isActive = current?.character === entry.character}
				{@const isMastered = studio.masteredCharacters.has(entry.character)}
				<button
					type="button"
					onclick={() => handleSelectCharacter(entry.character)}
					aria-pressed={isActive}
					class="content-auto relative w-10 h-10 border-[1.5px] border-ink font-hanzi text-lg font-bold flex items-center justify-center cursor-pointer transition-colors {isActive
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
