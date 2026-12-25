<script lang="ts">
	import CategoryReviewButton from "#lib/components/CategoryReviewButton.svelte";
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { wordMatrix } from "#lib/state/word-matrix.svelte";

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
					<th scope="col" class="py-3 px-4 text-center">{t().matrix.stability}</th>
					<th scope="col" class="py-3 px-4 text-right">{t().matrix.audio}</th>
				</tr>
			</thead>
			<tbody class="divide-y divide-ink/15">
				{#if wordMatrix.filteredWords.length === 0}
					<tr>
						<td colspan="5" class="py-8 text-center text-sm text-ink-muted">
							{t().matrix.noResults}
						</td>
					</tr>
				{:else}
					{#each wordMatrix.filteredWords as item (item.id)}
						<tr class="content-auto hover:bg-panel/40 transition-colors">
							<td class="py-3 px-4 font-hanzi text-2xl font-bold text-ink">
								{item.characters}
							</td>
							<td class="py-3 px-4 font-mono text-sm font-medium text-ink">
								{item.pinyin}
							</td>
							<td class="py-3 px-4 font-sans text-sm text-ink-muted">
								{itemMeaning(item)}
							</td>
							<td class="py-3 px-4 text-center">
								{#if wordMatrix.stabilityMap[item.id]}
									<span class="data-pill px-2 py-0.5 text-xs text-success bg-paper font-mono tabular-nums">
										{wordMatrix.stabilityMap[item.id]}d
									</span>
								{:else}
									<span class="font-mono text-xs text-ink-muted tabular-nums">
										-
									</span>
								{/if}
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

	<CategoryReviewButton />
</div>
