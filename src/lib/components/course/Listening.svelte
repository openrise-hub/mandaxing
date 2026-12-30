<script lang="ts">
	import { listening } from "#lib/course/listening.svelte";
	import { syllableToTonePinyin } from "#lib/data/pinyin";
	import { t } from "#lib/i18n/index.svelte";
	import { shuffle } from "#lib/utils/shuffle";
	import ToneContourIcon from "../tone-lab/ToneContourIcon.svelte";
	import Choices from "./Choices.svelte";
	import Speaker from "./Speaker.svelte";

	let { syllable, finish }: { syllable: string; finish: () => void } = $props();
	const audio = listening();
	const order = shuffle([1, 2, 3, 4]);
	let index = $state(0);
	let solved = $state(false);
	let heard = $state(false);
	let tone = $derived(order[index] ?? 1);
	let labels = $derived(t().toneLab.tones);
	let c = $derived(t().course);
	let descriptions = $derived(
		[labels.tone1, labels.tone2, labels.tone3, labels.tone4].map(
			(label, i) =>
				`${syllableToTonePinyin(syllable, i + 1)} · ${label.description}`,
		),
	);

	async function play() {
		if (await audio.play("tone", [{ syllable, tone }])) heard = true;
	}

	function answer() {
		solved = true;
		if (index === 3) finish();
	}

	function next() {
		audio.stop();
		index++;
		solved = false;
		heard = false;
	}
</script>

<p class="count">{c.question} {index + 1} {c.of} 4</p>
<h2>{c.tones}</h2>
<p class="instruction">{c.listenTip}</p>
{#key index}
	<div class="flex flex-wrap gap-4 items-center">
		<button
			type="button"
			class="secondary"
			onclick={play}
		>
			<Speaker active={!!audio.active} />{t().toneLab.playReference}
		</button>
		{#if audio.failed}<span role="status">{t().common.audioUnavailable}. {c.visual}</span>
			<ToneContourIcon {tone} class="w-20 h-12" />
			<span class="sr-only">{descriptions[tone-1]}</span>
		{/if}
	</div>
	<Choices {solved} correct={tone-1} disabled={!heard && !audio.failed} oncorrect={answer}
	options={descriptions}/>
	{#if solved && index<3}
		<button
			type="button"
			class="primary justify-self-end"
			onclick={next}
		>
			{c.nextQuestion} <span aria-hidden="true">→</span>
		</button>
	{/if}
{/key}
