<script lang="ts">
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";
	import { wordMatrix } from "#lib/state/word-matrix.svelte";
	import { shuffle } from "#lib/utils/shuffle";

	interface Props {
		items: AnyWordBankItem[];
		categoryKey: string;
	}

	let { items, categoryKey }: Props = $props();

	let quizIndex = $state(0);
	let selectedOptionId = $state<string | null>(null);
	let quizAnswered = $state(false);
	let quizScore = $state({ correct: 0, total: 0 });
	let quizCompleted = $state(false);
	let quizOptionIds = $state<string[]>([]);

	let wordById = $derived(new Map(items.map((item) => [item.id, item])));
	let quizTarget = $derived(items[quizIndex % Math.max(1, items.length)]);

	function itemMeaning(item: AnyWordBankItem): string {
		return i18n.current === "es" ? item.es : item.en;
	}

	function generateOptions(index: number) {
		const target = items[index % Math.max(1, items.length)];
		if (!target) {
			quizOptionIds = [];
			return;
		}
		const others = items.filter((w) => w.id !== target.id).map((w) => w.id);
		const distractors = shuffle(others).slice(0, 3);
		quizOptionIds = shuffle([...distractors, target.id]);
	}

	function resetQuiz() {
		quizIndex = 0;
		selectedOptionId = null;
		quizAnswered = false;
		quizScore = { correct: 0, total: 0 };
		quizCompleted = false;
		generateOptions(0);
	}

	$effect(() => {
		void categoryKey;
		resetQuiz();
	});

	function answerQuiz(optionId: string) {
		if (quizAnswered || !quizTarget) return;
		selectedOptionId = optionId;
		quizAnswered = true;
		const isCorrect = optionId === quizTarget.id;
		quizScore = {
			correct: quizScore.correct + (isCorrect ? 1 : 0),
			total: quizScore.total + 1,
		};
	}

	function advanceQuiz() {
		if (quizIndex + 1 >= items.length) {
			quizCompleted = true;
			if (
				quizScore.total > 0 &&
				quizScore.correct / quizScore.total >= 0.7
			) {
				void course.markVocabularyCompleteForCategory(categoryKey);
			}
		} else {
			quizIndex += 1;
			selectedOptionId = null;
			quizAnswered = false;
			generateOptions(quizIndex);
		}
	}
</script>

<div class="mx-auto flex w-full max-w-xl flex-col gap-6">
	{#if quizCompleted}
		<div class="mech-card p-8 flex flex-col items-center gap-4 text-center">
			<span class="data-pill px-3 py-1 text-sm font-bold bg-success text-white">
				{t().matrix.testResult}
			</span>
			<h3 class="font-display text-2xl font-bold text-ink">
				{t().matrix.score}: {quizScore.correct} / {quizScore.total}
			</h3>
			<button
				type="button"
				onclick={resetQuiz}
				class="mech-btn px-6 py-2.5 font-display text-sm font-bold bg-action text-white hover:bg-blue-700 cursor-pointer mt-2"
			>
				{t().matrix.playAgain}
			</button>
		</div>
	{:else if quizTarget}
		<div class="flex items-center justify-between text-xs font-mono text-ink-muted">
			<span class="data-pill px-2.5 py-1 font-bold">
				{t().matrix.question} {quizIndex + 1} / {items.length}
			</span>
			<span class="tabular-nums font-bold">
				{t().matrix.score}: {quizScore.correct} / {quizScore.total}
			</span>
		</div>

		<div class="mech-card p-6 flex flex-col items-center gap-3 text-center bg-card relative">
			<div class="absolute top-4 right-4">
				<button
					type="button"
					onclick={() => void wordMatrix.playAudio(quizTarget)}
					class="mech-btn px-3 py-1.5 text-xs font-mono inline-flex items-center gap-1 cursor-pointer"
					aria-label="{t().common.playAudio}: {quizTarget.characters}"
				>
					<span aria-hidden="true">▶</span>
				</button>
			</div>

			<span class="font-hanzi text-5xl font-bold text-ink">
				{quizTarget.characters}
			</span>
			<span class="font-mono text-lg font-bold text-ink-muted">
				{quizTarget.pinyin}
			</span>
		</div>

		<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
			{#each quizOptionIds as optId (optId)}
				{@const optWord = wordById.get(optId)}
				{#if optWord}
					{@const isCorrect = optId === quizTarget.id}
					{@const isChosen = optId === selectedOptionId}
					<button
						type="button"
						disabled={quizAnswered}
						onclick={() => answerQuiz(optId)}
						class="mech-card p-4 font-sans text-sm font-bold text-left cursor-pointer transition-colors disabled:cursor-default"
						class:bg-card={!quizAnswered}
						class:hover:bg-panel={!quizAnswered}
						class:bg-green-100={quizAnswered && isCorrect}
						class:text-success={quizAnswered && isCorrect}
						class:border-success={quizAnswered && isCorrect}
						class:bg-red-100={quizAnswered && isChosen && !isCorrect}
						class:text-alert={quizAnswered && isChosen && !isCorrect}
						class:border-alert={quizAnswered && isChosen && !isCorrect}
					>
						{itemMeaning(optWord)}
					</button>
				{/if}
			{/each}
		</div>

		{#if quizAnswered}
			<div class="flex justify-end pt-2">
				<button
					type="button"
					onclick={advanceQuiz}
					class="mech-btn px-5 py-2 font-display text-sm font-bold bg-action text-white hover:bg-blue-700 cursor-pointer inline-flex items-center gap-1.5"
				>
					<span>{quizIndex + 1 >= items.length ? t().matrix.finishTest : t().common.next}</span>
					<span aria-hidden="true">→</span>
				</button>
			</div>
		{/if}
	{/if}
</div>
