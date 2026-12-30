<script lang="ts">
	import type { LessonContent } from "#lib/course/lessons";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { validateSentenceAssembly } from "#lib/syntax/validator";
	import { shuffle } from "#lib/utils/shuffle";

	let {
		sentences,
		finish,
	}: { sentences: LessonContent["sentences"]; finish: () => void } = $props();
	let index = $state(0);
	let c = $derived(t().course);
	let sentence = $derived(sentences[index]);
	let tiles = $derived(
		shuffle(
			sentence?.wordPool.filter((word) =>
				sentence?.targetOrder.includes(word.id),
			) ?? [],
		),
	);
	let placed = $state<string[]>([]);
	let hint = $state("");
	let solved = $derived(placed.length === sentence?.targetOrder.length);

	function pick(id: string) {
		if (!sentence) return;
		const result = validateSentenceAssembly([...placed, id], sentence);
		if (!result.valid) {
			const next = tiles.find(
				(word) => validateSentenceAssembly([...placed, word.id], sentence).valid,
			);
			hint = next?.characters ?? "";
			return;
		}
		placed.push(id);
		hint = "";
		if (result.completed && index === sentences.length - 1) finish();
	}
</script>

{#if sentence}
	<p class="count">{c.sentence} {index + 1} {c.of} {sentences.length}</p>
	<div>
		<h2>{c.sentences}</h2>
		<p class="instruction mt-2">{c.assemble}</p>
	</div>
	{#key index}
		<h3>{i18n.locale === "es"?sentence.promptEs:sentence.promptEn}</h3>
		<div class="min-h-20 bg-paper border-b-2 flex items-center justify-center flex-wrap p-3 font-hanzi text-2xl sm:text-3xl" lang="zh" aria-live="polite">
			{#each placed as id}<span>{tiles.find(w=>w.id === id)?.characters}</span>{/each}
			{#if !solved}<span aria-hidden="true" class="mx-1 w-8 border-b-2 border-ink-muted h-9"></span>{/if}
		</div>
		<div class="flex flex-wrap justify-center gap-2">
			{#each tiles as word}
				<button
					type="button"
					class="answer flex-col gap-1 flex-auto"
					onclick={() => pick(word.id)}
					disabled={placed.includes(word.id)}
				>
					<span lang="zh" class="font-hanzi text-xl">{word.characters}</span>
					<span>{word.pinyin}</span>
					<span class="text-xs">{word[i18n.locale]}</span>
				</button>
			{/each}
		</div>
		<div role="status">
			{#if hint}<p class="text-alert">{c.hint} <strong lang="zh">{hint}</strong></p>
			{:else if solved}
				<p class="text-success font-bold">✓ {t().common.valid}</p>
				<p>{i18n.locale === "es"?sentence.grammarNoteEs:sentence.grammarNoteEn}</p>
			{/if}
		</div>
		{#if solved && index<sentences.length - 1}
			<button
				type="button"
				class="primary justify-self-end"
				onclick={() => {placed=[];index++}}
			>
				{c.nextSentence} <span aria-hidden="true">→</span>
			</button>
		{/if}
	{/key}
{/if}
