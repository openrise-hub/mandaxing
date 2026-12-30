<script lang="ts">
	import ToneContourIcon from "#lib/components/tone-lab/ToneContourIcon.svelte";
	import isolatedTones from "#lib/data/isolated-tones.json";
	import { normalizePinyinSearch, toneBadgeStyle } from "#lib/data/pinyin";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { lab, type Stimulus } from "#lib/state/tone-lab.svelte";
	import type { IsolatedToneItem } from "#lib/types/catalogs";

	interface Props {
		selectedToneFilter: number | null;
	}

	let { selectedToneFilter }: Props = $props();

	const baseSyllables = isolatedTones as IsolatedToneItem[];
	const singlePageSize = 25;

	interface InitialGroup {
		key: string;
		label: string;
		test: (syllable: string) => boolean;
	}

	const initialGroups: InitialGroup[] = [
		{ key: "all", label: "allInitials", test: () => true },
		{ key: "bpmf", label: "b, p, m, f", test: (s) => /^(b|p|m|f)/.test(s) },
		{ key: "dtnl", label: "d, t, n, l", test: (s) => /^(d|t|n|l)/.test(s) },
		{ key: "gkh", label: "g, k, h", test: (s) => /^(g|k|h)/.test(s) },
		{ key: "jqx", label: "j, q, x", test: (s) => /^(j|q|x)/.test(s) },
		{ key: "zhchshr", label: "zh, ch, sh, r", test: (s) => /^(zh|ch|sh|r)/.test(s) },
		{ key: "zcs", label: "z, c, s", test: (s) => /^(z(?!h)|c(?!h)|s(?!h))/.test(s) },
		{ key: "vowels", label: "a, o, e… / w, y", test: (s) => /^(a|o|e|w|y)/.test(s) },
	];

	const toneKeys = {
		0: "neutral",
		1: "tone1",
		2: "tone2",
		3: "tone3",
		4: "tone4",
	} as const;

	let selectedInitialGroup = $state("all");
	let selectedPairStartFilter = $state<number | null>(null);
	let selectedMinimalCategoryFilter = $state("all");
	let searchQuery = $state("");
	let currentPage = $state(1);

	function getMinimalCategory(contrast: string): string {
		if (/^(b vs p|d vs t|g vs k|zh vs ch|z vs c|j vs q)/.test(contrast)) {
			return "aspiration";
		}
		if (/^(z vs zh|c vs ch|s vs sh|zh vs z|ch vs c|sh vs s)/.test(contrast)) {
			return "sibilants";
		}
		if (/^(x vs sh|f vs h|n vs l|l vs r|q vs x|j vs zh)/.test(contrast)) {
			return "palatals";
		}
		if (/^(an vs ang|en vs eng|in vs ing|ian vs iang|uan vs uang)/.test(contrast)) {
			return "finals";
		}
		if (/^T\d vs T\d/.test(contrast)) {
			return "tones";
		}
		return "other";
	}

	function translationFor(stimulus: Stimulus): string {
		if (stimulus.en === "" && stimulus.tones.length === 1) {
			const key = toneKeys[(stimulus.tones[0] ?? 0) as keyof typeof toneKeys];
			const tone = t().toneLab.tones[key];
			return `${tone.name}: ${tone.description}`;
		}
		return i18n.locale === "es" ? stimulus.es : stimulus.en;
	}

	let filteredSingleSyllables = $derived.by(() => {
		let list = baseSyllables;
		const activeGroup = initialGroups.find((g) => g.key === selectedInitialGroup);
		if (activeGroup && activeGroup.key !== "all") {
			list = list.filter((item) => activeGroup.test(item.syllable));
		}
		if (selectedToneFilter !== null) {
			list = list.filter((item) => item.tones.some((v) => v.tone === selectedToneFilter));
		}
		if (searchQuery.trim() !== "") {
			const q = searchQuery.trim().toLowerCase();
			const normalizedQ = normalizePinyinSearch(searchQuery);
			list = list.filter(
				(item) =>
					item.syllable.toLowerCase().includes(q) ||
					normalizePinyinSearch(item.syllable).includes(normalizedQ) ||
					item.tones.some(
						(variant) =>
							variant.pinyin.toLowerCase().includes(q) ||
							normalizePinyinSearch(variant.pinyin).includes(normalizedQ),
					),
			);
		}
		return list;
	});

	let totalSinglePages = $derived(
		Math.max(1, Math.ceil(filteredSingleSyllables.length / singlePageSize)),
	);
	let paginatedSingleSyllables = $derived.by(() => {
		const start = (currentPage - 1) * singlePageSize;
		return filteredSingleSyllables.slice(start, start + singlePageSize);
	});

	let filteredPairsList = $derived.by(() => {
		let list = lab.list;
		if (lab.mode === "pairs" && selectedPairStartFilter !== null) {
			list = list.filter((item) => {
				const startTone = item.label === "3+3" ? 3 : (item.tones[0] ?? 0);
				return startTone === selectedPairStartFilter;
			});
		}
		if (lab.mode === "minimal" && selectedMinimalCategoryFilter !== "all") {
			list = list.filter(
				(item) =>
					item.label &&
					getMinimalCategory(item.label) === selectedMinimalCategoryFilter,
			);
		}
		if (searchQuery.trim() !== "") {
			const q = searchQuery.trim().toLowerCase();
			const normalizedQ = normalizePinyinSearch(searchQuery);
			list = list.filter(
				(item) =>
					item.pinyin.toLowerCase().includes(q) ||
					normalizePinyinSearch(item.pinyin).includes(normalizedQ) ||
					item.syllables.some((s) => s.syllable.toLowerCase().includes(q)) ||
					item.hanzi?.includes(q) ||
					item.label?.toLowerCase().includes(q) ||
					(item.itemA &&
						(item.itemA.pinyin.toLowerCase().includes(q) ||
							normalizePinyinSearch(item.itemA.pinyin).includes(normalizedQ) ||
							item.itemA.hanzi.includes(q) ||
							item.itemA.en.toLowerCase().includes(q) ||
							item.itemA.es.toLowerCase().includes(q))) ||
					(item.itemB &&
						(item.itemB.pinyin.toLowerCase().includes(q) ||
							normalizePinyinSearch(item.itemB.pinyin).includes(normalizedQ) ||
							item.itemB.hanzi.includes(q) ||
							item.itemB.en.toLowerCase().includes(q) ||
							item.itemB.es.toLowerCase().includes(q))),
			);
		}
		return list;
	});

	$effect(() => {
		void lab.mode;
		selectedInitialGroup = "all";
		selectedPairStartFilter = null;
		selectedMinimalCategoryFilter = "all";
		searchQuery = "";
		currentPage = 1;
	});

	$effect(() => {
		void selectedToneFilter;
		void selectedInitialGroup;
		void selectedPairStartFilter;
		void selectedMinimalCategoryFilter;
		void searchQuery;
		currentPage = 1;
	});
</script>

<div class="mech-card overflow-hidden">
	<div class="p-4 border-b border-ink/15 bg-panel flex flex-col gap-3">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex flex-wrap items-center gap-3">
				<h2 class="font-display text-sm font-bold tracking-wider text-ink">
					{t().toneLab.dictionaryTab}
				</h2>
				<div class="relative flex items-center">
					<label for="tone-dict-search" class="sr-only">{t().common.search}</label>
					<input
						id="tone-dict-search"
						name="syllable-search"
						type="search"
						autocomplete="off"
						spellcheck={false}
						bind:value={searchQuery}
						placeholder="{t().common.search}…"
						class="font-mono text-base sm:text-sm min-h-7 px-2.5 py-1 pr-8 border border-ink/30 bg-card rounded-xs text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:outline-action focus-visible:outline-offset-1 w-36 sm:w-48"
					/>
					{#if searchQuery}
						<button
							type="button"
							onclick={() => { searchQuery = ""; }}
							class="absolute right-0.5 min-h-7 min-w-7 inline-flex items-center justify-center text-xs font-bold text-ink-muted hover:text-ink cursor-pointer"
							aria-label={t().common.clear}
						>
							✕
						</button>
					{/if}
				</div>
			</div>
			<span class="font-mono text-xs text-ink-muted tabular-nums">
				{#if lab.mode === "single"}
					{filteredSingleSyllables.length} {t().toneLab.baseSyllablesCount} ({filteredSingleSyllables.reduce((acc, it) => acc + it.tones.length, 0)} {t().toneLab.syllablesCount})
				{:else}
					{filteredPairsList.length} {t().toneLab.syllablesCount}
				{/if}
			</span>
		</div>

		{#if lab.mode === "single"}
			<div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-ink/10">
				<span class="font-display text-[11px] font-bold text-ink-muted mr-1">
					{t().toneLab.initialsLabel}:
				</span>
				{#each initialGroups as group (group.key)}
					<button
						type="button"
						class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono cursor-pointer transition-colors"
						class:bg-card={selectedInitialGroup === group.key}
						class:text-ink={selectedInitialGroup === group.key}
						class:font-bold={selectedInitialGroup === group.key}
						class:shadow-[1px_1px_0px_#1E1B18]={selectedInitialGroup === group.key}
						aria-pressed={selectedInitialGroup === group.key}
						onclick={() => { selectedInitialGroup = group.key; }}
					>
						{group.key === "all" ? t().toneLab.allInitials : group.label}
					</button>
				{/each}
			</div>
		{:else if lab.mode === "pairs"}
			<div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-ink/10">
				<span class="font-display text-[11px] font-bold text-ink-muted mr-1">
					{t().toneLab.pairStartsLabel}:
				</span>
				<button
					type="button"
					class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono cursor-pointer transition-colors"
					class:bg-card={selectedPairStartFilter === null}
					class:text-ink={selectedPairStartFilter === null}
					class:font-bold={selectedPairStartFilter === null}
					class:shadow-[1px_1px_0px_#1E1B18]={selectedPairStartFilter === null}
					aria-pressed={selectedPairStartFilter === null}
					onclick={() => { selectedPairStartFilter = null; }}
				>
					{t().toneLab.allTonePairs}
				</button>
				{#each [1, 2, 3, 4] as toneNum}
					<button
						type="button"
						class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono cursor-pointer transition-colors"
						class:bg-card={selectedPairStartFilter === toneNum}
						class:text-ink={selectedPairStartFilter === toneNum}
						class:font-bold={selectedPairStartFilter === toneNum}
						class:shadow-[1px_1px_0px_#1E1B18]={selectedPairStartFilter === toneNum}
						aria-pressed={selectedPairStartFilter === toneNum}
						onclick={() => {
							selectedPairStartFilter = selectedPairStartFilter === toneNum ? null : toneNum;
						}}
					>
						T{toneNum} + …
					</button>
				{/each}
			</div>
		{:else}
			<div class="flex flex-wrap items-center gap-1.5 pt-2 border-t border-ink/10">
				<span class="font-display text-[11px] font-bold text-ink-muted mr-1">
					{t().toneLab.minimalFilterLabel}:
				</span>
				{#each [
					{ key: "all", label: t().toneLab.minimalCategories.all },
					{ key: "aspiration", label: t().toneLab.minimalCategories.aspiration },
					{ key: "sibilants", label: t().toneLab.minimalCategories.sibilants },
					{ key: "palatals", label: t().toneLab.minimalCategories.palatals },
					{ key: "finals", label: t().toneLab.minimalCategories.finals },
					{ key: "tones", label: t().toneLab.minimalCategories.tones },
				] as cat (cat.key)}
					<button
						type="button"
						class="data-pill min-h-7 px-2.5 py-1 text-xs font-mono cursor-pointer transition-colors"
						class:bg-card={selectedMinimalCategoryFilter === cat.key}
						class:text-ink={selectedMinimalCategoryFilter === cat.key}
						class:font-bold={selectedMinimalCategoryFilter === cat.key}
						class:shadow-[1px_1px_0px_#1E1B18]={selectedMinimalCategoryFilter === cat.key}
						aria-pressed={selectedMinimalCategoryFilter === cat.key}
						onclick={() => { selectedMinimalCategoryFilter = cat.key; }}
					>
						{cat.label}
					</button>
				{/each}
			</div>
		{/if}
	</div>

	<div class="overflow-x-auto">
		<table class="w-full text-left border-collapse min-w-[580px]" aria-label={t().toneLab.dictionaryTab}>
			<thead>
				<tr class="border-b border-ink bg-panel/60 font-display text-xs tracking-wider text-ink">
					{#if lab.mode === "minimal"}
						<th scope="col" class="py-3 px-4 w-32">{t().toneLab.contrastColumn}</th>
						<th scope="col" class="py-3 px-4">{t().toneLab.allMinimalPairs} (A)</th>
						<th scope="col" class="py-3 px-2 text-center w-8"></th>
						<th scope="col" class="py-3 px-4">{t().toneLab.allMinimalPairs} (B)</th>
						<th scope="col" class="py-3 px-4 text-right w-20">{t().matrix.audio}</th>
					{:else if lab.mode === "pairs"}
						<th scope="col" class="py-3 px-4">{t().toneLab.toneColumn}</th>
						<th scope="col" class="py-3 px-4">{t().matrix.character}</th>
						<th scope="col" class="py-3 px-4">{t().matrix.pinyin}</th>
						<th scope="col" class="py-3 px-4">{t().matrix.meaning}</th>
						<th scope="col" class="py-3 px-4 text-right">{t().matrix.audio}</th>
					{:else}
						<th scope="col" class="py-3 px-4 w-24">{t().toneLab.syllableColumn}</th>
						{#each [
							{ tone: 1, key: "tone1" as const, icon: "w-5 h-3 text-tone-1-text inline-block" },
							{ tone: 2, key: "tone2" as const, icon: "w-5 h-3 text-tone-2-strong inline-block" },
							{ tone: 3, key: "tone3" as const, icon: "w-5 h-3 text-tone-3 inline-block" },
							{ tone: 4, key: "tone4" as const, icon: "w-5 h-3 text-tone-4 inline-block" },
							{ tone: 0, key: "neutral" as const, icon: "w-5 h-3 text-ink-muted inline-block" },
						] as col (col.tone)}
							<th scope="col" class="py-3 px-2 text-center">
								<div class="inline-flex items-center gap-1.5 font-bold" class:text-ink-muted={col.tone === 0}>
									<span>{t().toneLab.tones[col.key].name}</span>
									<ToneContourIcon tone={col.tone} class={col.icon} />
								</div>
							</th>
						{/each}
					{/if}
				</tr>
			</thead>
			<tbody class="divide-y divide-ink/15">
				{#if lab.mode === "single"}
					{#each paginatedSingleSyllables as item (item.id)}
						<tr class="hover:bg-panel/40 transition-colors">
							<td class="py-2.5 px-4">
								<span class="font-mono text-base font-bold text-ink tracking-wide">
									{item.syllable}
								</span>
							</td>
							{#each [1, 2, 3, 4, 0] as toneNum}
								{@const variant = item.tones.find((v) => v.tone === toneNum)}
								<td class="py-2 px-2 text-center">
									{#if variant}
										<div class="flex justify-center">
											<button
												type="button"
												onclick={() => {
													lab.selectStimulusById(`syl_${item.syllable}-${toneNum}`);
													void lab.play();
												}}
												class="mech-btn min-w-[42px] h-[34px] px-1.5 inline-flex items-center justify-center gap-1 cursor-pointer transition-colors rounded-xs text-xs font-mono font-bold shadow-[2px_2px_0px_#1E1B18]"
												aria-label="{t().common.playAudio}: {variant.pinyin}"
											>
												<span class="text-ink">{variant.pinyin}</span>
												<span class="text-[9px] opacity-70" aria-hidden="true">▶</span>
											</button>
										</div>
									{:else}
										<span class="font-mono text-xs text-ink/20 select-none" aria-hidden="true">-</span>
									{/if}
								</td>
							{/each}
						</tr>
					{:else}
						<tr>
							<td colspan="6" class="py-8 text-center text-sm text-ink-muted">
								{t().toneLab.noResults}
							</td>
						</tr>
					{/each}
				{:else}
					{#each filteredPairsList as item (item.id)}
						<tr class="hover:bg-panel/40 transition-colors">
							{#if lab.mode === "minimal"}
								<td class="py-3 px-4">
									<div class="flex flex-col gap-0.5">
										<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-panel border border-ink/20 w-fit">
											{item.label}
										</span>
										<span class="font-mono text-xs text-ink-muted">
											{item.pinyin}
										</span>
									</div>
								</td>
								<td class="py-3 px-4">
									{#if item.itemA}
										{@const itemA = item.itemA}
										<div class="flex items-center gap-2.5">
											<button
												type="button"
												onclick={() => void lab.playSyllable(itemA.syllable, itemA.tone)}
												class="mech-btn w-7 h-7 p-0 text-xs font-mono inline-flex items-center justify-center cursor-pointer rounded-xs shadow-[1px_1px_0px_#1E1B18] shrink-0"
												aria-label="{t().common.playAudio}: {itemA.pinyin}"
											>
												<span aria-hidden="true">▶</span>
											</button>
											<div class="flex flex-col">
												<div class="flex items-baseline gap-1.5">
													<span class="font-hanzi text-lg font-bold text-ink">{itemA.hanzi}</span>
													<span class="font-mono text-sm font-bold text-ink">{itemA.pinyin}</span>
												</div>
												<span class="font-sans text-[11px] text-ink-muted leading-tight">
													{i18n.locale === "es" ? itemA.es : itemA.en}
												</span>
											</div>
										</div>
									{/if}
								</td>
								<td class="py-3 px-2 text-center">
									<span class="font-mono text-xs font-bold text-ink-muted">vs</span>
								</td>
								<td class="py-3 px-4">
									{#if item.itemB}
										{@const itemB = item.itemB}
										<div class="flex items-center gap-2.5">
											<button
												type="button"
												onclick={() => void lab.playSyllable(itemB.syllable, itemB.tone)}
												class="mech-btn w-7 h-7 p-0 text-xs font-mono inline-flex items-center justify-center cursor-pointer rounded-xs shadow-[1px_1px_0px_#1E1B18] shrink-0"
												aria-label="{t().common.playAudio}: {itemB.pinyin}"
											>
												<span aria-hidden="true">▶</span>
											</button>
											<div class="flex flex-col">
												<div class="flex items-baseline gap-1.5">
													<span class="font-hanzi text-lg font-bold text-ink">{itemB.hanzi}</span>
													<span class="font-mono text-sm font-bold text-ink">{itemB.pinyin}</span>
												</div>
												<span class="font-sans text-[11px] text-ink-muted leading-tight">
													{i18n.locale === "es" ? itemB.es : itemB.en}
												</span>
											</div>
										</div>
									{/if}
								</td>
								<td class="py-3 px-4 text-right">
									<button
										type="button"
										onclick={() => {
											lab.selectStimulusById(item.id);
											void lab.play();
										}}
										class="mech-btn px-2 py-1 text-xs font-mono inline-flex items-center gap-1 cursor-pointer rounded-xs shadow-[1px_1px_0px_#1E1B18]"
										aria-label="{t().common.playAudio}: {item.pinyin}"
									>
										<span aria-hidden="true">▶▶</span>
									</button>
								</td>
							{:else}
								<td class="py-3 px-4">
									<div class="flex items-center gap-1.5 flex-wrap">
										<span
											class="data-pill px-2 py-0.5 text-xs font-bold"
											style={toneBadgeStyle(item.tones[0] ?? 0)}
										>
											T{item.tones[0] ?? 0}
										</span>
										<span class="text-ink-muted text-xs font-bold">+</span>
										<span
											class="data-pill px-2 py-0.5 text-xs font-bold"
											style={toneBadgeStyle(item.tones[1] ?? 0)}
										>
											T{item.tones[1] ?? 0}
										</span>
										{#if item.label === "3+3"}
											<span
												class="data-pill px-1.5 py-0.5 text-[10px] font-bold bg-tone-2-strong text-card"
												title={t().toneLab.sandhiBadge}
											>
												{t().toneLab.sandhiBadge}
											</span>
										{/if}
									</div>
								</td>
								<td class="py-3 px-4 font-hanzi text-xl font-bold text-ink">
									{item.hanzi}
								</td>
								<td class="py-3 px-4 font-mono text-base font-bold text-ink">
									{item.pinyin}
								</td>
								<td class="py-3 px-4 font-sans text-xs text-ink-muted">
									{translationFor(item)}
								</td>
								<td class="py-3 px-4 text-right">
									<button
										type="button"
										onclick={() => {
											lab.selectStimulusById(item.id);
											void lab.play();
										}}
										class="mech-btn w-8 h-8 p-0 text-xs font-mono inline-flex items-center justify-center cursor-pointer rounded-xs shadow-[1px_1px_0px_#1E1B18]"
										aria-label="{t().common.playAudio}: {item.pinyin}"
									>
										<span aria-hidden="true">▶</span>
									</button>
								</td>
							{/if}
						</tr>
					{:else}
						<tr>
							<td colspan="5" class="py-8 text-center text-sm text-ink-muted">
								{t().toneLab.noResults}
							</td>
						</tr>
					{/each}
				{/if}
			</tbody>
		</table>
	</div>

	{#if lab.mode === "single" && totalSinglePages > 1}
		<div class="p-3 border-t border-ink/15 bg-panel flex items-center justify-between gap-2">
			<button
				type="button"
				class="mech-btn px-3 py-1 text-xs font-display font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
				disabled={currentPage <= 1}
				onclick={() => { currentPage = Math.max(1, currentPage - 1); }}
			>
				← {t().common.previous}
			</button>
			<span class="font-mono text-xs text-ink-muted">
				{currentPage} / {totalSinglePages}
			</span>
			<button
				type="button"
				class="mech-btn px-3 py-1 text-xs font-display font-bold cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
				disabled={currentPage >= totalSinglePages}
				onclick={() => { currentPage = Math.min(totalSinglePages, currentPage + 1); }}
			>
				{t().common.next} →
			</button>
		</div>
	{/if}
</div>
