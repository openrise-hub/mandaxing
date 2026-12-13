<script lang="ts">
	import {
		createPopoverController,
		Popover,
		PopoverTrigger,
	} from "@ui-sdk/svelte/popover";
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import CharacterPopover from "#lib/components/CharacterPopover.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import { alignSentenceTokens } from "#lib/data/pinyin";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { gradedReader } from "#lib/state/graded-reader.svelte";

	const popoverController = createPopoverController<string>();

	let passage = $derived(gradedReader.currentPassage);
	let popover = $derived(gradedReader.selectedCharacter);

	function handleSpeedChange(values: string[]): void {
		const next = values[0];
		if (next === "0.75") {
			gradedReader.setSpeed(0.75);
		} else if (next === "1") {
			gradedReader.setSpeed(1.0);
		}
	}

	function handlePreviousPassage(): void {
		popoverController.close();
		gradedReader.previousPassage();
	}

	function handleNextPassage(): void {
		popoverController.close();
		gradedReader.nextPassage();
	}
</script>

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
		<div class="flex items-center gap-2">
			<span class="font-display text-xs font-bold uppercase tracking-wide text-ink-muted mr-1">
				{t().reader.speed}:
			</span>
			<ToggleGroup
				deselectable={false}
				value={[String(gradedReader.playbackSpeed)]}
				onValueChange={handleSpeedChange}
				aria-label={t().reader.speed}
				class="inline-flex items-center gap-2"
			>
				<Toggle
					value="0.75"
					class="data-pill px-2.5 py-1 text-xs font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
				>
					0.75x
				</Toggle>
				<Toggle
					value="1"
					class="data-pill px-2.5 py-1 text-xs font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
				>
					1.0x
				</Toggle>
			</ToggleGroup>
		</div>

		<div class="flex items-center gap-2">
			<div role="status" aria-live="polite">
				{#if gradedReader.audioUnavailable}
					<span class="data-pill bg-alert px-2 py-1 text-xs font-bold text-card">
						{t().common.audioUnavailable}
					</span>
				{/if}
			</div>
			<Toggle
				pressed={gradedReader.showPinyin}
				onPressedChange={(next) => {
					if (next !== gradedReader.showPinyin) {
						gradedReader.togglePinyin();
					}
				}}
				class="mech-btn px-3 py-1 font-mono text-xs font-bold cursor-pointer data-pressed:bg-panel"
			>
				{gradedReader.showPinyin
					? t().reader.hidePinyin
					: t().reader.showPinyin}
			</Toggle>
		</div>
	</div>

	<Popover
		controller={popoverController}
		modal="trap-focus"
		onOpenChange={(next) => {
			if (!next) {
				gradedReader.closePopover();
			}
		}}
		onPayloadChange={(payload) => {
			if (typeof payload === "string") {
				gradedReader.selectCharacter(payload);
			}
		}}
	>
		<article class="mech-card p-6 md:p-8 flex flex-col gap-6 bg-card relative">
			<CharacterPopover
				lookup={popover}
				onClose={() => popoverController.close()}
			/>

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
								<PopoverTrigger
									payload={token.char}
									class="flex flex-col items-center group cursor-pointer hover:bg-panel data-open:bg-panel transition-colors p-0.5 rounded-xs"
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
								</PopoverTrigger>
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
						<p class="font-mono text-xs text-tone-2-strong pt-1">
							{sentence.pinyin}
						</p>
						<p class="font-sans text-xs text-ink-muted">
							{i18n.current === "es" ? sentence.es : sentence.en}
						</p>
					{/if}
				</div>
			{/each}
		</article>
	</Popover>

	<div class="flex items-center justify-between pt-2">
		<button
			type="button"
			disabled={gradedReader.currentPassageIndex === 0}
			onclick={handlePreviousPassage}
			class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
		>
			<span aria-hidden="true">←</span>
			<span>{t().reader.previousPassage}</span>
		</button>
		<button
			type="button"
			disabled={gradedReader.currentPassageIndex === gradedReader.passages.length - 1}
			onclick={handleNextPassage}
			class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
		>
			<span>{t().reader.nextPassage}</span>
			<span aria-hidden="true">→</span>
		</button>
	</div>
</div>
