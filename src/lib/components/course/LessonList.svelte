<script lang="ts">
	import { onMount, tick } from "svelte";
	import { COURSE_UNITS } from "#lib/data/course-units";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { course } from "#lib/state/course.svelte";
	import TonePrint from "./TonePrint.svelte";

	let c = $derived(t().course);
	let spanish = $derived(i18n.locale === "es");
	let current = $state<HTMLButtonElement>();
	let labels = $derived([c.basics, c.tones, c.vocabulary, c.hanzi, c.sentences, c.reader]);
	onMount(() => {
		void tick().then(() => {
			if (
				current &&
				course.completedLessons > 0 &&
				current.getBoundingClientRect().bottom > window.innerHeight
			)
				current.scrollIntoView({ block: "center" });
		});
	});
</script>

<nav class="flex justify-between items-center -mt-3 mb-3 sm:mb-5">
	<button
		type="button"
		class="back-link"
		onclick={() => appView.back()}
	>
		<span aria-hidden="true">←</span> {t().settings.back}
	</button>
	<button
		type="button"
		class="back-link"
		onclick={() => appView.progress()}
	>
		{c.progress}
	</button>
</nav>
<div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b-[3px] pb-4 sm:ml-10">
	<h1 class="flex items-center gap-3 text-4xl sm:text-[3.5rem] font-black tracking-[-.05em]">
		<span class="sun" aria-hidden="true"></span>{t().dashboard.studyPathTitle}
	</h1>
	<p class="font-display font-bold text-sm sm:text-lg">{course.completedLessons} {c.of} {course.lessonCount} {c.finished}</p>
</div>
<ol class="mt-5 sm:mt-7">
	{#each COURSE_UNITS as unit (unit.id)}
		{@const done = course.isUnitComplete(unit.id)}
		{@const active = !done && course.available(unit)}
		{@const part = course.resume(unit)}
		<li aria-current={active ? "location":undefined} class="relative pl-10 sm:pl-[74px] pb-5 sm:pb-7" class:active>
			<span class="number" class:done aria-hidden="true">{done ? "✓":unit.order}</span>
			<div class="entry">
				<div class="flex-1">
					<p class="font-display uppercase tracking-wide font-bold text-xs sm:text-sm" class:text-tone-2-strong={!done} class:text-success={done}>
						{c.lesson} {unit.order}{#if active} <span class="px-1">•</span> {c.here}{:else if done} · {c.completed}{/if}
					</p>
					<h2 class="tracking-tight mt-1 leading-[1.1] {active ? 'text-2xl sm:text-4xl':'text-lg sm:text-[1.4rem]'}">{spanish ? unit.titleEs:unit.titleEn}</h2>
					{#if active}
						<p class="mt-3 text-[.94rem] sm:text-lg leading-snug text-pretty">{spanish ? unit.goalEs:unit.goalEn}</p>
						{#if part>1}<p class="text-sm text-ink-muted mt-3">{part} {c.of} {labels.length} · {labels[part - 1]}</p>{/if}
						<button
							type="button"
							bind:this={current}
							class="primary mt-5"
							onclick={() => appView.lesson(unit.order, part)}
						>
							{part>1 ? c.resume:c.start} {unit.order} <span aria-hidden="true">→</span>
						</button>
					{/if}
				</div>
				{#if active}
					<div class="hidden sm:block w-[35%]"><TonePrint {unit} /></div>
				{:else if done}
					<div class="flex flex-wrap items-center gap-x-4">
						<button
							type="button"
							class="back-link"
							onclick={() => appView.lesson(unit.order, 1)}
						>
							{c.again}
						</button>
						<button
							type="button"
							class="back-link"
							onclick={() => appView.lesson(unit.order,"quiz")}
						>
							{c.review}
						</button>
					</div>
				{:else}
					<p class="inline-flex items-center gap-2 text-ink-muted text-xs sm:text-sm font-medium">
						<svg width="17" height="19" viewBox="0 0 18 20" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 8V6a4 4 0 0 1 8 0v2" /><rect x="2.5" y="8" width="13" height="10" rx="1.5" /></svg>
						{c.unlock.replace("{n}", String(unit.order-1))}
					</p>
				{/if}
			</div>
		</li>
	{/each}
</ol>

<style>
	.sun {
		width: 1.5em;
		height: 0.85em;
		border-radius: 2em 2em 0 0;
		background: linear-gradient(
			#f59e0b 0 40%,
			transparent 40% 45%,
			#ea580c 45% 60%,
			transparent 60% 65%,
			#dc2626 65% 80%,
			transparent 80% 85%,
			#7f1d1d 85%
		);
	}
	li {
		--size: 30px;
		--top: 14px;
	}
	li:not(:last-child)::before {
		content: "";
		position: absolute;
		left: calc(var(--size) / 2 - 1px);
		top: calc(var(--top) + 4px);
		height: 100%;
		width: 2px;
		background: var(--color-ink);
	}
	.number {
		position: absolute;
		left: 0;
		top: var(--top);
		display: grid;
		place-items: center;
		width: var(--size);
		height: var(--size);
		border-radius: 50%;
		background: var(--color-paper);
		border: 2px solid;
		font: 700 1rem var(--font-display);
	}
	.active .number {
		background: var(--color-tone-1);
	}
	.number.done {
		background: var(--color-success);
		color: white;
		border-color: var(--color-ink);
	}
	.entry {
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
		background: #fffaf4;
		border: 1.5px solid var(--color-ink);
		box-shadow: 2px 2px var(--color-ink);
		padding: 1rem;
	}
	.active .entry {
		background: white;
		border: 2px solid;
		box-shadow: 5px 5px var(--color-ink);
		padding: 1.25rem;
	}
	@media (min-width: 640px) {
		li {
			--size: 48px;
			--top: 20px;
		}
		.active {
			--top: 24px;
			padding-bottom: 2.25rem;
		}
		.number {
			font-size: 1.4rem;
			border-width: 2.5px;
		}
		.entry {
			flex-direction: row;
			align-items: center;
			padding: 1.1rem 1.5rem;
			gap: 1.5rem;
			box-shadow: 3px 3px var(--color-ink);
		}
		.active .entry {
			padding: 1.75rem;
			box-shadow: 7px 7px var(--color-ink);
		}
	}
</style>
