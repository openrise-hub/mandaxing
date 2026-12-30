<script lang="ts">
	import { onMount } from "svelte";
	import { syllableToTonePinyin } from "#lib/data/pinyin";
	import { t } from "#lib/i18n/index.svelte";
	import { HanziStudio } from "#lib/state/hanzi-studio.svelte";
	import { shuffle } from "#lib/utils/shuffle";
	import MizigeCanvas from "../MizigeCanvas.svelte";
	import Choices from "./Choices.svelte";

	let {
		characters,
		finish,
	}: { characters: readonly string[]; finish: () => void } = $props();
	const studio = new HanziStudio();
	const hints = {
		start: "strokeHintStart",
		end: "strokeHintEnd",
		deviation: "strokeHintDeviation",
	} as const;
	let c = $derived(t().course);
	let labels = $derived(t().hanziStudio);
	let index = $state(0);
	let character = $derived(characters[index] ?? "");
	let pronunciation = $derived(
		studio.current?.syllable
			? syllableToTonePinyin(studio.current.syllable, studio.current.tone)
			: studio.current?.pinyin,
	);
	let demo = $state(false);
	let alternate = $state(false);
	let recognized = $state(false);
	let drawn = $derived(
		studio.totalStrokes > 0 && studio.totalStrokes === studio.completedStrokes,
	);
	let solved = $derived(drawn || recognized);
	let choices = $derived(
		shuffle([
			character,
			...["好", "你", "他", "人", "大", "天"]
				.filter((x) => x !== character)
				.slice(0, 3),
		]),
	);

	function load() {
		demo = false;
		recognized = false;
		void studio.selectCharacter(character);
	}
	onMount(() => {
		load();
		return () => studio.dispose();
	});
	$effect(() => {
		if (solved && index === characters.length - 1) finish();
	});
</script>

<p class="count">{c.character} {index + 1} {c.of} {characters.length}</p>
<h2>{c.hanzi}</h2>
{#key index}
	{#if !alternate && (studio.status === "loading" || !studio.current)}
		<p role="status">{t().common.loading}</p>
	{:else if !alternate && studio.strokeData}
		<div class="grid gap-5 sm:grid-cols-2">
			<div class="max-w-[300px] w-full mx-auto"><MizigeCanvas {studio} disabled={demo || solved} demoPlaying={demo} onDemoStop={() => demo=false}/></div>
			<div class="flex flex-col items-start gap-4">
				<p><strong lang="zh" class="font-hanzi text-3xl">{character}</strong> {pronunciation}</p>
				<p class="instruction">{c.trace}</p>
				<div role="status">
					{#if !solved}
						<p class="count">{c.stroke} {studio.completedStrokes + 1} {c.of} {studio.totalStrokes}</p>
					{/if}
					{#if studio.rejectionReason}<p class="text-alert mt-2">{labels[hints[studio.rejectionReason]]}</p>{/if}
				</div>
				{#if !solved}
					<button
						type="button"
						class="secondary"
						onclick={() => demo=!demo}
					>
						{demo ? labels.stopDemo:labels.watchDemo}
					</button>
					<button
						type="button"
						class="back-link text-left"
						onclick={() => {demo=false;alternate=true}}
					>
						{c.alternative}
					</button>
				{/if}
			</div>
		</div>
	{:else}
		{#if !alternate}
			<div role="status">{c.noGrid} <button
				type="button"
				class="back-link"
				onclick={load}
			>
				{t().common.retry}
			</button></div>
		{/if}
		<p class="text-center"><span lang="zh" class="block font-hanzi text-6xl mb-3">{character}</span>{pronunciation}</p>
		<p class="instruction">{c.recognize}</p>
		<Choices options={choices} correct={choices.indexOf(character)} solved={recognized} oncorrect={() => recognized=true}/>
	{/if}
	{#if drawn}<p role="status" class="text-success font-bold">✓ {t().common.valid}</p>{/if}
	{#if solved && index<characters.length-1}
		<button
			type="button"
			class="primary justify-self-end"
			onclick={() => {index++;load()}}
		>
			{c.nextCharacter} <span aria-hidden="true">→</span>
		</button>
	{/if}
{/key}
