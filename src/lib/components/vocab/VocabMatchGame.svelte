<script lang="ts">
	import { onDestroy } from "svelte";
	import type { AnyWordBankItem } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { formatUnit } from "#lib/i18n/plural";
	import { course } from "#lib/state/course.svelte";
	import { shuffle } from "#lib/utils/shuffle";

	interface Props {
		items: AnyWordBankItem[];
		categoryKey: string;
	}

	let { items, categoryKey }: Props = $props();

	interface MatchTile {
		id: string;
		wordId: string;
		type: "hanzi" | "meaning";
		matched: boolean;
	}

	let matchTiles = $state<MatchTile[]>([]);
	let selectedTileA = $state<number | null>(null);
	let selectedTileB = $state<number | null>(null);
	let matchTimerSeconds = $state(0);
	let matchTimerActive = $state(false);
	let matchTimerInterval: ReturnType<typeof setInterval> | null = null;
	let mismatchTimeout: ReturnType<typeof setTimeout> | null = null;
	let matchGameCompleted = $state(false);
	let mismatchFlash = $state(false);

	let wordById = $derived(new Map(items.map((item) => [item.id, item])));

	function clearTimers() {
		if (matchTimerInterval) {
			clearInterval(matchTimerInterval);
			matchTimerInterval = null;
		}
		if (mismatchTimeout) {
			clearTimeout(mismatchTimeout);
			mismatchTimeout = null;
		}
	}

	function initMatch() {
		clearTimers();
		matchTimerActive = false;
		matchTimerSeconds = 0;
		matchGameCompleted = false;
		selectedTileA = null;
		selectedTileB = null;
		mismatchFlash = false;

		const pool = shuffle(items).slice(0, 6);
		const tiles: MatchTile[] = [];
		for (const word of pool) {
			tiles.push({
				id: `h_${word.id}`,
				wordId: word.id,
				type: "hanzi",
				matched: false,
			});
			tiles.push({
				id: `m_${word.id}`,
				wordId: word.id,
				type: "meaning",
				matched: false,
			});
		}
		matchTiles = shuffle(tiles);
	}

	$effect(() => {
		void categoryKey;
		initMatch();
	});

	onDestroy(() => {
		clearTimers();
	});

	function startTimer() {
		if (matchTimerActive) return;
		matchTimerActive = true;
		const startTime = performance.now();
		matchTimerInterval = setInterval(() => {
			matchTimerSeconds = Math.floor((performance.now() - startTime) / 100) / 10;
		}, 100);
	}

	function handleTileClick(index: number) {
		const tile = matchTiles[index];
		if (!tile || tile.matched || mismatchFlash) return;
		if (!matchTimerActive) startTimer();

		if (selectedTileA === null) {
			selectedTileA = index;
			return;
		}
		if (selectedTileA === index) return;

		selectedTileB = index;
		const tileA = matchTiles[selectedTileA];
		const tileB = matchTiles[selectedTileB];

		if (
			tileA &&
			tileB &&
			tileA.wordId === tileB.wordId &&
			tileA.type !== tileB.type
		) {
			tileA.matched = true;
			tileB.matched = true;
			selectedTileA = null;
			selectedTileB = null;
			if (matchTiles.every((entry) => entry.matched)) {
				clearTimers();
				matchTimerActive = false;
				matchGameCompleted = true;
				void course.markVocabularyCompleteForCategory(categoryKey);
			}
		} else {
			mismatchFlash = true;
			mismatchTimeout = setTimeout(() => {
				mismatchTimeout = null;
				selectedTileA = null;
				selectedTileB = null;
				mismatchFlash = false;
			}, 600);
		}
	}

	function tileText(tile: MatchTile): string {
		const word = wordById.get(tile.wordId);
		if (!word) return "";
		if (tile.type === "hanzi") return word.characters;
		return i18n.current === "es" ? word.es : word.en;
	}
</script>

<div class="mx-auto flex w-full max-w-2xl flex-col gap-6">
	<div class="flex items-center justify-between text-xs font-mono text-ink-muted">
		<span class="data-pill px-2.5 py-1 font-bold">
			{t().matrix.matchPrompt}
		</span>
		<span class="tabular-nums font-bold">
			{matchTimerSeconds.toFixed(1)}s
		</span>
	</div>

	{#if matchGameCompleted}
		<div class="mech-card p-8 flex flex-col items-center gap-4 text-center">
			<span class="data-pill px-3 py-1 text-sm font-bold bg-success text-white">
				{t().common.valid}
			</span>
			<h3 class="font-display text-2xl font-bold text-ink">
				{t().matrix.matchComplete} {matchTimerSeconds.toFixed(1)} {formatUnit(i18n.locale, Number(matchTimerSeconds.toFixed(1)), t().matrix.secondSingular, t().matrix.seconds)}
			</h3>
			<button
				type="button"
				onclick={initMatch}
				class="mech-btn px-6 py-2.5 font-display text-sm font-bold bg-action text-white hover:bg-blue-700 cursor-pointer mt-2"
			>
				{t().matrix.playAgain}
			</button>
		</div>
	{:else}
		<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
			{#each matchTiles as tile, idx (tile.id)}
				{@const isSelected = selectedTileA === idx || selectedTileB === idx}
				<button
					type="button"
					disabled={tile.matched}
					onclick={() => handleTileClick(idx)}
					class="mech-card min-h-[90px] p-3 flex flex-col items-center justify-center text-center cursor-pointer transition-colors select-none disabled:opacity-20 disabled:cursor-default {isSelected && !mismatchFlash ? 'bg-action/10' : ''}"
					class:bg-card={!isSelected && !tile.matched}
					class:ring-2={isSelected}
					class:ring-action={isSelected && !mismatchFlash}
					class:ring-alert={isSelected && mismatchFlash}
					class:bg-red-50={isSelected && mismatchFlash}
				>
					{#if tile.type === "hanzi"}
						<span class="font-hanzi text-2xl font-bold text-ink">
							{tileText(tile)}
						</span>
					{:else}
						<span class="font-sans text-xs font-bold text-ink-muted">
							{tileText(tile)}
						</span>
					{/if}
				</button>
			{/each}
		</div>

		<div class="flex justify-center pt-2">
			<button
				type="button"
				onclick={initMatch}
				class="mech-btn px-4 py-1.5 font-display text-xs font-bold text-ink-muted hover:text-ink cursor-pointer"
			>
				{t().matrix.playAgain}
			</button>
		</div>
	{/if}
</div>
