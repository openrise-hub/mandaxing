<script lang="ts">
	import { onMount } from "svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import VocabFlashcards from "#lib/components/vocab/VocabFlashcards.svelte";
	import VocabLearnQuiz from "#lib/components/vocab/VocabLearnQuiz.svelte";
	import VocabMatchGame from "#lib/components/vocab/VocabMatchGame.svelte";
	import VocabWordList from "#lib/components/vocab/VocabWordList.svelte";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { CATEGORIES, wordMatrix } from "#lib/state/word-matrix.svelte";

	type MatrixMode = "word-list" | "flashcards" | "learn" | "match";

	let currentMode = $state<MatrixMode>("word-list");

	const modes = [
		{ key: "word-list", labelKey: "wordList" },
		{ key: "flashcards", labelKey: "flashcards" },
		{ key: "learn", labelKey: "learn" },
		{ key: "match", labelKey: "match" },
	] as const;

	onMount(() => {
		void wordMatrix.loadStability();
	});
</script>

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	<SectionHeader
		title={t().matrix.title}
		subtitle={t().matrix.subtitle}
	>
		<span class="data-pill px-2.5 py-1 text-xs font-mono tabular-nums font-bold">
			{wordMatrix.filteredWords.length} {t().matrix.wordsCount}
		</span>
	</SectionHeader>

	<div class="flex flex-wrap items-center justify-between gap-3 border-b border-ink/15 pb-3">
		<div class="flex items-center gap-2" role="tablist" aria-label={t().matrix.title}>
			{#each modes as mode (mode.key)}
				<button
					type="button"
					role="tab"
					class="data-pill px-3 py-1.5 text-xs font-bold transition-all cursor-pointer"
					class:bg-card={currentMode === mode.key}
					class:text-ink={currentMode === mode.key}
					class:shadow-[2px_2px_0px_#1E1B18]={currentMode === mode.key}
					aria-selected={currentMode === mode.key}
					onclick={() => { currentMode = mode.key; }}
				>
					{t().matrix[mode.labelKey]}
				</button>
			{/each}
		</div>

		<div class="flex items-center gap-2">
			<div role="status" aria-live="polite">
				{#if wordMatrix.audioUnavailableId}
					<span class="data-pill bg-alert px-2 py-0.5 text-xs font-bold text-card">
						{t().common.audioUnavailable}
					</span>
				{/if}
			</div>
			<span class="font-mono text-xs text-ink-muted tabular-nums">
				{wordMatrix.activeCategory.items.length} {t().matrix.wordsCount}
			</span>
		</div>
	</div>

	<fieldset class="flex flex-wrap items-center gap-2 border-0 p-0 m-0" aria-label={t().matrix.title}>
		{#each CATEGORIES as cat (cat.key)}
			<button
				type="button"
				class="data-pill px-3 py-1.5 text-xs font-bold transition-all cursor-pointer"
				class:bg-card={wordMatrix.selectedCategory === cat.key}
				class:text-ink={wordMatrix.selectedCategory === cat.key}
				class:shadow-[2px_2px_0px_#1E1B18]={wordMatrix.selectedCategory === cat.key}
				aria-pressed={wordMatrix.selectedCategory === cat.key}
				onclick={() => { wordMatrix.selectedCategory = cat.key; }}
			>
				{i18n.current === "es" ? cat.labelEs : cat.labelEn}
				<span class="ml-1 opacity-60 font-mono tabular-nums">({cat.items.length})</span>
			</button>
		{/each}
	</fieldset>

	{#if currentMode === "word-list"}
		<VocabWordList />
	{:else if currentMode === "flashcards"}
		<VocabFlashcards
			items={wordMatrix.activeCategory.items}
			categoryKey={wordMatrix.selectedCategory}
		/>
	{:else if currentMode === "learn"}
		<VocabLearnQuiz
			items={wordMatrix.activeCategory.items}
			categoryKey={wordMatrix.selectedCategory}
		/>
	{:else}
		<VocabMatchGame
			items={wordMatrix.activeCategory.items}
			categoryKey={wordMatrix.selectedCategory}
		/>
	{/if}
</div>
