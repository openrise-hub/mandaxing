<script lang="ts">
	import { type LessonContent, sound } from "#lib/course/lessons";
	import { listening } from "#lib/course/listening.svelte";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { shuffle } from "#lib/utils/shuffle";
	import Choices from "./Choices.svelte";
	import Speaker from "./Speaker.svelte";

	let { words, finish }: { words: LessonContent["words"]; finish: () => void } =
		$props();
	const audio = listening();
	let c = $derived(t().course);
	let index = $state(0);
	let quiz = $state(false);
	let solved = $state(false);
	let rounds = $derived(
		shuffle(words)
			.slice(0, 3)
			.map((word) => ({
				word,
				options: shuffle([
					word,
					...shuffle(words.filter((w) => w !== word)).slice(0, 2),
				]),
			})),
	);
	let round = $derived(rounds[index]);

	function toggle() {
		audio.stop();
		quiz = !quiz;
		window.scrollTo(0, 0);
	}

	function answer() {
		solved = true;
		if (index === rounds.length - 1) finish();
	}
</script>

{#if quiz && round}
	<p class="count">{c.word} {index + 1} {c.of} {rounds.length}</p>
	<h2>{c.meaning}</h2>
	{#key index}
		{@const word = round.word}
		<button
			type="button"
			class="secondary justify-self-start"
			onclick={() => audio.play(word.id, sound(word))}
		>
			<span lang="zh" class="font-hanzi text-2xl">{word.characters}</span>{word.pinyin}<Speaker active={!!audio.active} />
		</button>
		<Choices options={round.options.map(w=>w[i18n.locale])} correct={round.options.indexOf(word)} {solved} oncorrect={answer}/>
		<div class="flex flex-wrap justify-between gap-2">
			<button
				type="button"
				class="back-link"
				onclick={toggle}
			>
				{c.reviewWords}
			</button>
			{#if solved && index<rounds.length - 1}
				<button
					type="button"
					class="primary"
					onclick={() => {audio.stop();solved=false;index++}}
				>
					{c.nextWord} <span aria-hidden="true">→</span>
				</button>
			{/if}
		</div>
	{/key}
{:else}
	<h2>{c.vocabulary}</h2>
	<p class="instruction">{c.wordsHint}</p>
	<div class="grid sm:grid-cols-2 gap-2">
		{#each words as word}
			<button
				type="button"
				class="answer justify-start text-left"
				onclick={() => audio.play(word.id, sound(word))}
			>
				<span class="font-hanzi text-2xl w-16 shrink-0" lang="zh">{word.characters}</span>
				<span class="flex-1"><strong class="block">{word.pinyin}</strong>{word[i18n.locale]}</span>
				<Speaker active={audio.active === word.id} />
			</button>
		{/each}
	</div>
	<button
		type="button"
		class="primary justify-self-end"
		onclick={toggle}
	>
		{c.match} <span aria-hidden="true">→</span>
	</button>
{/if}
{#if audio.failed}<p class="text-alert" role="status">{t().common.audioUnavailable}</p>{/if}
