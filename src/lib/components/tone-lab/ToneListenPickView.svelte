<script lang="ts">
	import EarTrainingPad from "#lib/components/EarTrainingPad.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { lab } from "#lib/state/tone-lab.svelte";

	interface Props {
		onBack: () => void;
	}

	let { onBack }: Props = $props();

	let current = $derived(lab.currentStimulus);
	let blindBusy = $derived(
		lab.status === "loading" || lab.status === "playing",
	);

	function nextListenPrompt(): void {
		if (lab.mode === "minimal") {
			lab.setIndex(1);
			void lab.playMinimalPrompt();
		} else {
			void lab.playBlindPrompt();
		}
	}
</script>

<SectionHeader
	title={t().toneLab.listenAndPick}
	subtitle={t().toneLab.listenAndPickDesc}
	backLabel={t().toneLab.backToDictionary}
	{onBack}
/>

<div class="mx-auto flex w-full max-w-xl flex-col gap-6">
	{#if lab.mode === "minimal" && current?.itemA && current?.itemB}
		{@const itemA = current.itemA}
		{@const itemB = current.itemB}
		<section class="mech-card p-6 flex flex-col items-center gap-5 text-center">
			<h2 class="sr-only">Ear Training</h2>
			{#if current.label}
				<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold">
					{current.label}
				</span>
			{/if}
			<p class="font-sans text-xs text-ink-muted">
				{t().toneLab.minimalListenPrompt}
			</p>
			<button
				type="button"
				class="mech-btn px-6 py-4 font-display text-lg font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-2"
				disabled={blindBusy}
				onclick={() => void lab.playMinimalPrompt()}
			>
				<span aria-hidden="true">▶</span>
				<span>{t().toneLab.playReference}</span>
			</button>

			<div role="status" aria-live="polite" class="min-h-[28px] flex items-center justify-center">
				{#if lab.minimalResult !== null}
					<span
						class="data-pill px-3 py-1 text-sm text-card font-bold"
						class:bg-success={lab.minimalResult}
						class:bg-alert={!lab.minimalResult}
					>
						{lab.minimalResult ? t().common.valid : t().common.retry}
					</span>
				{/if}
			</div>

			<div class="grid grid-cols-2 gap-3 w-full pt-2">
				<button
					type="button"
					disabled={blindBusy || lab.minimalAnswered !== null}
					onclick={() => void lab.answerMinimal("A")}
					class="mech-btn p-4 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-60"
					class:bg-green-100={lab.minimalAnswered !== null && lab.minimalTarget === "A"}
					class:bg-red-100={lab.minimalAnswered === "A" && lab.minimalTarget !== "A"}
				>
					<span class="font-hanzi text-3xl font-bold text-ink">{itemA.hanzi}</span>
					<span class="font-mono text-sm font-bold text-ink">{itemA.pinyin}</span>
					<span class="font-sans text-xs text-ink-muted">
						{i18n.locale === "es" ? itemA.es : itemA.en}
					</span>
				</button>
				<button
					type="button"
					disabled={blindBusy || lab.minimalAnswered !== null}
					onclick={() => void lab.answerMinimal("B")}
					class="mech-btn p-4 flex flex-col items-center gap-1 cursor-pointer disabled:opacity-60"
					class:bg-green-100={lab.minimalAnswered !== null && lab.minimalTarget === "B"}
					class:bg-red-100={lab.minimalAnswered === "B" && lab.minimalTarget !== "B"}
				>
					<span class="font-hanzi text-3xl font-bold text-ink">{itemB.hanzi}</span>
					<span class="font-mono text-sm font-bold text-ink">{itemB.pinyin}</span>
					<span class="font-sans text-xs text-ink-muted">
						{i18n.locale === "es" ? itemB.es : itemB.en}
					</span>
				</button>
			</div>
		</section>
	{:else}
		<section class="mech-card p-6 flex flex-col items-center gap-5 text-center">
			<h2 class="sr-only">Ear Training</h2>
			<button
				type="button"
				class="mech-btn px-6 py-4 font-display text-lg font-bold disabled:opacity-40 cursor-pointer inline-flex items-center gap-2"
				disabled={blindBusy}
				onclick={() => void lab.playBlindPrompt()}
			>
				<span aria-hidden="true">▶</span>
				<span>{t().toneLab.playReference}</span>
			</button>

			<div role="status" aria-live="polite" class="min-h-[28px] flex items-center justify-center">
				{#if lab.blindFeedback !== "idle"}
					<span
						class="data-pill px-3 py-1 text-sm text-card font-bold"
						class:bg-success={lab.blindFeedback === "correct"}
						class:bg-alert={lab.blindFeedback === "incorrect"}
					>
						{lab.blindFeedback === "correct" ? t().common.valid : t().common.retry}
					</span>
				{/if}
			</div>

			<div class="w-full pt-2">
				<EarTrainingPad
					disabled={lab.blindTarget === null || blindBusy || lab.blindFeedback !== "idle"}
					onSelect={(tone) => void lab.answerBlindTone(tone)}
				/>
			</div>
		</section>
	{/if}

	<div class="flex items-center justify-between">
		<button
			type="button"
			class="mech-btn px-4 py-2 font-display text-sm font-bold cursor-pointer"
			onclick={onBack}
		>
			← {t().toneLab.backToDictionary}
		</button>
		<button
			type="button"
			class="mech-btn px-4 py-2 font-display text-sm font-bold cursor-pointer"
			onclick={nextListenPrompt}
		>
			{t().common.next} →
		</button>
	</div>
</div>
