<script lang="ts">
	import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/svelte/tabs";
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
	import VocabDictation from "#lib/components/vocab/VocabDictation.svelte";
	import VocabFlashcards from "#lib/components/vocab/VocabFlashcards.svelte";
	import VocabLearnQuiz from "#lib/components/vocab/VocabLearnQuiz.svelte";
	import VocabMatchGame from "#lib/components/vocab/VocabMatchGame.svelte";
	import VocabWordList from "#lib/components/vocab/VocabWordList.svelte";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { formatCount } from "#lib/i18n/plural";
	import { CATEGORIES, wordMatrix } from "#lib/state/word-matrix.svelte";

	type MatrixMode =
		| "word-list"
		| "flashcards"
		| "learn"
		| "match"
		| "dictation";

	let currentMode = $state<MatrixMode>("word-list");
	let selectedLevel = $state<"all" | "HSK 1" | "HSK 2">("all");
	let visibleCategories = $derived(
		selectedLevel === "all"
			? CATEGORIES
			: CATEGORIES.filter((cat) => cat.level === selectedLevel),
	);
	let wordTypeCategories = $derived(
		visibleCategories.filter((cat) => cat.group === "word-type"),
	);
	let topicCategories = $derived(
		visibleCategories.filter((cat) => cat.group === "topic"),
	);

	const modes = [
		{ key: "word-list", labelKey: "wordList" },
		{ key: "flashcards", labelKey: "flashcards" },
		{ key: "learn", labelKey: "learn" },
		{ key: "match", labelKey: "match" },
		{ key: "dictation", labelKey: "dictation" },
	] as const;

	function handleModeChange(value: string | null): void {
		if (
			value === "word-list" ||
			value === "flashcards" ||
			value === "learn" ||
			value === "match" ||
			value === "dictation"
		) {
			currentMode = value;
		}
	}

	function handleLevelChange(values: string[]): void {
		const next = values[0];
		if (next === "all" || next === "HSK 1" || next === "HSK 2") {
			selectedLevel = next;
			const filtered =
				next === "all"
					? CATEGORIES
					: CATEGORIES.filter((cat) => cat.level === next);
			const firstCategory = filtered[0];
			if (
				firstCategory &&
				!filtered.some((cat) => cat.key === wordMatrix.selectedCategory)
			) {
				wordMatrix.selectedCategory = firstCategory.key;
			}
		}
	}

	function handleCategoryChange(values: string[]): void {
		const match = CATEGORIES.find((cat) => cat.key === values[0]);
		if (match) {
			wordMatrix.selectedCategory = match.key;
		}
	}
</script>

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	<SectionHeader
		title={t().matrix.title}
		subtitle={t().matrix.subtitle}
	>
		<span class="data-pill px-2.5 py-1 text-xs font-mono tabular-nums font-bold">
			{formatCount(
				i18n.locale,
				wordMatrix.filteredWords.length,
				t().matrix.wordCountSingular,
				t().matrix.wordsCount,
			)}
		</span>
	</SectionHeader>

	<StudyGuideBanner module="matrix" stepKind="vocabulary" />

	<Tabs
		value={currentMode}
		onValueChange={handleModeChange}
		class="flex flex-col gap-6"
	>
		<div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-3">
			<TabsList
				aria-label={t().matrix.title}
				class="flex flex-wrap items-center gap-2"
			>
				{#each modes as mode (mode.key)}
					<TabsTab
						value={mode.key}
						class="data-pill px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer data-selected:bg-card data-selected:text-ink data-selected:shadow-[2px_2px_0px_#1E1B18]"
					>
						{t().matrix[mode.labelKey]}
					</TabsTab>
				{/each}
			</TabsList>

			<div role="status" aria-live="polite">
				{#if wordMatrix.audioUnavailableId}
					<span class="data-pill bg-alert px-2 py-0.5 text-xs font-bold text-card">
						{t().common.audioUnavailable}
					</span>
				{/if}
			</div>
		</div>

		<div class="flex flex-col gap-3">
			<ToggleGroup
				deselectable={false}
				value={[selectedLevel]}
				onValueChange={handleLevelChange}
				aria-label={t().matrix.levelAll}
				class="flex flex-wrap items-center gap-2"
			>
				<Toggle
					value="all"
					class="data-pill px-3 py-1 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-ink data-pressed:text-card"
				>
					{t().matrix.levelAll}
				</Toggle>
				<Toggle
					value="HSK 1"
					class="data-pill px-3 py-1 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-ink data-pressed:text-card"
				>
					{t().matrix.levelHsk1}
				</Toggle>
				<Toggle
					value="HSK 2"
					class="data-pill px-3 py-1 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-ink data-pressed:text-card"
				>
					{t().matrix.levelHsk2}
				</Toggle>
			</ToggleGroup>

			<ToggleGroup
				deselectable={false}
				value={[wordMatrix.selectedCategory]}
				onValueChange={handleCategoryChange}
				aria-label={t().matrix.title}
				class="flex flex-col gap-2.5"
			>
				{#if wordTypeCategories.length > 0}
					<div class="flex flex-col gap-1.5">
						<span class="font-mono text-[11px] font-bold text-ink-muted">
							{t().matrix.wordTypesGroup}
						</span>
						<div class="flex flex-wrap items-center gap-2">
							{#each wordTypeCategories as cat (cat.key)}
								<Toggle
									value={cat.key}
									class="data-pill px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
								>
									{i18n.current === "es" ? cat.labelEs : cat.labelEn}
									<span class="ml-1 text-ink-muted font-mono tabular-nums">({cat.items.length})</span>
								</Toggle>
							{/each}
						</div>
					</div>
				{/if}
				{#if topicCategories.length > 0}
					<div class="flex flex-col gap-1.5">
						<span class="font-mono text-[11px] font-bold text-ink-muted">
							{t().matrix.topicsGroup}
						</span>
						<div class="flex flex-wrap items-center gap-2">
							{#each topicCategories as cat (cat.key)}
								<Toggle
									value={cat.key}
									class="data-pill px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
								>
									{i18n.current === "es" ? cat.labelEs : cat.labelEn}
									<span class="ml-1 text-ink-muted font-mono tabular-nums">({cat.items.length})</span>
								</Toggle>
							{/each}
						</div>
					</div>
				{/if}
			</ToggleGroup>
		</div>

		<TabsPanel value="word-list" class="flex flex-col gap-6">
			<VocabWordList />
		</TabsPanel>

		<TabsPanel value="flashcards">
			<VocabFlashcards
				items={wordMatrix.activeCategory.items}
				categoryKey={wordMatrix.selectedCategory}
			/>
		</TabsPanel>

		<TabsPanel value="learn">
			<VocabLearnQuiz
				items={wordMatrix.activeCategory.items}
				categoryKey={wordMatrix.selectedCategory}
			/>
		</TabsPanel>

		<TabsPanel value="match">
			<VocabMatchGame
				items={wordMatrix.activeCategory.items}
				categoryKey={wordMatrix.selectedCategory}
			/>
		</TabsPanel>

		<TabsPanel value="dictation">
			<VocabDictation
				items={wordMatrix.activeCategory.items}
				categoryKey={wordMatrix.selectedCategory}
			/>
		</TabsPanel>
	</Tabs>
</div>
