<script lang="ts">
	import { type LessonContent, sound } from "#lib/course/lessons";
	import { listening } from "#lib/course/listening.svelte";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import Choices from "./Choices.svelte";
	import Speaker from "./Speaker.svelte";

	let {
		passage,
		finish,
	}: { passage: LessonContent["passage"]; finish: () => void } = $props();
	const audio = listening();
	let c = $derived(t().course);
	let spanish = $derived(i18n.locale === "es");
	let index = $state(0);
	let question = $derived(passage.questions?.[index]);
	let solved = $state(false);

	function answer() {
		solved = true;
		if (index + 1 === passage.questions?.length) finish();
	}
</script>

<div>
	<h2>{c.reader}</h2>
	<p class="instruction mt-2">{c.readHint}</p>
</div>
<div class="divide-y divide-ink/20 border-y border-ink/20">
	{#each passage.sentences as line}
		<button
			type="button"
			class="w-full flex gap-4 items-center text-left py-3 px-1 hover:bg-paper cursor-pointer"
			onclick={() => audio.play(line.id, sound(line))}
		>
			<Speaker active={audio.active === line.id} />
			<span>
				<span lang="zh" class="block font-hanzi text-xl">{line.hanzi}</span>
				<span class="block my-1">{line.pinyin}</span>
				<span class="block text-sm text-ink-muted">{line[i18n.locale]}</span>
			</span>
		</button>
	{/each}
</div>
{#if audio.failed}<p role="status" class="text-alert">{t().common.audioUnavailable}</p>{/if}
{#if question}
	{#key index}
		<div aria-live="polite">
			<p class="count">{c.question} {index + 1} {c.of} {passage.questions?.length}</p>
			<h3 class="mt-1">{spanish ? question.promptEs:question.promptEn}</h3>
		</div>
		<Choices options={spanish ? question.optionsEs:question.optionsEn} correct={question.correctIndex} {solved} oncorrect={answer} />
		{#if solved && index + 1<(passage.questions?.length??0)}
			<button
				type="button"
				class="primary justify-self-end"
				onclick={() => {solved=false;index++}}
			>
				{c.nextQuestion} <span aria-hidden="true">→</span>
			</button>
		{/if}
	{/key}
{/if}
