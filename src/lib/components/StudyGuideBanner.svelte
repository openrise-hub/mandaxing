<script lang="ts">
	import {
		Collapsible,
		CollapsiblePanel,
		CollapsibleTrigger,
	} from "@ui-sdk/svelte/collapsible";
	import {
		COURSE_STEP_KINDS,
		COURSE_UNIT_BY_ID,
		COURSE_UNITS,
		type CourseStepKind,
	} from "#lib/data/course-units";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import {
		launchCourseStep,
		launchUnitCheckpoint,
	} from "#lib/state/course-navigation";

	type GuideModule =
		| "lab"
		| "studio"
		| "sentences"
		| "matrix"
		| "reader";

	interface Props {
		module: GuideModule;
		stepKind?: CourseStepKind | undefined;
	}

	let { module, stepKind }: Props = $props();

	let guide = $derived(t().course.guides[module]);
	let activeUnit = $derived(
		stepKind && course.activeStep?.step === stepKind
			? COURSE_UNIT_BY_ID.get(course.activeStep.unitId) ?? null
			: null,
	);
	let activeStepNumber = $derived(
		stepKind ? COURSE_STEP_KINDS.indexOf(stepKind) + 1 : 0,
	);
	let isDone = $derived(
		activeUnit && stepKind
			? course.isStepComplete(activeUnit.id, stepKind)
			: false,
	);
	let nextTarget = $derived(activeUnit ? course.nextStepAfterActive : null);
	let firstUnit = COURSE_UNITS[0];
	let stepGoalText = $derived.by(() => {
		if (!activeUnit || !stepKind || stepKind === "grammar") return null;
		const base = t().course.stepGoals[stepKind];
		if (stepKind === "hanzi") {
			return `${base} ${activeUnit.targetCharacters.join(" ")}`;
		}
		return base;
	});

	async function completeAndAdvance(): Promise<void> {
		if (!activeUnit || !stepKind) return;
		await course.markStepComplete(activeUnit.id, stepKind);
		if (stepKind === "reader") {
			launchUnitCheckpoint(activeUnit);
			return;
		}
		if (nextTarget) {
			launchCourseStep(nextTarget.unit, nextTarget.step);
		} else {
			appView.set("course");
		}
	}
</script>

<div class="flex flex-col gap-2.5">
	{#if activeUnit && stepKind}
		<div class="mech-card p-3 bg-paper flex flex-col gap-2.5">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<div class="flex flex-wrap items-center gap-2 min-w-0">
					<button
						type="button"
						onclick={() => {
							course.clearActiveStep();
							appView.set("course");
						}}
						class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-card hover:bg-panel cursor-pointer inline-flex items-center gap-1"
					>
						<span aria-hidden="true">←</span>
						<span>{t().course.backToCourse}</span>
					</button>
					<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-ink text-card">
						{t().course.unitLabel} {String(activeUnit.order).padStart(2, "0")} · {activeStepNumber}/6
					</span>
					<span class="font-display text-xs sm:text-sm font-bold text-ink truncate" title={i18n.locale === "es" ? activeUnit.titleEs : activeUnit.titleEn}>
						{i18n.locale === "es" ? activeUnit.titleEs : activeUnit.titleEn}
					</span>
				</div>

				<div class="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onclick={() => void course.toggleStepComplete(activeUnit.id, stepKind)}
						aria-pressed={isDone}
						class="mech-btn px-2.5 py-1 text-xs font-display font-bold cursor-pointer {isDone
							? 'bg-success text-card'
							: 'bg-card text-ink'}"
					>
						{isDone ? `${t().course.completed} ✓` : t().course.markComplete}
					</button>
					<button
						type="button"
						onclick={() => void completeAndAdvance()}
						class="mech-btn px-3 py-1 text-xs font-display font-bold bg-action text-card cursor-pointer"
					>
						{#if stepKind === "reader"}
							{t().course.takeCheckpointNext}
						{:else if nextTarget}
							{t().course.nextStep}: {t().course.stepLabels[nextTarget.step]}
						{:else}
							{t().course.backToCourse}
						{/if}
					</button>
				</div>
			</div>

			<nav aria-label={t().course.title} class="flex flex-wrap items-center gap-1.5">
				{#each COURSE_STEP_KINDS as step, idx (step)}
					{@const done = course.isStepComplete(activeUnit.id, step)}
					{@const isCurrent = step === stepKind}
					<button
						type="button"
						onclick={() => launchCourseStep(activeUnit, step)}
						aria-current={isCurrent ? "step" : undefined}
						class="data-pill min-h-7 px-2 py-0.5 text-[11px] font-mono font-bold cursor-pointer transition-colors {isCurrent
							? 'bg-ink text-card'
							: done
								? 'bg-success text-card'
								: 'bg-card text-ink hover:bg-panel'}"
					>
						{done ? "✓" : idx + 1} {t().course.stepLabels[step]}
					</button>
				{/each}
			</nav>

			{#if stepGoalText}
				<p class="font-sans text-xs text-ink-muted">
					{stepGoalText}
				</p>
			{/if}
		</div>
	{:else if stepKind && course.completedCount === 0 && firstUnit}
		<div class="mech-card px-3.5 py-2.5 bg-paper flex flex-wrap items-center justify-between gap-2">
			<p class="font-sans text-xs text-ink">
				{t().course.beginnerPrompt}
			</p>
			<button
				type="button"
				onclick={() => launchCourseStep(firstUnit, "grammar")}
				class="mech-btn px-3 py-1 text-xs font-display font-bold bg-action text-card cursor-pointer"
			>
				{t().course.startCourse}
			</button>
		</div>
	{/if}

	<Collapsible class="mech-card bg-card">
		<CollapsibleTrigger class="w-full px-4 py-2.5 min-h-9 flex items-center justify-between gap-3 text-left cursor-pointer group">
			<div class="flex items-center gap-2.5 min-w-0">
				<span class="data-pill px-1.5 py-0.5 text-[11px] font-mono font-bold bg-panel text-ink shrink-0">
					?
				</span>
				<span class="font-display text-xs font-bold text-ink shrink-0">
					{t().course.howItWorks}
				</span>
				<span class="hidden sm:inline font-sans text-xs text-ink-muted truncate" title={guide.summary}>
					{guide.summary}
				</span>
			</div>
			<span class="font-mono text-xs text-ink-muted shrink-0 group-data-open:rotate-180 transition-transform" aria-hidden="true">
				▾
			</span>
		</CollapsibleTrigger>

		<CollapsiblePanel class="px-4 pb-3 pt-2.5 border-t border-ink/15 flex flex-col gap-2">
			<p class="font-sans text-xs text-ink-muted">
				{guide.summary}
			</p>
			<ul class="grid grid-cols-1 md:grid-cols-3 gap-2.5 list-none p-0 m-0">
				{#each guide.steps as stepText (stepText)}
					<li class="bg-paper/70 border border-ink/20 p-2.5">
						<span class="font-sans text-xs text-ink leading-snug">
							{stepText}
						</span>
					</li>
				{/each}
			</ul>
		</CollapsiblePanel>
	</Collapsible>
</div>
