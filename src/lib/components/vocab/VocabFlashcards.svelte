<script lang="ts">
	import { toneCssVar } from "#lib/data/pinyin";
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { wordMatrix } from "#lib/state/word-matrix.svelte";

	interface Props {
		items: AnyWordBankItem[];
		categoryKey: string;
	}

	let { items, categoryKey }: Props = $props();

	let cardIndex = $state(0);
	let isFlipped = $state(false);

	let currentCard = $derived(
		items[cardIndex % Math.max(1, items.length)] ?? items[0],
	);

	function itemMeaning(item: AnyWordBankItem): string {
		return i18n.current === "es" ? item.es : item.en;
	}

	$effect(() => {
		void categoryKey;
		cardIndex = 0;
		isFlipped = false;
	});

	function nextCard() {
		if (items.length === 0) return;
		cardIndex = (cardIndex + 1) % items.length;
		isFlipped = false;
	}

	function prevCard() {
		if (items.length === 0) return;
		cardIndex = (cardIndex - 1 + items.length) % items.length;
		isFlipped = false;
	}

	function flipCard() {
		isFlipped = !isFlipped;
	}

	function handleKeydown(event: KeyboardEvent) {
		const target = event.target;
		if (
			target instanceof HTMLInputElement ||
			target instanceof HTMLTextAreaElement ||
			target instanceof HTMLSelectElement
		) {
			return;
		}
		if (event.code === "Space" || event.key === "Enter") {
			if (
				target instanceof HTMLButtonElement ||
				target instanceof HTMLAnchorElement
			) {
				return;
			}
			event.preventDefault();
			flipCard();
		} else if (event.key === "ArrowRight") {
			nextCard();
		} else if (event.key === "ArrowLeft") {
			prevCard();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="mx-auto flex w-full max-w-xl flex-col gap-6">
	{#if currentCard}
		<div class="flex items-center justify-between text-xs font-mono text-ink-muted">
			<span class="data-pill px-2.5 py-1 font-bold">
				{cardIndex + 1} / {items.length}
			</span>
			<span>{t().matrix.flipHint}</span>
		</div>

		<div class="mech-card relative overflow-hidden bg-card transition-transform hover:-translate-y-0.5">
			<div class="absolute top-0 left-0 right-0 flex flex-col pointer-events-none" aria-hidden="true">
				<span class="h-1 bg-tone-1"></span>
				<span class="h-1 bg-tone-2"></span>
				<span class="h-1 bg-tone-3"></span>
				<span class="h-1 bg-tone-4"></span>
			</div>

			<div class="absolute top-4 right-4 z-10">
				<button
					type="button"
					onclick={() => void wordMatrix.playAudio(currentCard)}
					class="mech-btn px-3 py-1.5 text-xs font-mono inline-flex items-center gap-1 cursor-pointer"
					aria-label="{t().common.playAudio}: {currentCard.characters}"
				>
					<span aria-hidden="true">▶</span>
				</button>
			</div>

			<button
				type="button"
				onclick={flipCard}
				class="w-full min-h-[260px] p-8 flex flex-col items-center justify-center cursor-pointer select-none text-center"
			>
				{#if !isFlipped}
					<div class="flex flex-col items-center gap-3">
						<span class="font-hanzi text-6xl font-bold text-ink">
							{currentCard.characters}
						</span>
						<span class="font-sans text-xs text-ink-muted mt-2">
							{t().matrix.flipHint}
						</span>
					</div>
				{:else}
					<div class="flex flex-col items-center gap-2">
						<span class="font-hanzi text-2xl font-bold text-ink-muted/80">
							{currentCard.characters}
						</span>
						<span class="font-mono text-3xl font-bold text-ink">
							{currentCard.pinyin}
						</span>
						<span class="font-sans text-lg font-bold text-action mt-1">
							{itemMeaning(currentCard)}
						</span>
						<div class="flex gap-1.5 mt-3">
							{#each currentCard.tones as tone}
								<span
									class="data-pill px-2.5 py-0.5 text-xs text-card font-bold"
									style="background-color: {toneCssVar(tone)};"
								>
									T{tone}
								</span>
							{/each}
						</div>
					</div>
				{/if}
			</button>
		</div>

		<div class="flex items-center justify-between pt-2">
			<button
				type="button"
				disabled={cardIndex === 0}
				onclick={prevCard}
				class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
			>
				<span aria-hidden="true">←</span>
				<span>{t().common.previous}</span>
			</button>

			<button
				type="button"
				onclick={flipCard}
				class="mech-btn px-5 py-2 font-display text-sm font-bold bg-panel text-ink cursor-pointer"
			>
				{t().matrix.flip}
			</button>

			<button
				type="button"
				disabled={cardIndex === items.length - 1}
				onclick={nextCard}
				class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
			>
				<span>{t().common.next}</span>
				<span aria-hidden="true">→</span>
			</button>
		</div>
	{/if}
</div>
