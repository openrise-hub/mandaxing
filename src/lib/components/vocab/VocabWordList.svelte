<script lang="ts">
	import WordDetailDialog from "#lib/components/vocab/WordDetailDialog.svelte";
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { wordMatrix } from "#lib/state/word-matrix.svelte";

	let selectedWord = $state<AnyWordBankItem | null>(null);
	let detailOpen = $state(false);

	function openWordDetail(item: AnyWordBankItem): void {
		selectedWord = item;
		detailOpen = true;
	}

	function itemMeaning(item: AnyWordBankItem): string {
		return i18n.current === "es" ? item.es : item.en;
	}
</script>

<div class="mech-card p-3 flex items-center gap-3 focus-within:outline-2 focus-within:outline-action focus-within:outline-offset-2">
	<label for="vocab-search" class="sr-only">{t().common.search}</label>
	<svg class="w-4 h-4 text-ink-muted flex-shrink-0" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
		<path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
	</svg>
	<input
		id="vocab-search"
		name="search"
		type="search"
		autocomplete="off"
		spellcheck={false}
		bind:value={wordMatrix.searchQuery}
		placeholder={t().matrix.searchPlaceholder}
		class="w-full min-h-6 bg-transparent font-sans text-base sm:text-sm text-ink placeholder:text-ink-muted/60 focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-2"
	/>
	{#if wordMatrix.searchQuery}
		<button
			type="button"
			onclick={() => { wordMatrix.searchQuery = ""; }}
			class="min-h-7 min-w-7 inline-flex items-center justify-center text-xs font-mono text-ink-muted hover:text-ink cursor-pointer"
			aria-label={t().common.clear}
		>
			<span aria-hidden="true">×</span>
		</button>
	{/if}
</div>

<div class="mech-card overflow-hidden">
	<div class="overflow-x-auto">
		<table class="w-full text-left border-collapse" aria-label={t().matrix.title}>
			<thead>
				<tr class="border-b border-ink bg-panel font-display text-xs font-bold text-ink">
					<th scope="col" class="py-3 px-4">{t().matrix.character}</th>
					<th scope="col" class="py-3 px-4">{t().matrix.pinyin}</th>
					<th scope="col" class="py-3 px-4">{t().matrix.meaning}</th>
					<th scope="col" class="py-3 px-4 text-right">{t().matrix.audio}</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-ink/15">
				{#if wordMatrix.filteredWords.length === 0}
					<tr>
						<td colspan="4" class="py-8 text-center text-sm text-ink-muted">
							{t().matrix.noResults}
						</td>
					</tr>
				{:else}
					{#each wordMatrix.filteredWords as item (item.id)}
						<tr class="content-auto hover:bg-panel/40 transition-colors">
							<td class="px-4 font-hanzi text-2xl font-bold text-ink">
								<button
									type="button"
									onclick={() => openWordDetail(item)}
									class="w-full min-h-[44px] py-2 text-left cursor-pointer hover:text-action transition-colors"
								>
									{item.characters}
								</button>
							</td>
							<td class="py-3 px-4 font-mono text-sm font-medium text-ink">
								{item.pinyin}
							</td>
							<td class="px-4 font-sans text-sm text-ink-muted">
								<button
									type="button"
									onclick={() => openWordDetail(item)}
									class="w-full min-h-[44px] py-2 text-left flex items-center justify-between gap-2 cursor-pointer hover:text-ink transition-colors"
								>
									<span>{itemMeaning(item)}</span>
									<span class="font-mono text-xs opacity-60 shrink-0" aria-hidden="true">›</span>
								</button>
							</td>
							<td class="py-3 px-4 text-right">
								<button
									type="button"
									disabled={wordMatrix.playingId === item.id}
									onclick={() => void wordMatrix.playAudio(item)}
									class="mech-btn px-2.5 py-1 text-xs font-mono inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
									aria-label="{t().common.playAudio}: {item.characters}"
								>
									{#if wordMatrix.playingId === item.id}
										<span>…</span>
									{:else}
										<span aria-hidden="true">▶</span>
									{/if}
								</button>
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>
</div>

<WordDetailDialog
	item={selectedWord}
	category={wordMatrix.activeCategory}
	open={detailOpen}
	onOpenChange={(next) => {
		detailOpen = next;
	}}
/>
