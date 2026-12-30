<script lang="ts">
	import { COURSE_UNITS } from "#lib/data/course-units";
	import { t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import CourseInsightsPanel from "./course/CourseInsightsPanel.svelte";
	import Lesson from "./course/Lesson.svelte";
	import LessonList from "./course/LessonList.svelte";
	import UnitCheckpointPanel from "./course/UnitCheckpointPanel.svelte";

	let parts = $derived(appView.route.split("/"));
	let unit = $derived(COURSE_UNITS[Number(parts[1]) - 1]);
	let activity = $derived(Number(parts[2]));
	let allowed = $derived(
		unit &&
			course.available(unit) &&
			(course.isUnitComplete(unit.id) || activity <= course.resume(unit)),
	);
	let progress = $derived(parts[1] === "progress");
	$effect(() => {
		if (course.loaded && parts.length > 1 && !progress && !allowed)
			appView.path();
	});
</script>

<div class="mx-auto max-w-[940px] pb-12">
	{#if course.storageFailed}
		<p class="mb-4 bg-card border-mech p-3 text-alert" role="alert">{t().course.unsaved}</p>
	{/if}
	{#if !course.loaded}
		<p role="status">{t().common.loading}</p>
	{:else if progress}
		<button
			type="button"
			class="back-link"
			onclick={() => appView.path()}
		>
			<span aria-hidden="true">←</span> {t().course.path}
		</button>
		<h1 class="text-4xl mt-3 mb-6">{t().course.progress}</h1>
		<CourseInsightsPanel/>
	{:else if unit && allowed}
		{#key appView.route}
			{#if parts[2] === "quiz"}
				<UnitCheckpointPanel {unit} onClose={() => appView.path()}/>
			{:else}
				<Lesson {unit} {activity}/>
			{/if}
		{/key}
	{:else}
		<LessonList/>
	{/if}
</div>
