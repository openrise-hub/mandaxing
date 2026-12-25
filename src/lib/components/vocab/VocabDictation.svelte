<script lang="ts">
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { onDestroy } from "svelte";
	import { AudioPlayer } from "#lib/audio/reference-audio";
	import {
		checkPinyinAnswer,
		numberedPinyinToDiacritics,
		type PinyinCheckResult,
	} from "#lib/data/pinyin";
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";
	import { shuffle } from "#lib/utils/shuffle";

	interface Props {
		items: AnyWordBankItem[];
		categoryKey: string;
	}

	let { items, categoryKey }: Props = $props();

	const player = new AudioPlayer();

	let dictationMode = $state<"pinyin" | "hanzi">("pinyin");
	let roundItems = $state<AnyWordBankItem[]>([]);
	let questionIndex = $state(0);
	let typedAnswer = $state("");
	let pinyinResult = $state<PinyinCheckResult | null>(null);
	let hanziOptionIds = $state<string[]>([]);
	let selectedHanziId = $state<string | null>(null);
	let answered = $state(false);
	let showMeaningHint = $state(false);
	let score = $state({ correct: 0, total: 0 });
	let completed = $state(false);
	let playing = $state(false);
	let audioUnavailable = $state(false);

	let wordById = $derived(new Map(items.map((item) => [item.id, item])));
	let currentTarget = $derived(roundItems[questionIndex]);
	let livePreview = $derived(numberedPinyinToDiacritics(typedAnswer));

	function buildHanziOptions(target: AnyWordBankItem | undefined): void {
		if (!target) {
			hanziOptionIds = [];
			return;
		}
		const distractors = shuffle(
			items.filter((item) => item.id !== target.id).map((item) => item.id),
		).slice(0, 3);
		hanziOptionIds = shuffle([...distractors, target.id]);
	}

	function resetRound(): void {
		player.stop();
		const selected = shuffle(items).slice(0, Math.min(8, items.length));
		roundItems = selected;
		questionIndex = 0;
		typedAnswer = "";
		pinyinResult = null;
		selectedHanziId = null;
		answered = false;
		showMeaningHint = false;
		score = { correct: 0, total: 0 };
		completed = false;
		playing = false;
		audioUnavailable = false;
		buildHanziOptions(selected[0]);
	}

	$effect(() => {
		void categoryKey;
		resetRound();
	});

	onDestroy(() => {
		player.stop();
	});

	function handleSubModeChange(values: string[]): void {
		const next = values[0];
		if (next === "pinyin" || next === "hanzi") {
			dictationMode = next;
			resetRound();
		}
	}

	async function playTargetAudio(playbackRate: 0.75 | 1.0): Promise<void> {
		const target = currentTarget;
		if (!target) return;
		audioUnavailable = false;
		playing = true;
		try {
			await player.play(
				target.syllables.map((syllable, idx) => ({
					syllable,
					tone: target.tones[idx] ?? 0,
				})),
				{ playbackRate },
			);
		} catch {
			audioUnavailable = true;
		} finally {
			playing = false;
		}
	}

	function submitPinyin(event: SubmitEvent): void {
		event.preventDefault();
		const target = currentTarget;
		if (!target || answered || !typedAnswer.trim()) return;
		const result = checkPinyinAnswer(typedAnswer, target);
		pinyinResult = result;
		answered = true;
		score = {
			correct: score.correct + (result.exactMatch ? 1 : 0),
			total: score.total + 1,
		};
	}

	function pickHanziOption(optionId: string): void {
		const target = currentTarget;
		if (!target || answered) return;
		selectedHanziId = optionId;
		answered = true;
		const isCorrect = optionId === target.id;
		score = {
			correct: score.correct + (isCorrect ? 1 : 0),
			total: score.total + 1,
		};
	}

	function advanceQuestion(): void {
		player.stop();
		if (questionIndex + 1 >= roundItems.length) {
			completed = true;
			if (score.total > 0 && score.correct / score.total >= 0.7) {
				void course.markVocabularyCompleteForCategory(categoryKey);
			}
			return;
		}
		questionIndex += 1;
		typedAnswer = "";
		pinyinResult = null;
		selectedHanziId = null;
		answered = false;
		showMeaningHint = false;
		buildHanziOptions(roundItems[questionIndex]);
	}
</script>

<div class="mx-auto flex w-full max-w-xl flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<ToggleGroup
			deselectable={false}
			value={[dictationMode]}
			onValueChange={handleSubModeChange}
			aria-label={t().matrix.dictation}
			class="flex items-center gap-1.5"
		>
			<Toggle
				value="pinyin"
				class="data-pill px-3 py-1 text-xs font-bold cursor-pointer data-pressed:bg-ink data-pressed:text-card"
			>
				{t().matrix.dictationTypePinyin}
			</Toggle>
			<Toggle
				value="hanzi"
				class="data-pill px-3 py-1 text-xs font-bold cursor-pointer data-pressed:bg-ink data-pressed:text-card"
			>
				{t().matrix.dictationPickHanzi}
			</Toggle>
		</ToggleGroup>

		{#if roundItems.length > 0 && !completed}
			<span class="font-mono text-xs font-bold text-ink-muted tabular-nums">
				{t().matrix.question} {questionIndex + 1} / {roundItems.length} · {t().matrix.score}: {score.correct}/{score.total}
			</span>
		{/if}
	</div>

	{#if completed}
		<div class="mech-card p-8 bg-card flex flex-col items-center gap-4 text-center">
			<span class="data-pill px-3 py-1 text-xs font-mono font-bold bg-success text-card">
				{t().matrix.testResult}
			</span>
			<h3 class="font-display text-2xl font-bold text-ink tabular-nums">
				{t().matrix.score}: {score.correct} / {score.total}
			</h3>
			<button
				type="button"
				onclick={resetRound}
				class="mech-btn px-5 py-2 font-display text-sm font-bold bg-action text-card cursor-pointer"
			>
				{t().matrix.playAgain}
			</button>
		</div>
	{:else if currentTarget}
		<div class="mech-card p-6 bg-card flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						disabled={playing}
						onclick={() => void playTargetAudio(1.0)}
						class="mech-btn px-4 py-2 font-display text-sm font-bold bg-action text-card cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5"
					>
						<span aria-hidden="true">{playing ? "…" : "▶"}</span>
						<span>{t().toneLab.playReference}</span>
					</button>
					<button
						type="button"
						disabled={playing}
						onclick={() => void playTargetAudio(0.75)}
						class="mech-btn px-3 py-2 font-mono text-xs font-bold bg-panel text-ink cursor-pointer disabled:opacity-40"
					>
						{t().matrix.dictationPlaySlow}
					</button>
				</div>

				<button
					type="button"
					onclick={() => {
						showMeaningHint = !showMeaningHint;
					}}
					aria-pressed={showMeaningHint}
					class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer hover:bg-card"
				>
					{t().matrix.dictationShowHint}
				</button>
			</div>

			{#if audioUnavailable}
				<span role="status" aria-live="polite" class="data-pill self-start bg-alert px-2 py-0.5 text-xs font-bold text-card">
					{t().common.audioUnavailable}
				</span>
			{/if}

			{#if showMeaningHint || answered}
				<p class="bg-paper border border-ink/20 px-3 py-2 font-sans text-sm font-semibold text-ink">
					{i18n.current === "es" ? currentTarget.es : currentTarget.en}
				</p>
			{/if}

			{#if dictationMode === "pinyin"}
				<form onsubmit={submitPinyin} class="flex flex-col gap-3">
					<label for="dictation-pinyin-input" class="sr-only">
						{t().matrix.dictationTypePinyin}
					</label>
					<input
						id="dictation-pinyin-input"
						name="pinyin"
						type="text"
						autocomplete="off"
						spellcheck={false}
						autocapitalize="none"
						bind:value={typedAnswer}
						disabled={answered}
						placeholder={t().matrix.dictationInputPlaceholder}
						class="w-full border-[1.5px] border-ink bg-paper px-3.5 py-2.5 font-mono text-base font-bold text-ink focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-1 disabled:opacity-80"
					/>
					<div class="flex flex-wrap items-center justify-between gap-2">
						<span class="font-mono text-xs text-ink-muted">
							{t().matrix.dictationLivePreview}:
							<strong class="text-ink ml-1">{livePreview || "-"}</strong>
						</span>
						{#if !answered}
							<button
								type="submit"
								disabled={!typedAnswer.trim()}
								class="mech-btn px-4 py-1.5 font-display text-xs font-bold bg-ink text-card cursor-pointer disabled:opacity-40"
							>
								{t().matrix.dictationCheck}
							</button>
						{/if}
					</div>
				</form>

				{#if answered && pinyinResult}
					<div role="status" aria-live="polite" class="flex flex-col gap-2 border-t border-ink/15 pt-3">
						<span
							class="data-pill self-start px-2.5 py-1 text-xs font-bold {pinyinResult.exactMatch
								? 'bg-success text-card'
								: pinyinResult.syllablesMatch
									? 'bg-tone-1 text-ink'
									: 'bg-alert text-card'}"
						>
							{pinyinResult.exactMatch
								? t().matrix.dictationExactMatch
								: pinyinResult.syllablesMatch
									? `${t().matrix.dictationWrongTones}: ${pinyinResult.expectedDisplay}`
									: `${t().matrix.dictationMismatch}: ${pinyinResult.expectedDisplay}`}
						</span>
						<div class="flex items-baseline gap-3">
							<span class="font-hanzi text-3xl font-bold text-ink">
								{currentTarget.characters}
							</span>
							<span class="font-mono text-base font-bold text-tone-2-strong">
								{currentTarget.pinyin}
							</span>
						</div>
					</div>
				{/if}
			{:else}
				<p class="font-sans text-xs text-ink-muted">
					{t().matrix.dictationPromptHanzi}
				</p>
				<div class="grid grid-cols-2 gap-3">
					{#each hanziOptionIds as optId (optId)}
						{@const optWord = wordById.get(optId)}
						{#if optWord}
							{@const isCorrect = optId === currentTarget.id}
							{@const isChosen = optId === selectedHanziId}
							<button
								type="button"
								disabled={answered}
								onclick={() => pickHanziOption(optId)}
								aria-pressed={isChosen}
								class="mech-btn p-4 flex flex-col items-center justify-center gap-1 cursor-pointer disabled:cursor-default {answered
									? isCorrect
										? 'bg-success text-card disabled:opacity-100'
										: isChosen
											? 'bg-alert text-card disabled:opacity-100'
											: 'bg-card text-ink-muted disabled:opacity-75'
									: 'bg-card text-ink hover:bg-panel'}"
							>
								<span class="font-hanzi text-3xl font-bold">
									{optWord.characters}
								</span>
								{#if answered}
									<span class="font-mono text-xs opacity-90">
										{optWord.pinyin}
									</span>
								{/if}
							</button>
						{/if}
					{/each}
				</div>
			{/if}

			{#if answered}
				<div class="flex justify-end pt-2 border-t border-ink/15">
					<button
						type="button"
						onclick={advanceQuestion}
						class="mech-btn px-4 py-2 font-display text-xs font-bold bg-action text-card cursor-pointer inline-flex items-center gap-1.5"
					>
						<span>
							{questionIndex + 1 >= roundItems.length
								? t().matrix.finishTest
								: t().common.next}
						</span>
						<span aria-hidden="true">→</span>
					</button>
				</div>
			{/if}
		</div>
	{/if}
</div>
