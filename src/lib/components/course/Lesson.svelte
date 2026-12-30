<script lang="ts">
	import { lessonContent } from "#lib/course/lessons";
	import { COURSE_STEP_KINDS, type CourseUnit } from "#lib/data/course-units";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import Assembly from "./Assembly.svelte";
	import Introduction from "./Introduction.svelte";
	import Listening from "./Listening.svelte";
	import Reading from "./Reading.svelte";
	import Vocabulary from "./Vocabulary.svelte";
	import Writing from "./Writing.svelte";

	let { unit, activity }: { unit: CourseUnit; activity: number } = $props();
	let content = $derived(lessonContent(unit));
	let c = $derived(t().course);
	let kind = $derived(COURSE_STEP_KINDS[activity - 1]);
	let finished = $state(false);
	let reviewing = $derived(
		kind &&
			course.isStepComplete(unit.id, kind) &&
			!course.isUnitComplete(unit.id),
	);

	function finish() {
		if (!kind || finished) return;
		finished = true;
		void course.markStepComplete(unit.id, kind);
	}

	function advance() {
		finish();
		if (kind === "reader") appView.path();
		else appView.lesson(unit.order, activity + 1, true);
	}
</script>

<div class="max-w-[820px] mx-auto">
	<div class="flex flex-wrap items-center gap-x-4 justify-between -mt-3 mb-3">
		<button
			type="button"
			class="back-link"
			onclick={() => appView.path()}
		>
			<span aria-hidden="true">←</span>{c.path}
		</button>
		<span class="font-mono font-medium">{activity} {c.of} {COURSE_STEP_KINDS.length}</span>
	</div>
	<div class="mech-card">
		<div class="p-5 sm:px-8 sm:py-6 bg-[#fffaf4]">
			<p class="font-display font-bold uppercase tracking-wide text-tone-2-strong text-sm mb-1">{c.lesson} {unit.order}</p>
			<h1 class="text-xl sm:text-2xl tracking-tight">{i18n.locale === "es"?unit.titleEs:unit.titleEn}</h1>
		</div>
		<div class="flex gap-1 border-y border-ink bg-ink" aria-hidden="true">
			{#each COURSE_STEP_KINDS as segment, index (segment)}
				<span class="h-1.5 flex-1 {index<activity ? 'bg-tone-1':'bg-panel'}"></span>
			{/each}
		</div>
		<div class="activity p-5 sm:p-8">
			{#if kind === "grammar"}
				<Introduction {unit} {content} />
			{:else if kind === "tones"}
				<Listening syllable={content.syllable} {finish} />
			{:else if kind === "vocabulary"}
				<Vocabulary words={content.words} {finish} />
			{:else if kind === "hanzi"}
				<Writing characters={unit.targetCharacters.slice(0, 2)} {finish} />
			{:else if kind === "sentences"}
				<Assembly sentences={content.sentences} {finish} />
			{:else if kind === "reader"}
				<Reading passage={content.passage} {finish} />
			{/if}
		</div>
		{#if finished && kind === "reader"}
			<div role="status" class="border-t border-ink px-5 sm:px-8 py-5 bg-[#edf7e9]">
				<h2 class="text-xl text-success">{c.complete.replace("{n}", String(unit.order))}</h2>
				{#if course.completedLessons === course.lessonCount}
					<p>{c.allDone}</p>
				{:else if course.nextRecommendedStep.unit.order === unit.order + 1}
					<p>{c.unlocked.replace("{n}", String(unit.order + 1))}</p>
				{/if}
			</div>
		{/if}
		<footer class="flex flex-wrap justify-between items-center gap-3 border-t border-ink/25 px-5 sm:px-8 py-4">
			{#if activity>1}
				<button
					type="button"
					class="back-link"
					onclick={() => appView.lesson(unit.order, activity-1, true)}
				>
					<span aria-hidden="true">←</span>{t().common.previous}
				</button>
			{:else if !course.storageFailed}
				<p class="text-ink-muted text-sm">{c.saved}</p>
			{/if}
			{#if activity === 1 || finished || reviewing}
				<button type="button" class="primary ml-auto" onclick={advance}>{kind === "reader" ? t().dashboard.studyPathTitle : t().common.next} <span aria-hidden="true">→</span></button>
			{/if}
		</footer>
	</div>
</div>
