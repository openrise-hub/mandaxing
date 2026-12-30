<script lang="ts">
	import { type LessonContent, sound } from "#lib/course/lessons";
	import { listening } from "#lib/course/listening.svelte";
	import type { CourseUnit } from "#lib/data/course-units";
	import { syllableToTonePinyin } from "#lib/data/pinyin";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import ToneContourIcon from "../tone-lab/ToneContourIcon.svelte";
	import Speaker from "./Speaker.svelte";

	let { unit, content }: { unit: CourseUnit; content: LessonContent } = $props();
	let syllable = $derived(content.syllable);
	let greeting = $derived(content.passage.sentences[0]);
	const audio = listening();
	let c = $derived(t().course);
	let spanish = $derived(i18n.locale === "es");
	let lesson = $derived(unit.grammar);
	let tones = $derived(t().toneLab.tones);
</script>

<div>
	<h2>{unit.order === 1 ? c.basics:spanish ? lesson.titleEs:lesson.titleEn}</h2>
	<p class="instruction mt-3">{unit.order === 1 ? c.intro:spanish ? lesson.summaryEs:lesson.summaryEn}</p>
</div>
<p class="instruction">{c.tryTone}</p>
<div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
	{#each [tones.tone1, tones.tone2, tones.tone3, tones.tone4] as label, i}
		{@const tone = i + 1}
		{@const pinyin = syllableToTonePinyin(syllable, tone)}
		<button
			type="button"
			class="answer flex-col gap-1 px-1 py-3"
			class:playing={audio.active === pinyin}
			onclick={() => audio.play(pinyin,[{syllable, tone}])}
		>
			<span class="text-xs font-bold uppercase tracking-wide">{label.name}</span>
			<span style:color="var(--color-tone-{tone})"><ToneContourIcon {tone} class="w-16 h-10" /></span>
			<span class="flex items-center gap-2 font-bold text-2xl">{pinyin}<Speaker active={audio.active === pinyin} /></span>
			<span class="text-xs text-ink-muted">{label.description}</span>
		</button>
	{/each}
</div>
{#if audio.failed}<p role="status" class="text-alert">{t().common.audioUnavailable}</p>{/if}
<div class="border-t border-ink/25 pt-4">
	<h3>{c.examples}</h3>
	{#if unit.order === 1}<p class="instruction mt-2">{c.hello}</p>{/if}
	{#each lesson.examples.slice(0, unit.order === 1 ? 1:2) as example}
		{#if unit.order === 1 && greeting}
			{@const notes = sound(greeting).slice(0, Array.from(example.hanzi.replace(/[！。]/g,"")).length)}
			<button
				type="button"
				class="mt-3 flex gap-3 items-center text-left w-full border-l-4 border-tone-1 pl-3 hover:bg-paper cursor-pointer"
				onclick={() => audio.play("greeting", notes)}
			>
				<Speaker active={audio.active === "greeting"} />
				<span>
					<span lang="zh" class="block font-hanzi text-xl">{example.hanzi}</span>
					<span class="block">{example.pinyin}</span>
					<span class="block text-sm text-ink-muted">{example[i18n.locale]}</span>
				</span>
			</button>
		{:else}
			<div class="mt-3 border-l-4 border-tone-1 pl-3">
				<p lang="zh" class="font-hanzi text-xl">{example.hanzi}</p>
				<p>{example.pinyin}</p>
				<p class="text-sm text-ink-muted">{example[i18n.locale]}</p>
			</div>
		{/if}
	{/each}
</div>

<style>
	.playing {
		background: var(--color-panel);
	}
</style>
