<script lang="ts">
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import type { ComponentBreakdown } from "#lib/types/catalogs";

	interface Props {
		character: string;
		breakdown: ComponentBreakdown | null;
		source: AnyWordBankItem | null;
		pinyin?: string | undefined;
		en?: string | undefined;
		es?: string | undefined;
	}

	let {
		character,
		breakdown,
		source,
		pinyin = "",
		en = "",
		es = "",
	}: Props = $props();

	let radicalMeaning = $derived(
		breakdown === null
			? null
			: i18n.locale === "es"
				? breakdown.radicalMeaning.es
				: breakdown.radicalMeaning.en,
	);

	let gloss = $derived(i18n.locale === "es" ? es : en);
</script>

<article class="mech-card flex flex-col gap-4 p-5">
	<div class="flex items-end justify-between gap-3">
		<p class="hanzi text-6xl leading-none">{character}</p>
		{#if source}
			<span class="data-pill px-2 py-1 font-mono text-xs">
				{source.characters} · {source.pinyin}
			</span>
		{:else if pinyin}
			<span class="data-pill px-2 py-1 font-mono text-xs">
				{pinyin}
			</span>
		{/if}
	</div>
	{#if !breakdown && gloss}
		<p class="text-sm text-ink-muted">{gloss}</p>
	{/if}
	{#if breakdown}
		<dl class="flex flex-col gap-3 text-sm">
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
				<dt class="min-w-28 sm:w-40 font-display text-xs font-bold">
					{t().hanziStudio.radicalLabel}
				</dt>
				<dd class="flex items-center gap-2">
					<span class="hanzi text-2xl leading-none">{breakdown.radical}</span>
					<span class="text-ink-muted">{radicalMeaning}</span>
				</dd>
			</div>
			<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
				<dt class="min-w-28 sm:w-40 font-display text-xs font-bold">
					{t().hanziStudio.phoneticLabel}
				</dt>
				{#if breakdown.phonetic}
					<dd class="flex items-center gap-2">
						<span class="hanzi text-2xl leading-none">{breakdown.phonetic}</span>
						{#if breakdown.phoneticHint}
							<span class="font-mono text-ink-muted">{breakdown.phoneticHint}</span>
						{/if}
					</dd>
				{:else}
					<dd class="text-ink-muted">{t().hanziStudio.noPhonetic}</dd>
				{/if}
			</div>
		</dl>
	{/if}
</article>
