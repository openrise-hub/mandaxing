<script lang="ts">
	import {
		Collapsible,
		CollapsiblePanel,
		CollapsibleTrigger,
	} from "@ui-sdk/svelte/collapsible";
	import {
		Progress,
		ProgressIndicator,
		ProgressLabel,
		ProgressTrack,
	} from "@ui-sdk/svelte/progress";
	import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/svelte/tabs";
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { onMount } from "svelte";
	import CourseInsightsPanel from "#lib/components/course/CourseInsightsPanel.svelte";
	import UnitCheckpointPanel from "#lib/components/course/UnitCheckpointPanel.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import {
		COURSE_STEP_KINDS,
		COURSE_UNIT_BY_ID,
		COURSE_UNITS,
		type CourseStepKind,
		type CourseUnit,
	} from "#lib/data/course-units";
	import { WORD_BANKS } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";
	import { launchCourseStep } from "#lib/state/course-navigation";
	import { gradedReader } from "#lib/state/graded-reader.svelte";

	let activeTab = $state<"curriculum" | "insights">("curriculum");
	let levelFilter = $state<"all" | "hsk1" | "hsk2">("all");
	let checkpointUnitId = $state<string | null>(null);
	let selectedUnitId = $state<string>(
		course.activeStep?.unitId ?? course.nextRecommendedStep.unit.id,
	);

	let filteredUnits = $derived(
		levelFilter === "all"
			? COURSE_UNITS
			: levelFilter === "hsk1"
				? COURSE_UNITS.filter(
						(unit) => unit.level === "HSK 1" || unit.level === "HSK 1+",
					)
				: COURSE_UNITS.filter((unit) => unit.level === "HSK 2"),
	);

	let activeUnit = $derived(
		filteredUnits.find((unit) => unit.id === selectedUnitId) ??
			(filteredUnits[0] as CourseUnit),
	);
	let activeCheckpoint = $derived(course.getCheckpointResult(activeUnit.id));
	let lessonUnit = $derived(
		course.activeStep?.step === "grammar" && checkpointUnitId === null
			? (COURSE_UNIT_BY_ID.get(course.activeStep.unitId) ?? null)
			: null,
	);
	let lessonCheckpoint = $derived(
		lessonUnit ? course.getCheckpointResult(lessonUnit.id) : null,
	);

	$effect(() => {
		const pending = course.consumePendingCheckpoint();
		if (pending) {
			selectedUnitId = pending;
			checkpointUnitId = pending;
		}
	});

	async function continueFromGrammar(unit: CourseUnit): Promise<void> {
		await course.markStepComplete(unit.id, "grammar");
		launchCourseStep(unit, "tones");
	}

	onMount(() => {
		void course.init();
	});

	function bankLabel(bankKey: string): string {
		const bank = WORD_BANKS.find((entry) => entry.key === bankKey);
		if (!bank) return bankKey;
		const name = i18n.locale === "es" ? bank.labelEs : bank.labelEn;
		return `${name} (${bank.items.length})`;
	}

	function passageTitle(passageId: string): string {
		const passage = gradedReader.passages.find((entry) => entry.id === passageId);
		if (!passage) return passageId;
		return `${passage.titleHanzi} (${i18n.locale === "es" ? passage.titleEs : passage.titleEn})`;
	}

	function stepSummary(unit: CourseUnit, step: CourseStepKind): string {
		if (step === "grammar") {
			return i18n.locale === "es" ? unit.grammar.titleEs : unit.grammar.titleEn;
		}
		if (step === "tones") {
			const modeMap: Record<"single" | "pairs" | "minimal", string> = {
				single: t().navigation.singleTones,
				pairs: t().navigation.tonePairs,
				minimal: t().navigation.minimalPairs,
			};
			return modeMap[unit.toneMode];
		}
		if (step === "vocabulary") {
			return bankLabel(unit.wordBank);
		}
		if (step === "hanzi") {
			return unit.targetCharacters.join(" ");
		}
		if (step === "sentences") {
			return `${unit.sentenceIds.length} ${t().sentenceBuilder.title}`;
		}
		return passageTitle(unit.passageId);
	}

	function handleLevelFilterChange(values: string[]): void {
		const next = values[0];
		if (next === "all" || next === "hsk1" || next === "hsk2") {
			levelFilter = next;
			checkpointUnitId = null;
			const visible =
				next === "all"
					? COURSE_UNITS
					: next === "hsk1"
						? COURSE_UNITS.filter(
								(unit) => unit.level === "HSK 1" || unit.level === "HSK 1+",
							)
						: COURSE_UNITS.filter((unit) => unit.level === "HSK 2");
			const firstVisible = visible[0];
			if (
				firstVisible &&
				!visible.some((unit) => unit.id === selectedUnitId)
			) {
				selectedUnitId = firstVisible.id;
			}
		}
	}

	function handleTabChange(value: string | null): void {
		if (value === "curriculum" || value === "insights") {
			activeTab = value;
		}
	}

	function handleOpenStep(unit: CourseUnit, step: CourseStepKind): void {
		if (step === "grammar") {
			selectedUnitId = unit.id;
			void course.markStepComplete(unit.id, "grammar");
			return;
		}
		launchCourseStep(unit, step);
	}
</script>

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	{#if lessonUnit}
		<div class="flex flex-wrap items-center justify-between gap-2">
			<div class="flex flex-wrap items-center gap-2">
				<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold bg-ink text-card">
					{t().course.unitLabel} {String(lessonUnit.order).padStart(2, "0")} · {lessonUnit.level}
				</span>
				<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold bg-card text-ink">
					1/6 · {t().course.stepLabels.grammar}
				</span>
			</div>
			<button
				type="button"
				onclick={() => course.clearActiveStep()}
				class="mech-btn px-3 py-1.5 font-display text-xs font-bold bg-panel text-ink cursor-pointer"
			>
				{t().course.viewCourse}
			</button>
		</div>

		<nav aria-label={t().course.title} class="flex flex-wrap items-center gap-1.5">
			{#each COURSE_STEP_KINDS as step, idx (step)}
				{@const done = course.isStepComplete(lessonUnit.id, step)}
				{@const isCurrent = step === "grammar"}
				<button
					type="button"
					onclick={() => launchCourseStep(lessonUnit, step)}
					aria-current={isCurrent ? "step" : undefined}
					class="data-pill min-h-8 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors {isCurrent
						? 'bg-ink text-card'
						: done
							? 'bg-success text-card'
							: 'bg-card text-ink hover:bg-panel'}"
				>
					{done ? "✓" : idx + 1} {t().course.stepLabels[step]}
				</button>
			{/each}
			<button
				type="button"
				onclick={() => {
					selectedUnitId = lessonUnit.id;
					checkpointUnitId = lessonUnit.id;
				}}
				class="data-pill min-h-8 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors {lessonCheckpoint?.passed
					? 'bg-success text-card'
					: 'bg-panel text-ink hover:bg-card'}"
			>
				{lessonCheckpoint?.passed ? "✓ " : ""}{t().course.checkpoint.passedBadge}
			</button>
		</nav>

		<article class="mech-card p-5 md:p-6 bg-card flex flex-col gap-5">
			<header class="flex flex-col gap-1.5 border-b border-ink/15 pb-4">
				<h1 class="font-display text-2xl md:text-3xl font-extrabold text-ink">
					{i18n.locale === "es" ? lessonUnit.titleEs : lessonUnit.titleEn}
				</h1>
				<p class="font-sans text-sm text-ink-muted">
					{i18n.locale === "es" ? lessonUnit.goalEs : lessonUnit.goalEn}
				</p>
			</header>

			<section class="flex flex-col gap-3">
				<h2 class="font-display text-lg font-bold text-ink">
					{i18n.locale === "es"
						? lessonUnit.grammar.titleEs
						: lessonUnit.grammar.titleEn}
				</h2>
				<p class="font-sans text-sm md:text-base text-ink leading-relaxed">
					{i18n.locale === "es"
						? lessonUnit.grammar.summaryEs
						: lessonUnit.grammar.summaryEn}
				</p>
				<div class="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
					{#each lessonUnit.grammar.examples as example (example.hanzi)}
						<div class="bg-paper border-[1.5px] border-ink p-4 flex flex-col gap-1">
							<p class="font-hanzi text-2xl font-bold text-ink">{example.hanzi}</p>
							<p class="font-mono text-sm font-bold text-tone-2-strong">{example.pinyin}</p>
							<p class="font-sans text-sm text-ink-muted">
								{i18n.locale === "es" ? example.es : example.en}
							</p>
						</div>
					{/each}
				</div>
			</section>

			<div class="flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 pt-4">
				<button
					type="button"
					onclick={() => course.clearActiveStep()}
					class="mech-btn px-3.5 py-2 font-display text-xs font-bold bg-panel text-ink cursor-pointer"
				>
					{t().course.viewCourse}
				</button>
				<button
					type="button"
					onclick={() => void continueFromGrammar(lessonUnit)}
					class="mech-btn px-5 py-2.5 font-display text-sm font-bold bg-action text-card cursor-pointer"
				>
					{t().course.continueToTones}
				</button>
			</div>
		</article>
	{:else}
	<SectionHeader title={t().course.title} subtitle={t().course.subtitle}>
		<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold tabular-nums">
			{course.completedCount} / {course.totalSteps} {t().course.stepsCompleted}
		</span>
		<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold bg-card tabular-nums">
			{course.completionPercent}%
		</span>
	</SectionHeader>

	<Tabs
		value={activeTab}
		onValueChange={handleTabChange}
		class="flex flex-col gap-5"
	>
		<TabsList
			aria-label={t().course.title}
			class="flex flex-wrap items-center gap-2"
		>
			<TabsTab
				value="curriculum"
				class="data-pill px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer data-selected:bg-card data-selected:text-ink data-selected:shadow-[2px_2px_0px_#1E1B18]"
			>
				{t().course.tabs.curriculum}
			</TabsTab>
			<TabsTab
				value="insights"
				class="data-pill px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer data-selected:bg-card data-selected:text-ink data-selected:shadow-[2px_2px_0px_#1E1B18]"
			>
				{t().course.tabs.insights}
			</TabsTab>
		</TabsList>

		<TabsPanel value="curriculum" class="flex flex-col gap-6">
			<section class="mech-card p-4 bg-card flex flex-col gap-3">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="font-display text-xs font-bold text-ink">
						{t().course.overallProgress}
					</span>
					<button
						type="button"
						onclick={() =>
							launchCourseStep(
								course.nextRecommendedStep.unit,
								course.nextRecommendedStep.step,
							)}
						class="mech-btn bg-action text-card px-3 py-1 font-display text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
					>
						<span>
							{course.completedCount === 0
								? t().course.startCourse
								: `${t().course.continueStep}: ${t().course.unitLabel} ${course.nextRecommendedStep.unit.order}`}
						</span>
						<span aria-hidden="true">→</span>
					</button>
				</div>

				<Progress
					value={course.completedCount}
					max={course.totalSteps}
					class="flex flex-col gap-1.5"
				>
					<ProgressLabel class="sr-only">{t().course.overallProgress}</ProgressLabel>
					<ProgressTrack class="h-3 w-full bg-panel border border-ink overflow-hidden">
						<ProgressIndicator
							class="h-full bg-tone-2-strong"
						/>
					</ProgressTrack>
				</Progress>

				<ToggleGroup
					deselectable={false}
					value={[levelFilter]}
					onValueChange={handleLevelFilterChange}
					aria-label={t().course.levelAll}
					class="flex flex-wrap items-center gap-1.5 pt-1"
				>
					<Toggle
						value="all"
						class="data-pill px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-ink data-pressed:text-card"
					>
						{t().course.levelAll}
					</Toggle>
					<Toggle
						value="hsk1"
						class="data-pill px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-ink data-pressed:text-card"
					>
						{t().course.levelHsk1}
					</Toggle>
					<Toggle
						value="hsk2"
						class="data-pill px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer data-pressed:bg-ink data-pressed:text-card"
					>
						{t().course.levelHsk2}
					</Toggle>
				</ToggleGroup>

				<fieldset class="flex flex-wrap items-center gap-1.5 pt-1 border-0 p-0 m-0" aria-label={t().course.title}>
					{#each filteredUnits as unit (unit.id)}
						{@const done = course.getUnitCompletedCount(unit.id)}
						{@const isDone = done === COURSE_STEP_KINDS.length}
						{@const isSelected = unit.id === activeUnit.id}
						<button
							type="button"
							onclick={() => {
								selectedUnitId = unit.id;
								checkpointUnitId = null;
							}}
							aria-pressed={isSelected}
							class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors tabular-nums {isSelected
								? 'bg-card text-ink shadow-[2px_2px_0_0_var(--color-ink)]'
								: isDone
									? 'bg-success text-card'
									: 'bg-panel text-ink hover:bg-card'}"
						>
							U{unit.order}
							<span class="ml-1 opacity-80">{done}/6</span>
						</button>
					{/each}
				</fieldset>
			</section>

			{#if checkpointUnitId === activeUnit.id}
				<UnitCheckpointPanel
					unit={activeUnit}
					onClose={() => {
						checkpointUnitId = null;
					}}
				/>
			{:else}
				<article class="mech-card p-5 md:p-6 bg-card flex flex-col gap-5">
					<div class="flex flex-wrap items-start justify-between gap-3 border-b border-ink/15 pb-4">
						<div class="flex flex-col gap-1.5">
							<div class="flex flex-wrap items-center gap-2">
								<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-ink text-card">
									{t().course.unitLabel} {String(activeUnit.order).padStart(2, "0")}
								</span>
								<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-paper text-ink">
									{activeUnit.level}
								</span>
								<span class="font-mono text-xs text-ink-muted tabular-nums">
									{course.getUnitCompletedCount(activeUnit.id)} / {COURSE_STEP_KINDS.length} {t().course.stepsCompleted}
								</span>
								{#if activeCheckpoint}
									<span
										class="data-pill px-2 py-0.5 text-xs font-mono font-bold tabular-nums {activeCheckpoint.passed
											? 'bg-success text-card'
											: 'bg-panel text-ink'}"
									>
										{t().course.checkpoint.passedBadge} {activeCheckpoint.bestScore}/{activeCheckpoint.totalQuestions}{activeCheckpoint.passed ? " ✓" : ""}
									</span>
								{/if}
							</div>
							<h2 class="font-display text-xl md:text-2xl font-extrabold text-ink">
								{i18n.locale === "es" ? activeUnit.titleEs : activeUnit.titleEn}
							</h2>
							<p class="font-sans text-sm text-ink-muted">
								{i18n.locale === "es" ? activeUnit.goalEs : activeUnit.goalEn}
							</p>
						</div>

						<button
							type="button"
							onclick={() => {
								checkpointUnitId = activeUnit.id;
							}}
							class="mech-btn shrink-0 px-3.5 py-2 font-display text-xs font-bold bg-action text-card cursor-pointer"
						>
							{activeCheckpoint
								? t().course.checkpoint.retakeButton
								: t().course.checkpoint.launchButton}
						</button>
					</div>

					<Collapsible defaultOpen class="mech-card bg-paper/70 p-4 flex flex-col gap-3">
						<div class="flex flex-wrap items-center justify-between gap-2">
							<CollapsibleTrigger class="font-display text-sm font-bold text-ink cursor-pointer inline-flex items-center gap-2 text-left py-1 min-h-7">
								<span class="data-pill px-1.5 py-0.5 text-[11px] bg-tone-1 text-ink font-mono font-bold">
									01
								</span>
								<span>{t().course.grammarTitle}: {i18n.locale === "es" ? activeUnit.grammar.titleEs : activeUnit.grammar.titleEn}</span>
							</CollapsibleTrigger>
							<button
								type="button"
								onclick={() => void course.toggleStepComplete(activeUnit.id, "grammar")}
								aria-pressed={course.isStepComplete(activeUnit.id, "grammar")}
								class="mech-btn px-2.5 py-1 text-xs font-display font-bold cursor-pointer {course.isStepComplete(activeUnit.id, 'grammar')
									? 'bg-success text-card'
									: 'bg-card text-ink'}"
							>
								{course.isStepComplete(activeUnit.id, "grammar")
									? `${t().course.completed} ✓`
									: t().course.markComplete}
							</button>
						</div>

						<CollapsiblePanel class="flex flex-col gap-3 pt-2 border-t border-ink/15">
							<p class="font-sans text-sm text-ink leading-relaxed">
								{i18n.locale === "es"
									? activeUnit.grammar.summaryEs
									: activeUnit.grammar.summaryEn}
							</p>
							<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
								{#each activeUnit.grammar.examples as example (example.hanzi)}
									<div class="bg-card border border-ink/25 p-3 flex flex-col gap-1">
										<p class="font-hanzi text-xl font-bold text-ink">{example.hanzi}</p>
										<p class="font-mono text-xs font-bold text-tone-2-strong">{example.pinyin}</p>
										<p class="font-sans text-xs text-ink-muted">
											{i18n.locale === "es" ? example.es : example.en}
										</p>
									</div>
								{/each}
							</div>
						</CollapsiblePanel>
					</Collapsible>

					<div class="grid grid-cols-1 md:grid-cols-2 gap-3">
						{#each COURSE_STEP_KINDS as step, idx (step)}
							{@const done = course.isStepComplete(activeUnit.id, step)}
							<div
								class="border-[1.5px] border-ink p-3.5 flex items-center justify-between gap-3 {done
									? 'bg-paper/60'
									: 'bg-card'}"
							>
								<div class="flex items-start gap-3 min-w-0">
									<button
										type="button"
										onclick={() => void course.toggleStepComplete(activeUnit.id, step)}
										aria-pressed={done}
										aria-label="{t().course.stepLabels[step]}: {done ? t().course.completed : t().course.markComplete}"
										class="w-7 h-7 shrink-0 border-[1.5px] border-ink font-mono text-xs font-bold flex items-center justify-center cursor-pointer transition-colors {done
											? 'bg-success text-card'
											: 'bg-panel text-ink hover:bg-card'}"
									>
										{done ? "✓" : String(idx + 1).padStart(2, "0")}
									</button>
									<div class="min-w-0">
										<h3 class="font-display text-sm font-bold text-ink leading-tight">
											{t().course.stepLabels[step]}
										</h3>
										<p class="font-sans text-xs text-ink-muted mt-0.5 leading-snug">
											{stepSummary(activeUnit, step)}
										</p>
									</div>
								</div>
								<button
									type="button"
									onclick={() => handleOpenStep(activeUnit, step)}
									aria-label="{step === 'grammar' ? t().course.markComplete : t().course.openStep}: {t().course.stepLabels[step]}"
									class="mech-btn shrink-0 px-3 py-1.5 font-display text-xs font-bold cursor-pointer bg-panel hover:bg-card text-ink"
								>
									{step === "grammar" ? t().course.markComplete : t().course.openStep}
								</button>
							</div>
						{/each}
					</div>
				</article>
			{/if}

			<section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
				{#each filteredUnits as unit (unit.id)}
					{@const done = course.getUnitCompletedCount(unit.id)}
					{@const cp = course.getCheckpointResult(unit.id)}
					{@const isSelected = unit.id === activeUnit.id}
					<button
						type="button"
						onclick={() => {
							selectedUnitId = unit.id;
							checkpointUnitId = null;
						}}
						class="mech-btn p-3.5 text-left flex flex-col gap-1.5 cursor-pointer {isSelected
							? 'bg-paper ring-2 ring-action'
							: 'bg-card'}"
					>
						<div class="flex items-center justify-between gap-2">
							<span class="font-mono text-[11px] font-bold text-ink-muted">
								{t().course.unitLabel} {String(unit.order).padStart(2, "0")} · {unit.level}
							</span>
							<span class="font-mono text-[11px] font-bold tabular-nums {done === 6 ? 'text-success' : 'text-ink'}">
								{done}/6{cp?.passed ? " ★" : ""}
							</span>
						</div>
						<span class="font-display text-sm font-bold text-ink leading-snug">
							{i18n.locale === "es" ? unit.titleEs : unit.titleEn}
						</span>
					</button>
				{/each}
			</section>
		</TabsPanel>

		<TabsPanel value="insights">
			<CourseInsightsPanel />
		</TabsPanel>
	</Tabs>
	{/if}
</div>
