<script lang="ts">
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
	import WordChip from "#lib/components/WordChip.svelte";
	import { COURSE_UNITS } from "#lib/data/course-units";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { syntaxAssembly } from "#lib/state/syntax-assembly.svelte";

	const roleLegend = [
		{ key: "subject" as const, color: "var(--color-action)" },
		{ key: "time" as const, color: "var(--color-tone-1)" },
		{ key: "location" as const, color: "var(--color-tone-2)" },
		{ key: "negation" as const, color: "var(--color-alert)" },
		{ key: "verb" as const, color: "var(--color-tone-3)" },
		{ key: "object" as const, color: "var(--color-ink)" },
	];

	let current = $derived(syntaxAssembly.currentSentence);
	let placed = $derived(syntaxAssembly.placedWords);
	let available = $derived(syntaxAssembly.availablePool);
	let validation = $derived(syntaxAssembly.validation);

	let grammarNote = $derived(
		i18n.current === "es" ? current.grammarNoteEs : current.grammarNoteEn,
	);

	let totalSlots = $derived(
		Math.max(current.targetOrder.length, placed.length),
	);
	let slots = $derived(Array.from({ length: totalSlots }, (_, i) => i));
</script>

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	<SectionHeader
		title={t().sentenceBuilder.title}
		subtitle={t().sentenceBuilder.subtitle}
	>
		<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold tabular-nums">
			{syntaxAssembly.currentIndex + 1} / {syntaxAssembly.sentences.length}
		</span>
	</SectionHeader>

	<StudyGuideBanner module="sentences" stepKind="sentences" />

	<fieldset class="flex flex-wrap items-center gap-1.5 border-0 p-0 m-0" aria-label={t().sentenceBuilder.allUnits}>
		<button
			type="button"
			onclick={() => syntaxAssembly.setUnitFilter(null)}
			aria-pressed={syntaxAssembly.unitFilter === null}
			class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors {syntaxAssembly.unitFilter === null
				? 'bg-card text-ink shadow-[2px_2px_0_0_var(--color-ink)]'
				: 'bg-panel text-ink-muted hover:text-ink'}"
		>
			{t().sentenceBuilder.allUnits} ({syntaxAssembly.allSentences.length})
		</button>
		{#each COURSE_UNITS as unit (unit.id)}
			<button
				type="button"
				onclick={() => syntaxAssembly.setUnitFilter(unit.id)}
				aria-pressed={syntaxAssembly.unitFilter === unit.id}
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors {syntaxAssembly.unitFilter === unit.id
					? 'bg-card text-ink shadow-[2px_2px_0_0_var(--color-ink)]'
					: 'bg-panel text-ink-muted hover:text-ink'}"
			>
				U{unit.order}
			</button>
		{/each}
	</fieldset>

	<section class="mech-card p-6 flex flex-col gap-3">
		<div class="flex flex-wrap items-center justify-between gap-2">
			<span class="data-pill px-2.5 py-1 text-xs font-bold text-ink bg-paper font-mono tabular-nums">
				{t().sentenceBuilder.target} {syntaxAssembly.currentIndex + 1} / {syntaxAssembly.sentences.length}
			</span>
			<div class="flex items-center gap-2">
				<span class="font-mono text-xs text-ink-muted">
					{t().sentenceBuilder.formula}
				</span>
				{#if current.syllables?.length}
					<button
						type="button"
						disabled={syntaxAssembly.playing}
						onclick={() => void syntaxAssembly.playCurrentSentence()}
						class="mech-btn px-2.5 py-1 text-xs font-mono font-bold inline-flex items-center gap-1 cursor-pointer disabled:opacity-40"
						aria-label={t().sentenceBuilder.listenSentence}
					>
						<span aria-hidden="true">{syntaxAssembly.playing ? "…" : "▶"}</span>
						<span>{t().toneLab.playReference}</span>
					</button>
				{/if}
			</div>
		</div>

		<div class="py-1">
			<h2 class="font-display text-2xl font-bold text-ink text-pretty">
				{i18n.current === "es" ? current.promptEs : current.promptEn}
			</h2>
		</div>

		{#if grammarNote}
			<p class="bg-paper/80 border-l-4 border-l-tone-2-strong px-3 py-2 font-sans text-xs text-ink">
				<strong class="font-display uppercase tracking-wide mr-1.5">{t().sentenceBuilder.grammarTip}:</strong>
				{grammarNote}
			</p>
		{/if}

		{#if syntaxAssembly.audioUnavailable}
			<div role="status" aria-live="polite">
				<span class="data-pill bg-alert px-2 py-0.5 text-xs font-bold text-card">
					{t().common.audioUnavailable}
				</span>
			</div>
		{/if}

		<div class="flex flex-wrap items-center gap-2 pt-1 border-t border-ink/10">
			{#each roleLegend as role (role.key)}
				<span class="inline-flex items-center gap-1.5 font-mono text-[11px] text-ink-muted">
					<span
						aria-hidden="true"
						class="w-2.5 h-2.5 border border-ink/40 inline-block"
						style="background-color: {role.color};"
					></span>
					<span>{t().sentenceBuilder.roles[role.key]}</span>
				</span>
			{/each}
		</div>
	</section>

	<section class="mech-card p-6 flex flex-col gap-4 bg-paper/50 min-h-[160px]">
		<div class="flex items-center justify-between border-b border-ink/15 pb-2">
			<div class="flex items-center gap-2">
				<span class="font-display text-xs font-bold uppercase tracking-wide text-ink-muted">
					{t().sentenceBuilder.trackTitle}
				</span>
				<span class="data-pill px-2 py-0.5 text-[11px] font-mono tabular-nums text-ink-muted">
					{placed.length} / {current.targetOrder.length} {t().sentenceBuilder.wordsPlaced}
				</span>
			</div>
			{#if placed.length > 0}
				<button
					type="button"
					onclick={() => syntaxAssembly.clear()}
					class="font-mono text-xs text-ink-muted hover:text-alert transition-colors cursor-pointer px-2 py-0.5"
					aria-label={t().sentenceBuilder.clear}
				>
					{t().sentenceBuilder.clear}
				</button>
			{/if}
		</div>

		<div class="flex flex-wrap items-center gap-3 py-2 min-h-[70px]">
			{#each slots as index (index)}
				{#if index < placed.length && placed[index]}
					{@const word = placed[index]}
					<div class="relative group">
						<WordChip
							{word}
							inSlot={true}
							onRemove={() => syntaxAssembly.removeWord(word.id)}
						/>
					</div>
				{:else if index === placed.length}
					<div
						class="min-h-[52px] min-w-[96px] px-3 py-2 border-2 border-dashed border-action bg-action/5 rounded-[2px] flex items-center justify-center gap-1.5 text-action"
						title={t().sentenceBuilder.tapToPlace}
					>
						<span class="font-mono text-xs font-bold tabular-nums">#{index + 1}</span>
						<span class="font-display text-xs font-bold uppercase tracking-wide">{t().sentenceBuilder.slotNext}</span>
					</div>
				{:else}
					<div
						class="min-h-[52px] min-w-[80px] px-3 py-2 border-2 border-dashed border-ink/20 bg-paper/30 rounded-[2px] flex items-center justify-center text-ink-muted/50"
					>
						<span class="font-mono text-xs tabular-nums font-bold">#{index + 1}</span>
					</div>
				{/if}
			{/each}
		</div>

		<div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-ink/15">
			<div class="flex items-center gap-3">
				<button
					type="button"
					disabled={placed.length === 0}
					onclick={() => void syntaxAssembly.validate()}
					class="mech-btn px-5 py-2 font-display text-sm font-bold bg-action text-white hover:bg-blue-700 disabled:opacity-40 cursor-pointer transition-colors"
				>
					{t().sentenceBuilder.checkOrder}
				</button>

				{#if validation?.valid && validation.completed && syntaxAssembly.currentIndex < syntaxAssembly.sentences.length - 1}
					<button
						type="button"
						onclick={() => syntaxAssembly.next()}
						class="mech-btn px-4 py-2 font-display text-sm font-bold bg-success text-white hover:bg-green-700 cursor-pointer transition-colors inline-flex items-center gap-1.5"
					>
						<span>{t().common.next}</span>
						<span aria-hidden="true">→</span>
					</button>
				{/if}
			</div>

			<div role="status" aria-live="polite">
				{#if validation}
					<div
						class="data-pill px-3 py-1.5 text-xs font-bold"
						class:bg-green-100={validation.valid}
						class:text-success={validation.valid}
						class:border-success={validation.valid}
						class:bg-red-100={!validation.valid}
						class:text-alert={!validation.valid}
						class:border-alert={!validation.valid}
					>
						{t().sentenceBuilder.validation[validation.messageKey]}
					</div>
				{/if}
			</div>
		</div>
	</section>

	<section class="mech-card p-6 flex flex-col gap-3">
		<div class="flex items-center justify-between">
			<span class="font-display text-xs font-bold uppercase tracking-wide text-ink-muted">
				{t().sentenceBuilder.availableTitle}
			</span>
			<span class="font-mono text-xs text-ink-muted">
				{t().sentenceBuilder.instruction}
			</span>
		</div>

		<div class="flex flex-wrap gap-3 pt-1">
			{#each available as word (word.id)}
				<WordChip
					{word}
					onclick={() => syntaxAssembly.placeWord(word.id)}
				/>
			{/each}
			{#if available.length === 0 && placed.length > 0}
				<span class="font-mono text-xs text-ink-muted">
					{t().sentenceBuilder.allPlaced}
				</span>
			{/if}
		</div>
	</section>

	<div class="flex items-center justify-between pt-2">
		<button
			type="button"
			disabled={syntaxAssembly.currentIndex === 0}
			onclick={() => syntaxAssembly.previous()}
			class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
		>
			<span aria-hidden="true">←</span>
			<span>{t().common.previous}</span>
		</button>
		<button
			type="button"
			disabled={syntaxAssembly.currentIndex === syntaxAssembly.sentences.length - 1}
			onclick={() => syntaxAssembly.next()}
			class="mech-btn px-4 py-2 font-display text-sm font-bold disabled:opacity-30 cursor-pointer inline-flex items-center gap-1.5"
		>
			<span>{t().common.next}</span>
			<span aria-hidden="true">→</span>
		</button>
	</div>
</div>
