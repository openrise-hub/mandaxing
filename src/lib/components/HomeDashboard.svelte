<script lang="ts">
	import {
		Progress,
		ProgressIndicator,
		ProgressLabel,
		ProgressTrack,
	} from "@ui-sdk/svelte/progress";
	import { onMount } from "svelte";
	import StudyEmblem from "#lib/components/emblems/StudyEmblem.svelte";
	import MizigeVisual from "#lib/components/shapes/MizigeVisual.svelte";
	import PerspectiveStripes from "#lib/components/shapes/PerspectiveStripes.svelte";
	import ReaderVisual from "#lib/components/shapes/ReaderVisual.svelte";
	import ReviewVisual from "#lib/components/shapes/ReviewVisual.svelte";
	import SentenceVisual from "#lib/components/shapes/SentenceVisual.svelte";
	import TonesVisual from "#lib/components/shapes/TonesVisual.svelte";
	import VocabularyVisual from "#lib/components/shapes/VocabularyVisual.svelte";
	import { COURSE_UNITS } from "#lib/data/course-units";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import { launchCourseStep } from "#lib/state/course-navigation";
	import { review } from "#lib/state/daily-review.svelte";

	const uid = $props.id();

	function openDailyReview(): void {
		review.setCategoryFilter(null);
		appView.set("review");
	}

	onMount(() => {
		review.setCategoryFilter(null);
		void review.init();
		void course.init();
	});

	let recommended = $derived(course.nextRecommendedStep);

	let reviewModule = $derived({
		key: "review",
		title: t().dashboard.reviewTitle,
		visual: ReviewVisual,
		action: openDailyReview,
		badge:
			review.dueCount > 0
				? `${review.dueCount} ${t().dashboard.dueBadge}`
				: null,
	});

	let studyModules = $derived([
		{
			key: "tones",
			title: t().dashboard.tonesTitle,
			visual: TonesVisual,
			action: () => appView.set("lab"),
			badge: null,
		},
		{
			key: "hanzi",
			title: t().dashboard.hanziTitle,
			visual: MizigeVisual,
			action: () => appView.set("studio"),
			badge: null,
		},
		{
			key: "sentences",
			title: t().dashboard.sentencesTitle,
			visual: SentenceVisual,
			action: () => appView.set("sentences"),
			badge: null,
		},
		{
			key: "vocabulary",
			title: t().dashboard.vocabularyTitle,
			visual: VocabularyVisual,
			action: () => appView.set("matrix"),
			badge: null,
		},
		{
			key: "reader",
			title: t().dashboard.readerTitle,
			visual: ReaderVisual,
			action: () => appView.set("reader"),
			badge: null,
		},
	]);

	let allModules = $derived([reviewModule, ...studyModules]);
</script>

<h1 class="sr-only">{t().common.appName}</h1>

<div class="w-full flex flex-col gap-3 md:hidden py-2">
	<section class="mech-card p-3.5 bg-card flex flex-col gap-2.5">
		<div class="flex items-center justify-between gap-2">
			<span class="data-pill px-2 py-0.5 text-[11px] font-mono font-bold bg-ink text-card">
				{t().course.bannerLabel} · {t().course.unitLabel} {recommended.unit.order}/{COURSE_UNITS.length}
			</span>
			<span class="font-mono text-xs text-ink-muted tabular-nums">
				{course.completedCount}/{course.totalSteps}
			</span>
		</div>
		<p class="font-display text-sm font-bold text-ink leading-snug">
			{i18n.locale === "es" ? recommended.unit.titleEs : recommended.unit.titleEn}
		</p>
		<Progress
			value={course.completedCount}
			max={course.totalSteps}
			class="w-full"
		>
			<ProgressLabel class="sr-only">{t().course.overallProgress}</ProgressLabel>
			<ProgressTrack class="h-2 w-full bg-panel border border-ink overflow-hidden">
				<ProgressIndicator class="h-full bg-tone-2-strong" />
			</ProgressTrack>
		</Progress>
		<div class="flex items-center gap-2 pt-0.5">
			<button
				type="button"
				onclick={() => launchCourseStep(recommended.unit, recommended.step)}
				class="mech-btn flex-1 bg-action text-card px-3 py-1.5 font-display text-xs font-bold cursor-pointer text-center"
			>
				{course.completedCount === 0
					? t().course.startCourse
					: `${t().course.continueStep}: ${t().course.stepLabels[recommended.step]}`} →
			</button>
			<button
				type="button"
				onclick={() => appView.set("course")}
				class="mech-btn bg-panel text-ink px-3 py-1.5 font-display text-xs font-bold cursor-pointer"
			>
				{t().course.viewCourse}
			</button>
		</div>
	</section>

	{#each allModules as card (card.key)}
		{@const titleId = `${uid}-mob-${card.key}-title`}
		{@const badgeId = `${uid}-mob-${card.key}-badge`}
		<button
			type="button"
			onclick={card.action}
			class="mech-btn w-full flex items-center p-0 text-left cursor-pointer overflow-hidden group"
			aria-labelledby={titleId}
			aria-describedby={card.badge ? badgeId : undefined}
		>
			<div class="w-14 h-14 bg-ink border-r-[1.5px] border-ink flex items-center justify-center p-2.5 flex-shrink-0">
				<card.visual class="w-full h-full" />
			</div>
			<div class="flex-1 min-w-0 px-3.5 py-2">
				<h2 id={titleId} class="font-display font-bold text-sm text-ink tracking-tight uppercase truncate">
					{card.title}
				</h2>
			</div>
			<div class="pr-3 pl-1 flex items-center gap-1.5 flex-shrink-0">
				{#if card.badge}
					<span id={badgeId} class="data-pill px-2 py-0.5 text-xs text-card bg-tone-2-strong font-bold tabular-nums">
						{card.badge}
					</span>
				{/if}
				<span class="text-ink font-bold text-sm opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-[opacity,transform]" aria-hidden="true">
					→
				</span>
			</div>
		</button>
	{/each}
</div>

<div class="hidden md:flex fixed inset-0 pointer-events-none -z-10 overflow-hidden items-center justify-center select-none">
	<PerspectiveStripes class="w-full h-full min-w-full min-h-full opacity-70" />
</div>

<div class="hidden md:flex w-full max-w-6xl mx-auto px-4 min-h-[calc(100dvh-140px)] flex-col justify-between items-center gap-4 py-2 md:py-5">
	<div class="w-full flex justify-center pt-1">
		<div class="w-full max-w-[178px] sm:max-w-[192px]">
			<StudyEmblem
				title={reviewModule.title}
				badge={reviewModule.badge}
				visual={reviewModule.visual}
				onclick={reviewModule.action}
			/>
		</div>
	</div>

	<section class="mech-card w-full max-w-3xl px-4 py-3 bg-card/95 flex items-center justify-between gap-4">
		<div class="flex flex-col gap-1.5 min-w-0 flex-1">
			<div class="flex items-center gap-2">
				<span class="data-pill px-2 py-0.5 text-[11px] font-mono font-bold bg-ink text-card shrink-0">
					{t().course.bannerLabel} · {t().course.unitLabel} {recommended.unit.order}/{COURSE_UNITS.length}
				</span>
				<span class="font-display text-sm font-bold text-ink truncate" title={i18n.locale === "es" ? recommended.unit.titleEs : recommended.unit.titleEn}>
					{i18n.locale === "es" ? recommended.unit.titleEs : recommended.unit.titleEn}
				</span>
			</div>
			<div class="flex items-center gap-3">
				<Progress
					value={course.completedCount}
					max={course.totalSteps}
					class="flex-1"
				>
					<ProgressLabel class="sr-only">{t().course.overallProgress}</ProgressLabel>
					<ProgressTrack class="h-2 w-full bg-panel border border-ink overflow-hidden">
						<ProgressIndicator class="h-full bg-tone-2-strong" />
					</ProgressTrack>
				</Progress>
				<span class="font-mono text-xs text-ink-muted tabular-nums shrink-0">
					{course.completedCount}/{course.totalSteps} {t().course.stepsCompleted}
				</span>
			</div>
		</div>

		<div class="flex items-center gap-2 shrink-0">
			<button
				type="button"
				onclick={() => launchCourseStep(recommended.unit, recommended.step)}
				class="mech-btn bg-action text-card px-3.5 py-1.5 font-display text-xs font-bold cursor-pointer inline-flex items-center gap-1"
			>
				<span>
					{course.completedCount === 0
						? t().course.startCourse
						: `${t().course.continueStep}: ${t().course.stepLabels[recommended.step]}`}
				</span>
				<span aria-hidden="true">→</span>
			</button>
			<button
				type="button"
				onclick={() => appView.set("course")}
				class="mech-btn bg-panel text-ink px-3 py-1.5 font-display text-xs font-bold cursor-pointer"
			>
				{t().course.viewCourse}
			</button>
		</div>
	</section>

	<div class="w-full max-w-5xl grid grid-cols-5 gap-3.5 sm:gap-4 md:gap-5 justify-items-center items-stretch pb-2 md:pb-5">
		{#each studyModules as mod (mod.key)}
			<div class="w-full max-w-[178px]">
				<StudyEmblem
					title={mod.title}
					visual={mod.visual}
					onclick={mod.action}
				/>
			</div>
		{/each}
	</div>
</div>
