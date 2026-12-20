<script lang="ts">
	import { onDestroy } from "svelte";
	import { AudioPlayer } from "#lib/audio/reference-audio";
	import {
		buildUnitCheckpoint,
		type CheckpointQuestion,
	} from "#lib/course/checkpoint";
	import type { CourseUnit } from "#lib/data/course-units";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";

	interface Props {
		unit: CourseUnit;
		onClose: () => void;
	}

	let { unit, onClose }: Props = $props();

	const player = new AudioPlayer();

	let questions = $derived(buildUnitCheckpoint(unit));
	let currentIndex = $state(0);
	let chosenOptions = $state<Record<string, number>>({});
	let finished = $state(false);
	let playing = $state(false);
	let audioUnavailable = $state(false);

	let currentQuestion = $derived<CheckpointQuestion | undefined>(
		questions[currentIndex],
	);

	let score = $derived(
		questions.reduce((acc, q) => {
			return acc + (chosenOptions[q.id] === q.correctIndex ? 1 : 0);
		}, 0),
	);

	let passed = $derived(questions.length > 0 && score / questions.length >= 0.75);

	onDestroy(() => {
		player.stop();
	});

	async function playQuestionAudio(question: CheckpointQuestion): Promise<void> {
		if (!question.audio || question.audio.length === 0) return;
		playing = true;
		audioUnavailable = false;
		try {
			await player.play(question.audio);
		} catch {
			audioUnavailable = true;
		} finally {
			playing = false;
		}
	}

	function selectOption(question: CheckpointQuestion, index: number): void {
		if (chosenOptions[question.id] !== undefined) return;
		chosenOptions = { ...chosenOptions, [question.id]: index };
	}

	async function advance(): Promise<void> {
		player.stop();
		if (currentIndex + 1 < questions.length) {
			currentIndex += 1;
			return;
		}
		finished = true;
		await course.recordCheckpointResult(unit.id, score, questions.length);
	}

	function restart(): void {
		player.stop();
		currentIndex = 0;
		chosenOptions = {};
		finished = false;
		audioUnavailable = false;
	}
</script>

<article class="mech-card p-5 md:p-6 bg-card flex flex-col gap-5">
	<div class="flex flex-wrap items-start justify-between gap-3 border-b border-ink/15 pb-4">
		<div class="flex flex-col gap-1">
			<div class="flex items-center gap-2">
				<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-ink text-card">
					{t().course.unitLabel} {String(unit.order).padStart(2, "0")}
				</span>
				<span class="font-mono text-xs text-ink-muted">
					{t().course.checkpoint.passThreshold}
				</span>
			</div>
			<h2 class="font-display text-xl font-bold text-ink">
				{t().course.checkpoint.title}: {i18n.locale === "es" ? unit.titleEs : unit.titleEn}
			</h2>
			<p class="font-sans text-xs text-ink-muted">
				{t().course.checkpoint.subtitle}
			</p>
		</div>

		<button
			type="button"
			onclick={onClose}
			class="mech-btn px-3 py-1.5 font-display text-xs font-bold bg-panel text-ink cursor-pointer"
		>
			{t().course.checkpoint.closeButton}
		</button>
	</div>

	{#if finished}
		<div class="mech-card p-6 bg-paper/70 flex flex-col items-center gap-4 text-center">
			<span
				class="data-pill px-3 py-1 text-xs font-mono font-bold {passed
					? 'bg-success text-card'
					: 'bg-tone-2-strong text-card'}"
			>
				{passed ? t().course.checkpoint.passedTitle : t().course.checkpoint.retryTitle}
			</span>
			<p class="font-display text-3xl font-extrabold text-ink tabular-nums">
				{score} / {questions.length}
			</p>
			<div class="flex flex-wrap items-center justify-center gap-3">
				<button
					type="button"
					onclick={restart}
					class="mech-btn px-4 py-2 font-display text-xs font-bold bg-card text-ink cursor-pointer"
				>
					{t().course.checkpoint.retakeButton}
				</button>
				<button
					type="button"
					onclick={onClose}
					class="mech-btn px-4 py-2 font-display text-xs font-bold bg-action text-card cursor-pointer"
				>
					{t().course.checkpoint.closeButton}
				</button>
			</div>
		</div>
	{:else if currentQuestion}
		{@const chosen = chosenOptions[currentQuestion.id]}
		{@const options = i18n.locale === "es" ? currentQuestion.optionsEs : currentQuestion.optionsEn}
		<div class="flex items-center justify-between gap-2 text-xs font-mono text-ink-muted">
			<span class="data-pill px-2.5 py-0.5 font-bold">
				{t().course.checkpoint.questionLabel} {currentIndex + 1} / {questions.length}
			</span>
			<span class="tabular-nums font-bold">
				{score} / {questions.length}
			</span>
		</div>

		<div class="mech-card p-5 bg-paper/70 flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<p class="font-display text-base md:text-lg font-bold text-ink">
					{i18n.locale === "es" ? currentQuestion.promptEs : currentQuestion.promptEn}
				</p>
				{#if currentQuestion.audio && currentQuestion.audio.length > 0}
					<button
						type="button"
						disabled={playing}
						onclick={() => void playQuestionAudio(currentQuestion)}
						class="mech-btn px-3 py-1.5 text-xs font-mono font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-40 bg-card"
					>
						<span aria-hidden="true">{playing ? "…" : "▶"}</span>
						<span>{t().course.checkpoint.listenButton}</span>
					</button>
				{/if}
			</div>

			{#if audioUnavailable}
				<span role="status" aria-live="polite" class="data-pill self-start bg-alert px-2 py-0.5 text-xs font-bold text-card">
					{t().common.audioUnavailable}
				</span>
			{/if}

			{#if currentQuestion.hanziDisplay}
				<div class="flex justify-center py-2">
					<span class="font-hanzi text-5xl font-bold text-ink">
						{currentQuestion.hanziDisplay}
					</span>
				</div>
			{/if}

			<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
				{#each options as option, optIdx (option)}
					{@const isSelected = chosen === optIdx}
					{@const isCorrectOption = optIdx === currentQuestion.correctIndex}
					<button
						type="button"
						disabled={chosen !== undefined}
						onclick={() => selectOption(currentQuestion, optIdx)}
						aria-pressed={isSelected}
						class="mech-btn p-3.5 text-left font-sans text-sm font-bold cursor-pointer disabled:cursor-default {chosen !== undefined
							? isCorrectOption
								? 'bg-success text-card disabled:opacity-100'
								: isSelected
									? 'bg-alert text-card disabled:opacity-100'
									: 'bg-card text-ink-muted disabled:opacity-75'
							: 'bg-card text-ink hover:bg-panel'}"
					>
						{option}
					</button>
				{/each}
			</div>

			{#if chosen !== undefined}
				<div class="flex justify-end pt-2 border-t border-ink/15">
					<button
						type="button"
						onclick={() => void advance()}
						class="mech-btn px-4 py-2 font-display text-xs font-bold bg-action text-card cursor-pointer inline-flex items-center gap-1.5"
					>
						<span>
							{currentIndex + 1 >= questions.length
								? t().course.checkpoint.finishButton
								: t().common.next}
						</span>
						<span aria-hidden="true">→</span>
					</button>
				</div>
			{/if}
		</div>
	{/if}
</article>
