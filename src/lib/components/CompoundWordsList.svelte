<script lang="ts">
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";

	interface Props {
		items: AnyWordBankItem[];
	}

	let { items }: Props = $props();
</script>

<section class="mech-card flex flex-col gap-3 p-4">
	<h2 class="font-display text-sm font-bold text-ink">
		{t().hanziStudio.compoundWords}
	</h2>
	<ul class="flex flex-wrap gap-2">
		{#each items as item (item.id)}
			<li class="data-pill flex max-w-full flex-wrap items-baseline gap-x-2 gap-y-0.5 px-3 py-1.5">
				<span class="hanzi text-lg">{item.characters}</span>
				<span class="font-mono text-xs">{item.pinyin}</span>
				<span class="text-xs text-ink-muted">
					{i18n.locale === "es" ? item.es : item.en}
				</span>
			</li>
		{/each}
	</ul>
</section>
