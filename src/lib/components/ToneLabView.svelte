<script lang="ts">
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { onDestroy } from "svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
	import PinyinChartPanel from "#lib/components/tone-lab/PinyinChartPanel.svelte";
	import ToneDictionaryTable from "#lib/components/tone-lab/ToneDictionaryTable.svelte";
	import ToneGuideCard from "#lib/components/tone-lab/ToneGuideCard.svelte";
	import ToneListenPickView from "#lib/components/tone-lab/ToneListenPickView.svelte";
	import ToneSandhiPanel from "#lib/components/tone-lab/ToneSandhiPanel.svelte";
	import ToneSpeakMatchView from "#lib/components/tone-lab/ToneSpeakMatchView.svelte";
	import { t } from "#lib/i18n/index.svelte";
	import { type LabMode, lab } from "#lib/state/tone-lab.svelte";

	type ViewMode = "dictionary" | "listen-pick" | "speak-match";
	type LabSection = LabMode | "chart" | "sandhi";

	let viewMode = $state<ViewMode>("dictionary");
	let activeSection = $state<LabSection>(lab.mode);
	let selectedToneFilter = $state<number | null>(null);

	const sections = [
		{ key: "single", label: "singleTones" },
		{ key: "pairs", label: "tonePairs" },
		{ key: "minimal", label: "minimalPairs" },
		{ key: "chart", label: "pinyinChart" },
		{ key: "sandhi", label: "toneSandhi" },
	] as const;

	onDestroy(() => {
		lab.teardown();
	});

	$effect(() => {
		if (
			(activeSection === "single" ||
				activeSection === "pairs" ||
				activeSection === "minimal") &&
			activeSection !== lab.mode
		) {
			activeSection = lab.mode;
		}
		void lab.mode;
		selectedToneFilter = null;
	});

	function handleSectionChange(values: string[]): void {
		const next = values[0];
		if (next === "single" || next === "pairs" || next === "minimal") {
			lab.setMode(next as LabMode);
			activeSection = next;
		} else if (next === "chart" || next === "sandhi") {
			lab.teardown();
			activeSection = next;
		}
	}

	function toggleToneFilter(tone: number): void {
		selectedToneFilter = selectedToneFilter === tone ? null : tone;
	}

	function startListenPick(): void {
		lab.teardown();
		viewMode = "listen-pick";
		if (lab.mode === "minimal") {
			void lab.playMinimalPrompt();
		} else {
			void lab.playBlindPrompt();
		}
	}

	function startSpeakMatch(): void {
		lab.teardown();
		viewMode = "speak-match";
	}

	function returnToDictionary(): void {
		lab.teardown();
		viewMode = "dictionary";
	}
</script>

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	{#if viewMode === "dictionary"}
		<SectionHeader title={t().toneLab.title} subtitle={t().toneLab.subtitle}>
			<ToggleGroup
				deselectable={false}
				value={[activeSection]}
				onValueChange={handleSectionChange}
				aria-label={t().toneLab.title}
				class="flex flex-wrap items-center gap-2"
			>
				{#each sections as section (section.key)}
					<Toggle
						value={section.key}
						class="data-pill px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
					>
						{t().navigation[section.label]}
					</Toggle>
				{/each}
			</ToggleGroup>
		</SectionHeader>

		<StudyGuideBanner module="lab" stepKind="tones" />

		{#if activeSection === "chart"}
			<PinyinChartPanel />
		{:else if activeSection === "sandhi"}
			<ToneSandhiPanel />
		{:else}
			<ToneGuideCard
				mode={lab.mode}
				{selectedToneFilter}
				onToggleTone={toggleToneFilter}
			/>

			<div class="grid grid-cols-1 md:grid-cols-2 gap-4">
				<button
					type="button"
					onclick={startListenPick}
					class="mech-btn p-5 text-left flex flex-col gap-2.5 cursor-pointer group bg-card hover:border-tone-1"
				>
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-2 text-tone-1-text font-display text-xs font-bold">
							<svg class="w-5 h-5 text-tone-1-text" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M3 18v-6a9 9 0 0 1 18 0v6" />
								<path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
							</svg>
						</div>
						<span class="font-display text-base font-bold text-tone-1-text group-hover:translate-x-1 transition-transform" aria-hidden="true">
							→
						</span>
					</div>
					<h2 class="font-display text-xl font-bold text-ink">
						{t().toneLab.listenAndPick}
					</h2>
					<p class="font-sans text-xs text-ink-muted">
						{t().toneLab.listenAndPickDesc}
					</p>
				</button>

				<button
					type="button"
					onclick={startSpeakMatch}
					class="mech-btn p-5 text-left flex flex-col gap-2.5 cursor-pointer group bg-card hover:border-action"
				>
					<div class="flex items-center justify-between">
						<div class="flex items-center gap-2 text-action font-display text-xs font-bold">
							<svg class="w-5 h-5 text-action" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
								<path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
								<path d="M19 10v2a7 7 0 0 1-14 0v-2" />
								<line x1="12" y1="19" x2="12" y2="23" />
								<line x1="8" y1="23" x2="16" y2="23" />
							</svg>
						</div>
						<span class="font-display text-base font-bold text-action group-hover:translate-x-1 transition-transform" aria-hidden="true">
							→
						</span>
					</div>
					<h2 class="font-display text-xl font-bold text-ink">
						{t().toneLab.speakAndMatch}
					</h2>
					<p class="font-sans text-xs text-ink-muted">
						{t().toneLab.speakAndMatchDesc}
					</p>
				</button>
			</div>

			<ToneDictionaryTable {selectedToneFilter} />
		{/if}
	{:else if viewMode === "listen-pick"}
		<ToneListenPickView onBack={returnToDictionary} />
	{:else}
		<ToneSpeakMatchView onBack={returnToDictionary} />
	{/if}
</div>
