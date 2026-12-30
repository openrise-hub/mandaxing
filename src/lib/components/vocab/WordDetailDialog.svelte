<script lang="ts">
	import {
		Dialog,
		DialogBackdrop,
		DialogClose,
		DialogContent,
		DialogDescription,
		DialogTitle,
	} from "@ui-sdk/svelte/dialog";
	import type {
		AnyWordBankItem,
		StudioCharacterEntry,
		WordBankDefinition,
	} from "#lib/data/word-banks";
	import {
		findWordExamples,
		getWordCharacters,
		getWordUnits,
	} from "#lib/data/word-details";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import { studio } from "#lib/state/hanzi-studio.svelte";
	import { wordMatrix } from "#lib/state/word-matrix.svelte";

	interface Props {
		item: AnyWordBankItem | null;
		category: WordBankDefinition;
		open: boolean;
		onOpenChange: (open: boolean) => void;
	}

	let { item, category, open, onOpenChange }: Props = $props();

	let examples = $derived(item ? findWordExamples(item.characters, 3) : []);
	let chars = $derived(item ? getWordCharacters(item.characters) : []);
	let units = $derived(getWordUnits(category.key));
	let meaning = $derived(
		item ? (i18n.current === "es" ? item.es : item.en) : "",
	);
	let categoryLabel = $derived(
		i18n.current === "es" ? category.labelEs : category.labelEn,
	);
	let groupLabel = $derived(
		category.group === "word-type"
			? t().matrix.wordTypesGroup
			: t().matrix.topicsGroup,
	);

	function traceCharacter(entry: StudioCharacterEntry): void {
		onOpenChange(false);
		void studio.selectCharacter(entry.character, entry);
		appView.set("studio");
	}
</script>

<Dialog
	{open}
	onOpenChange={(next) => {
		onOpenChange(next);
	}}
>
	<DialogBackdrop
		class="fixed inset-0 z-40 bg-ink/50 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none"
	/>
	<DialogContent
		class="mech-card fixed top-1/2 left-1/2 z-50 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] max-w-lg max-h-[85dvh] overflow-y-auto overscroll-contain bg-card p-5 flex flex-col gap-4 shadow-[6px_6px_0_0_var(--color-ink)] transition-[opacity,transform] duration-150 ease-out data-starting-style:opacity-0 data-starting-style:scale-96 data-ending-style:opacity-0 data-ending-style:scale-96 motion-reduce:transition-none"
	>
		{#if item}
			<div class="flex items-start justify-between gap-3 border-b border-ink/15 pb-3">
				<div class="flex flex-col gap-2 min-w-0">
					<DialogTitle class="flex flex-wrap items-baseline gap-2.5 m-0 font-normal">
						<span class="font-hanzi text-4xl font-bold text-ink leading-none">
							{item.characters}
						</span>
						<span class="font-mono text-lg font-bold text-tone-2-strong">
							{item.pinyin}
						</span>
					</DialogTitle>
					<div class="flex flex-wrap items-center gap-1.5">
						<span class="data-pill px-2 py-0.5 text-[11px] font-mono font-bold bg-paper text-ink">
							{groupLabel}
						</span>
						<span class="data-pill px-2 py-0.5 text-[11px] font-mono font-bold bg-panel text-ink">
							{categoryLabel}
						</span>
						<span class="data-pill px-2 py-0.5 text-[11px] font-mono font-bold bg-card text-ink-muted">
							{category.level}
						</span>
					</div>
				</div>

				<DialogClose
					class="min-h-7 min-w-7 inline-flex items-center justify-center text-sm font-mono font-bold text-ink-muted hover:text-ink cursor-pointer shrink-0"
					aria-label={t().common.clear}
				>
					×
				</DialogClose>
			</div>

			<div class="flex flex-wrap items-center justify-between gap-3">
				<DialogDescription class="font-sans text-base font-medium text-ink m-0">
					{meaning}
				</DialogDescription>
				<button
					type="button"
					disabled={wordMatrix.playingId === item.id}
					onclick={() => void wordMatrix.playAudio(item)}
					class="mech-btn px-3 py-1.5 text-xs font-display font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
				>
					<span aria-hidden="true">▶</span>
					<span>{t().common.playAudio}</span>
				</button>
			</div>

			{#if chars.length > 0}
				<section class="flex flex-col gap-2 border-t border-ink/15 pt-3">
					<h3 class="font-display text-xs font-bold text-ink">
						{t().matrix.charactersInWord}
					</h3>
					<ul class="flex flex-col gap-2 list-none p-0 m-0">
						{#each chars as entry (entry.character)}
							<li class="border border-ink/20 bg-paper/60 p-2.5 flex flex-wrap items-center justify-between gap-2">
								<div class="flex items-center gap-2.5 min-w-0">
									<span class="font-hanzi text-2xl font-bold text-ink leading-none">
										{entry.character}
									</span>
									<div class="flex flex-col min-w-0">
										{#if entry.pinyin}
											<span class="font-mono text-xs font-bold text-ink">
												{entry.pinyin}
											</span>
										{/if}
										{#if entry.breakdown}
											<span class="font-sans text-xs text-ink-muted">
												<span class="font-hanzi">{entry.breakdown.radical}</span>
												· {i18n.current === "es"
													? entry.breakdown.radicalMeaning.es
													: entry.breakdown.radicalMeaning.en}
											</span>
										{/if}
									</div>
								</div>
								<button
									type="button"
									onclick={() => traceCharacter(entry)}
									class="mech-btn px-2.5 py-1 text-xs font-display font-bold bg-card hover:bg-panel cursor-pointer"
								>
									{t().reader.traceInStudio}
								</button>
							</li>
						{/each}
					</ul>
				</section>
			{/if}

			<section class="flex flex-col gap-2 border-t border-ink/15 pt-3">
				<h3 class="font-display text-xs font-bold text-ink">
					{t().matrix.exampleSentences}
				</h3>
				{#if examples.length === 0}
					<p class="font-sans text-xs text-ink-muted m-0">
						{t().matrix.noExamples}
					</p>
				{:else}
					<ul class="flex flex-col gap-2 list-none p-0 m-0">
						{#each examples as example (example.hanzi)}
							<li class="border border-ink/20 bg-paper/60 p-3 flex flex-col gap-0.5">
								<span class="font-hanzi text-lg font-bold text-ink">
									{example.hanzi}
								</span>
								<span class="font-mono text-xs font-bold text-tone-2-strong">
									{example.pinyin}
								</span>
								<span class="font-sans text-xs text-ink-muted">
									{i18n.current === "es" ? example.es : example.en}
								</span>
							</li>
						{/each}
					</ul>
				{/if}
			</section>

			{#if units.length > 0}
				<section class="flex flex-col gap-2 border-t border-ink/15 pt-3">
					<h3 class="font-display text-xs font-bold text-ink">
						{t().matrix.taughtInUnits}
					</h3>
					<div class="flex flex-wrap gap-1.5">
						{#each units as unit (unit.id)}
							<button
								type="button"
								disabled={!course.available(unit)}
								onclick={() => {
									onOpenChange(false);
									appView.lesson(unit.order, course.resume(unit));
								}}
								class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono font-bold bg-card enabled:hover:bg-panel cursor-pointer disabled:opacity-60 disabled:cursor-default"
							>
								{t().course.lesson} {unit.order}
							</button>
						{/each}
					</div>
				</section>
			{/if}
		{/if}
	</DialogContent>
</Dialog>
