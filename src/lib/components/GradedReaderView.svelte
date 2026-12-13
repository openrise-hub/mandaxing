<script lang="ts">
	import CharacterPopover from "#lib/components/CharacterPopover.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import { alignSentenceTokens } from "#lib/data/pinyin";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { gradedReader } from "#lib/state/graded-reader.svelte";

	let passage = $derived(gradedReader.currentPassage);
	let popover = $derived(gradedReader.selectedCharacter);

	function handleKeydown(event: KeyboardEvent): void {
		if (event.key === "Escape" && popover) {
			gradedReader.closePopover();
		}
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="relative w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	<SectionHeader
		title={`${passage.titleHanzi} ${passage.titlePinyin}`}
		subtitle={i18n.current === "es" ? passage.titleEs : passage.titleEn}
	>
		<span class="data-pill px-2.5 py-1 text-xs font-bold text-ink bg-paper font-mono tabular-nums">
			{passage.level}
		</span>
		<span class="data-pill px-2.5 py-1 text-xs font-mono text-ink-muted tabular-nums">
			{gradedReader.currentPassageIndex + 1} / {gradedReader.passages.length}
		</span>
	</SectionHeader>

	<div class="mech-card p-3 flex flex-wrap items-center justify-between gap-3 bg-panel">
		<fieldset class="flex items-center gap-2 border-0 p-0 m-0" aria-label={t().reader.speed}>
			<span class="font-display text-xs font-bold uppercase tracking-wide text-ink-muted mr-1">
				{t().reader.speed}:
			</span>
			<button
				type="button"
				class="data-pill px-2.5 py-1 text-xs font-bold cursor-pointer"
				class:bg-card={gradedReader.playbackSpeed === 0.75}
				aria-pressed={gradedReader.playbackSpeed === 0.75}
				onclick={() => gradedReader.setSpeed(0.75)}
			>
				0.75x
			</button>
			<button
				type="button"
				class="data-pill px-2.5 py-1 text-xs font-bold cursor-pointer"
				class:bg-card={gradedReader.playbackSpeed === 1.0}
				aria-pressed={gradedReader.playbackSpeed === 1.0}
				onclick={() => gradedReader.setSpeed(1.0)}
			>
				1.0x
			</button>
		</fieldset>

		<div class="flex items-center gap-2">
			<div role="status" aria-live="polite">
				{#if gradedReader.audioUnavailable}
					<span class="data-pill bg-alert px-2 py-1 text-xs font-bold text-card">
						{t().common.audioUnavailable}
					</span>
				{/if}
			</div>
			<button
				type="button"
				onclick={() => gradedReader.togglePinyin()}
				class="mech-btn px-3 py-1 font-mono text-xs font-bold cursor-pointer"
				aria-pressed={gradedReader.showPinyin}
			>
				{gradedReader.showPinyin
					? t().reader.hidePinyin
					: t().reader.showPinyin}
			</button>
		</div>
	</div>

	<article class="mech-card p-6 md:p-8 flex flex-col gap-6 bg-white relative">
		{#if popover}
			<div class="absolute top-4 right-4 md:right-8 z-30">
				<CharacterPopover lookup={popover} />
			</div>
		{/if}

		{#each passage.sentences as sentence (sentence.id)}
			{@const tokens = alignSentenceTokens(sentence.hanzi, sentence.syllables, sentence.tones)}
			<div
				class="p-4 rounded-xs border transition-colors flex flex-col gap-2"
				class:bg-paper={gradedReader.activeSentenceId === sentence.id}
				class:border-action={gradedReader.activeSentenceId === sentence.id}
				class:border-transparent={gradedReader.activeSentenceId !== sentence.id}
				aria-current={gradedReader.activeSentenceId === sentence.id ? "true" : undefined}
			>
				<div class="flex flex-wrap items-baseline gap-x-1 gap-y-3 leading-relaxed">
					{#each tokens as token, index (`${sentence.id}_${index}_${token.char}`)}
						{#if token.isPunctuation}
							<span class="font-hanzi text-2xl md:text-3xl font-bold text-ink">
								{token.char}
							</span>
						{:else}
							<button
								type="button"
								onclick={() => gradedReader.selectCharacter(token.char)}
								class="flex flex-col items-center group cursor-pointer hover:bg-panel transition-colors p-0.5 rounded-xs"
								aria-label="{t().reader.characterLookup}: {token.char}"
							>
								{#if gradedReader.showPinyin && token.pinyin}
									<span class="font-mono text-xs text-ink-muted">
										{token.pinyin}
									</span>
								{/if}
								<span class="font-hanzi text-2xl md:text-3xl font-bold text-ink group-hover:underline">
									{token.char}
								</span>
							</button>
						{/if}
					{/each}

					<button
						type="button"
						disabled={gradedReader.isPlaying}
						onclick={() => void gradedReader.playSentence(sentence)}
						class="mech-btn ml-2 px-2 py-0.5 text-xs font-mono inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
						aria-label={t().reader.playSentence}
					>
						{#if gradedReader.activeSentenceId === sentence.id}
							<span>…</span>
						{:else}
							<span aria-hidden="true">▶</span>
						{/if}
					</button>
				</div>

				{#if gradedReader.showPinyin}
					<p class="font-mono text-xs text-tone-2 pt-1">
						{sentence.pinyin}
					</p>
					<p class="font-sans text-xs text-ink-muted">
						{i18n.current === "es" ? sentence.es : sentence.en}
					</p>
				{/if}
			</div>
		{/each}
	</article>

	<div class="flex items-center justify-between pt-2">
		<button
			type="button"
			disabled={gradedReader.currentPassageIndex === 0}
			onclick={() => gradedReader.previousPassage()}
			class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
		>
			<span aria-hidden="true">←</span>
			<span>{t().reader.previousPassage}</span>
		</button>
		<button
			type="button"
			disabled={gradedReader.currentPassageIndex === gradedReader.passages.length - 1}
			onclick={() => gradedReader.nextPassage()}
			class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
		>
			<span>{t().reader.nextPassage}</span>
			<span aria-hidden="true">→</span>
		</button>
	</div>
</div>
