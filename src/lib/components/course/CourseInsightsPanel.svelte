<script lang="ts">
	import { onMount } from "svelte";
	import {
		computeStudyInsights,
		type StudyInsights,
		type WeakSpotRecommendation,
	} from "#lib/course/insights";
	import { toneBadgeStyle } from "#lib/data/pinyin";
	import { db } from "#lib/db/database";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { formatCount, formatUnit } from "#lib/i18n/plural";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import { review } from "#lib/state/daily-review.svelte";
	import { studio } from "#lib/state/hanzi-studio.svelte";

	let insights = $state<StudyInsights>(
		computeStudyInsights({
			calibrations: [],
			discriminationTests: [],
			reviews: [],
			characterMastery: [],
			lessonProgress: [],
			checkpointResults: [],
			dueCount: review.dueCount,
			nextUnit: course.nextRecommendedStep.unit,
		}),
	);

	async function loadInsights(): Promise<void> {
		try {
			const [
				calibrations,
				discriminationTests,
				reviews,
				characterMastery,
				lessonProgress,
				checkpointResults,
			] = await Promise.all([
				db.calibrations.toArray(),
				db.discriminationTests.toArray(),
				db.reviews.toArray(),
				db.characterMastery.toArray(),
				db.lessonProgress.toArray(),
				db.checkpointResults.toArray(),
			]);
			insights = computeStudyInsights({
				calibrations,
				discriminationTests,
				reviews,
				characterMastery,
				lessonProgress,
				checkpointResults,
				dueCount: review.dueCount,
				nextUnit: course.nextRecommendedStep.unit,
			});
		} catch {
			return;
		}
	}

	onMount(() => {
		void loadInsights();
	});

	function openRecommendation(spot: WeakSpotRecommendation): void {
		if (spot.targetView === "studio" && spot.targetChar) {
			void studio.selectCharacter(spot.targetChar);
		}
		if (spot.targetView === "review") {
			review.setCategoryFilter(null);
		}
		appView.set(spot.targetView);
	}

	function activityCellClass(count: number): string {
		if (count === 0) return "bg-panel text-ink-muted";
		if (count < 5) return "bg-tone-1/50 text-ink";
		if (count < 15) return "bg-tone-2-strong/80 text-card";
		return "bg-success text-card";
	}
</script>

<div class="flex flex-col gap-5">
	<section class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
		<div class="mech-card p-3.5 bg-card flex flex-col gap-1">
			<span class="font-mono text-[11px] text-ink-muted">
				{t().course.insights.streakCurrent}
			</span>
			<span class="font-display text-2xl font-bold text-ink tabular-nums">
				{insights.currentStreakDays} <span class="text-xs font-mono font-normal">{formatUnit(i18n.locale, insights.currentStreakDays, t().course.insights.dayUnit, t().course.insights.daysUnit)}</span>
			</span>
		</div>
		<div class="mech-card p-3.5 bg-card flex flex-col gap-1">
			<span class="font-mono text-[11px] text-ink-muted">
				{t().course.insights.streakLongest}
			</span>
			<span class="font-display text-2xl font-bold text-ink tabular-nums">
				{insights.longestStreakDays} <span class="text-xs font-mono font-normal">{formatUnit(i18n.locale, insights.longestStreakDays, t().course.insights.dayUnit, t().course.insights.daysUnit)}</span>
			</span>
		</div>
		<div class="mech-card p-3.5 bg-card flex flex-col gap-1">
			<span class="font-mono text-[11px] text-ink-muted">
				{t().course.insights.stepsLabel}
			</span>
			<span class="font-display text-2xl font-bold text-ink tabular-nums">
				{insights.completedStepsCount}
			</span>
		</div>
		<div class="mech-card p-3.5 bg-card flex flex-col gap-1">
			<span class="font-mono text-[11px] text-ink-muted">
				{t().course.insights.checkpointsLabel}
			</span>
			<span class="font-display text-2xl font-bold text-ink tabular-nums">
				{insights.passedCheckpointsCount}
			</span>
		</div>
		<div class="mech-card p-3.5 bg-card flex flex-col gap-1">
			<span class="font-mono text-[11px] text-ink-muted">
				{t().course.insights.hanziLabel}
			</span>
			<span class="font-display text-2xl font-bold text-ink tabular-nums">
				{insights.masteredCharactersCount}
			</span>
		</div>
		<div class="mech-card p-3.5 bg-card flex flex-col gap-1">
			<span class="font-mono text-[11px] text-ink-muted">
				{t().course.insights.reviewsLabel}
			</span>
			<span class="font-display text-2xl font-bold text-ink tabular-nums">
				{insights.totalReviewsCount}
			</span>
		</div>
	</section>

	<div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
		<section class="mech-card p-5 bg-card flex flex-col gap-3">
			<div class="flex flex-col gap-0.5">
				<h2 class="font-display text-base font-bold text-ink">
					{t().course.insights.activityTitle}
				</h2>
				<p class="font-sans text-xs text-ink-muted">
					{t().course.insights.activitySubtitle}
				</p>
			</div>

			<div class="grid grid-cols-7 gap-2 pt-1">
				{#each insights.last14Days as bucket (bucket.dateKey)}
					<div
						class="border border-ink p-2 flex flex-col items-center justify-center gap-0.5 {activityCellClass(bucket.count)}"
						title="{bucket.dateKey}: {bucket.count}"
					>
						<span class="font-mono text-[10px] opacity-80">
							{bucket.dateKey.slice(5)}
						</span>
						<span class="font-mono text-xs font-bold tabular-nums">
							{bucket.count}
						</span>
					</div>
				{/each}
			</div>
		</section>

		<section class="mech-card p-5 bg-card flex flex-col gap-3">
			<div class="flex flex-wrap items-center justify-between gap-2">
				<h2 class="font-display text-base font-bold text-ink">
					{t().course.insights.toneAccuracyTitle}
				</h2>
				{#if insights.discriminationAccuracy !== null}
					<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold tabular-nums">
						{t().course.insights.earAccuracyLabel}: {insights.discriminationAccuracy}%
					</span>
				{/if}
			</div>

			{#if insights.toneStats.every((stat) => stat.attempts === 0)}
				<p class="font-sans text-xs text-ink-muted py-2">
					{t().course.insights.noToneData}
				</p>
			{:else}
				<div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
					{#each insights.toneStats as stat (stat.tone)}
						<div class="border border-ink bg-paper p-3 flex flex-col gap-1">
							<span
								class="data-pill self-start px-2 py-0.5 text-xs font-bold"
								style={toneBadgeStyle(stat.tone)}
							>
								T{stat.tone}
							</span>
							<span class="font-display text-xl font-bold text-ink tabular-nums">
								{stat.attempts > 0 ? `${stat.averageAccuracy}%` : "-"}
							</span>
							<span class="font-mono text-[11px] text-ink-muted tabular-nums">
								{formatCount(i18n.locale, stat.attempts, t().course.insights.attemptLabel, t().course.insights.attemptsLabel)}
							</span>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>

	<section class="mech-card p-5 bg-card flex flex-col gap-3">
		<h2 class="font-display text-base font-bold text-ink">
			{t().course.insights.weakSpotsTitle}
		</h2>

		{#if insights.weakSpots.length === 0}
			<p class="font-sans text-xs text-ink-muted">
				{t().course.insights.weakSpotsEmpty}
			</p>
		{:else}
			<div class="grid grid-cols-1 md:grid-cols-3 gap-3">
				{#each insights.weakSpots as spot (spot.id)}
					<div class="border-[1.5px] border-ink bg-paper/70 p-4 flex flex-col justify-between gap-3">
						<div class="flex flex-col gap-1">
							<h3 class="font-display text-sm font-bold text-ink">
								{i18n.locale === "es" ? spot.labelEs : spot.labelEn}
							</h3>
							<p class="font-sans text-xs text-ink-muted">
								{i18n.locale === "es" ? spot.detailEs : spot.detailEn}
							</p>
						</div>
						<button
							type="button"
							onclick={() => openRecommendation(spot)}
							aria-label="{t().course.insights.practiceNow}: {i18n.locale === 'es' ? spot.labelEs : spot.labelEn}"
							class="mech-btn self-start px-3 py-1.5 font-display text-xs font-bold bg-action text-card cursor-pointer inline-flex items-center gap-1"
						>
							<span>{t().course.insights.practiceNow}</span>
							<span aria-hidden="true">→</span>
						</button>
					</div>
				{/each}
			</div>
		{/if}
	</section>
</div>
