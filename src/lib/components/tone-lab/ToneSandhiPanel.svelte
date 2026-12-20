<script lang="ts">
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { onDestroy } from "svelte";
	import { AudioPlayer } from "#lib/audio/reference-audio";
	import { toneBadgeStyle } from "#lib/data/pinyin";
	import toneSandhiData from "#lib/data/tone-sandhi.json";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import type { ToneSandhiItem, ToneSandhiRule } from "#lib/types/catalogs";

	const items = toneSandhiData as ToneSandhiItem[];
	const player = new AudioPlayer();

	type FilterRule = "all" | ToneSandhiRule;

	let activeRule = $state<FilterRule>("all");
	let practiceMode = $state<"study" | "quiz">("study");
	let playingId = $state<string | null>(null);
	let audioUnavailable = $state(false);
	let quizSelections = $state<Record<string, string>>({});

	onDestroy(() => {
		player.stop();
	});

	let filteredItems = $derived(
		activeRule === "all"
			? items
			: items.filter((item) => item.rule === activeRule),
	);

	let ruleExplanation = $derived.by(() => {
		if (activeRule === "third-tone") return t().toneLab.sandhiExplanations.thirdTone;
		if (activeRule === "bu") return t().toneLab.sandhiExplanations.bu;
		if (activeRule === "yi") return t().toneLab.sandhiExplanations.yi;
		return t().toneLab.sandhiExplanations.all;
	});

	function handleRuleChange(values: string[]): void {
		const next = values[0];
		if (
			next === "all" ||
			next === "third-tone" ||
			next === "bu" ||
			next === "yi"
		) {
			activeRule = next;
		}
	}

	function handleModeChange(values: string[]): void {
		const next = values[0];
		if (next === "study" || next === "quiz") {
			practiceMode = next;
		}
	}

	function formatPattern(tones: number[]): string {
		return tones.map((tone) => `T${tone}`).join(" + ");
	}

	function quizOptionsFor(item: ToneSandhiItem): string[] {
		const spoken = formatPattern(item.spokenTones);
		const underlying = formatPattern(item.underlyingTones);
		const thirdToneAlt =
			item.spokenTones[0] === 2
				? formatPattern([4, item.spokenTones[1] ?? 3])
				: formatPattern([2, item.spokenTones[1] ?? 4]);
		const set = new Set<string>([spoken, underlying, thirdToneAlt]);
		return [...set].sort();
	}

	async function playSandhiItem(item: ToneSandhiItem): Promise<void> {
		playingId = item.id;
		audioUnavailable = false;
		try {
			await player.play(
				item.syllables.map((syllable, index) => ({
					syllable,
					tone: item.spokenTones[index] ?? 1,
				})),
			);
		} catch {
			audioUnavailable = true;
		} finally {
			playingId = null;
		}
	}
</script>

<section class="mech-card p-5 bg-card flex flex-col gap-5">
	<div class="flex flex-wrap items-start justify-between gap-3">
		<div class="flex flex-col gap-1">
			<h2 class="font-display text-lg font-bold text-ink">
				{t().toneLab.sandhiTitle}
			</h2>
			<p class="font-sans text-xs text-ink-muted">
				{t().toneLab.sandhiSubtitle}
			</p>
		</div>

		<ToggleGroup
			deselectable={false}
			value={[practiceMode]}
			onValueChange={handleModeChange}
			aria-label={t().toneLab.sandhiTitle}
			class="flex items-center gap-1.5"
		>
			<Toggle
				value="study"
				class="data-pill px-3 py-1.5 text-xs font-bold cursor-pointer data-pressed:bg-ink data-pressed:text-card"
			>
				{t().toneLab.sandhiStudyMode}
			</Toggle>
			<Toggle
				value="quiz"
				class="data-pill px-3 py-1.5 text-xs font-bold cursor-pointer data-pressed:bg-ink data-pressed:text-card"
			>
				{t().toneLab.sandhiQuizMode}
			</Toggle>
		</ToggleGroup>
	</div>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<ToggleGroup
			deselectable={false}
			value={[activeRule]}
			onValueChange={handleRuleChange}
			aria-label={t().toneLab.sandhiRules.all}
			class="flex flex-wrap items-center gap-2"
		>
			<Toggle
				value="all"
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0_0_var(--color-ink)]"
			>
				{t().toneLab.sandhiRules.all}
			</Toggle>
			<Toggle
				value="third-tone"
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0_0_var(--color-ink)]"
			>
				{t().toneLab.sandhiRules.thirdTone}
			</Toggle>
			<Toggle
				value="bu"
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0_0_var(--color-ink)]"
			>
				{t().toneLab.sandhiRules.bu}
			</Toggle>
			<Toggle
				value="yi"
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0_0_var(--color-ink)]"
			>
				{t().toneLab.sandhiRules.yi}
			</Toggle>
		</ToggleGroup>

		{#if audioUnavailable}
			<span role="status" aria-live="polite" class="data-pill bg-alert px-2 py-0.5 text-xs font-bold text-card">
				{t().common.audioUnavailable}
			</span>
		{/if}
	</div>

	<p class="bg-paper border border-ink/20 px-3.5 py-2.5 font-sans text-xs text-ink">
		{ruleExplanation}
	</p>

	<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
		{#each filteredItems as item (item.id)}
			{@const spokenPattern = formatPattern(item.spokenTones)}
			{@const chosen = quizSelections[item.id]}
			{@const isCorrect = chosen === spokenPattern}
			<article class="mech-card p-4 bg-paper/70 flex flex-col justify-between gap-3">
				<div class="flex items-start justify-between gap-2">
					<div class="flex flex-col">
						<span class="font-hanzi text-3xl font-bold text-ink leading-none">
							{item.hanzi}
						</span>
						<span class="font-sans text-xs text-ink-muted mt-1">
							{i18n.locale === "es" ? item.es : item.en}
						</span>
					</div>
					<button
						type="button"
						disabled={playingId === item.id}
						onclick={() => void playSandhiItem(item)}
						aria-label="{t().toneLab.sandhiListenSpoken}: {item.hanzi}"
						class="mech-btn min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer disabled:opacity-40 inline-flex items-center gap-1"
					>
						<span aria-hidden="true">{playingId === item.id ? "…" : "▶"}</span>
						<span>{t().toneLab.sandhiListenSpoken}</span>
					</button>
				</div>

				<div class="flex flex-col gap-1.5 border-t border-ink/15 pt-2.5 text-xs font-mono">
					<div class="flex items-center justify-between gap-2">
						<span class="text-ink-muted">{t().toneLab.sandhiUnderlyingLabel}:</span>
						<div class="flex items-center gap-1.5">
							<span class="font-bold text-ink">{item.underlyingPinyin}</span>
							<div class="flex items-center gap-1">
								{#each item.underlyingTones as tone, idx (`${item.id}-u-${idx}`)}
									<span class="px-1.5 py-0.5 text-[10px] font-bold border border-ink" style={toneBadgeStyle(tone)}>
										T{tone}
									</span>
								{/each}
							</div>
						</div>
					</div>

					{#if practiceMode === "study" || chosen !== undefined}
						<div class="flex items-center justify-between gap-2">
							<span class="text-ink-muted">{t().toneLab.sandhiSpokenLabel}:</span>
							<div class="flex items-center gap-1.5">
								<span class="font-bold text-action">{item.spokenPinyin}</span>
								<div class="flex items-center gap-1">
									{#each item.spokenTones as tone, idx (`${item.id}-s-${idx}`)}
										<span class="px-1.5 py-0.5 text-[10px] font-bold border border-ink" style={toneBadgeStyle(tone)}>
											T{tone}
										</span>
									{/each}
								</div>
							</div>
						</div>
					{/if}
				</div>

				{#if practiceMode === "quiz"}
					<div class="flex flex-col gap-2 border-t border-ink/15 pt-2.5">
						<span class="font-sans text-[11px] font-bold text-ink">
							{t().toneLab.sandhiQuizPrompt}
						</span>
						<div class="flex flex-wrap gap-1.5">
							{#each quizOptionsFor(item) as option (option)}
								{@const picked = chosen === option}
								<button
									type="button"
									onclick={() => {
										quizSelections = { ...quizSelections, [item.id]: option };
									}}
									aria-pressed={picked}
									class="mech-btn px-2 py-1 text-xs font-mono font-bold cursor-pointer {picked
										? option === spokenPattern
											? 'bg-success text-card'
											: 'bg-alert text-card'
										: 'bg-card text-ink hover:bg-panel'}"
								>
									{option}
								</button>
							{/each}
						</div>
						<div role="status" aria-live="polite" class="min-h-[16px]">
							{#if chosen !== undefined}
								<span class="font-mono text-[11px] font-bold {isCorrect ? 'text-success' : 'text-alert'}">
									{isCorrect
										? `${t().toneLab.sandhiCorrect}: ${spokenPattern}`
										: `${t().toneLab.sandhiIncorrect}: ${spokenPattern}`}
								</span>
							{/if}
						</div>
					</div>
				{/if}
			</article>
		{/each}
	</div>
</section>
