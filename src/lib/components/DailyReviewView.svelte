<script lang="ts">
	import { onMount } from "svelte";
	import { type Grade, Rating } from "ts-fsrs";
	import RatingControlBar from "#lib/components/RatingControlBar.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import SRSCard from "#lib/components/SRSCard.svelte";
	import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
	import { WORD_BANKS } from "#lib/data/word-banks";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import { review } from "#lib/state/daily-review.svelte";

	const keyRatings: Record<string, Grade> = {
		Digit1: Rating.Again,
		Digit2: Rating.Hard,
		Digit3: Rating.Good,
		Digit4: Rating.Easy,
	};

	let current = $derived(review.current);
	let previews = $derived(review.previews);
	let activeCategoryLabel = $derived.by(() => {
		if (!review.categoryFilter) return null;
		const found = WORD_BANKS.find((bank) => bank.key === review.categoryFilter);
		if (!found) return null;
		return i18n.locale === "es" ? found.labelEs : found.labelEn;
	});

	function handleKeydown(event: KeyboardEvent): void {
		const target = event.target;
		if (
			target instanceof HTMLInputElement ||
			target instanceof HTMLTextAreaElement ||
			target instanceof HTMLSelectElement
		) {
			return;
		}
		if (event.code === "Space") {
			if (
				target instanceof HTMLButtonElement ||
				target instanceof HTMLAnchorElement
			) {
				return;
			}
			event.preventDefault();
			review.reveal();
			return;
		}
		const rating = keyRatings[event.code];
		if (rating !== undefined && review.revealed) {
			void review.grade(rating);
		}
	}

	onMount(() => {
		void review.init();
	});
</script>

<svelte:window onkeydown={handleKeydown} />

<div class="w-full max-w-5xl mx-auto px-4 py-6 md:py-8 flex flex-col gap-6">
	<SectionHeader title={t().srs.title} subtitle={t().srs.subtitle}>
		{#if activeCategoryLabel}
			<button
				type="button"
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer hover:bg-card"
				onclick={() => void review.clearCategoryFilter()}
			>
				{activeCategoryLabel} × ({t().srs.allCategories})
			</button>
		{/if}
		<span class="data-pill px-2.5 py-1 text-xs font-mono tabular-nums font-bold">
			{t().srs.dueCount}: {review.dueCount}
		</span>
	</SectionHeader>

	<StudyGuideBanner module="review" />

	{#if review.status === "loading"}
		<div
			class="mx-auto flex w-full max-w-xl flex-col gap-4"
			role="status"
			aria-busy="true"
			aria-label={t().common.loading}
		>
			<div class="mech-card flex flex-col items-center gap-4 p-6">
				<div class="h-[4.5rem] w-28 bg-panel border border-ink/15 animate-pulse motion-reduce:animate-none"></div>
				<div class="h-10 w-36 bg-panel border border-ink/15 animate-pulse motion-reduce:animate-none"></div>
			</div>
			<div class="mx-auto h-4 w-56 bg-panel/80 animate-pulse motion-reduce:animate-none"></div>
		</div>
	{:else if review.status === "offline"}
		<p class="mech-card p-4 text-sm font-sans">{t().common.offline}</p>
	{:else if current}
		<div class="mx-auto flex w-full max-w-xl flex-col gap-4">
			<SRSCard
				view={current}
				revealed={review.revealed}
				playing={review.playing}
				audioUnavailable={review.audioUnavailable}
				onReveal={() => review.reveal()}
				onPlayAudio={() => void review.playAudio()}
			/>
			{#if review.revealed}
				<RatingControlBar
					{previews}
					disabled={review.submitting}
					onGrade={(rating) => void review.grade(rating)}
				/>
			{/if}
			<p class="text-center text-xs text-ink-muted font-mono">{t().srs.shortcutsHint}</p>
		</div>
	{:else}
		<div class="mech-card p-6 text-center flex flex-col items-center gap-3 max-w-md mx-auto">
			<p class="text-sm text-ink-muted">{t().srs.emptyState}</p>
			<button
				type="button"
				onclick={() => appView.set("course")}
				class="mech-btn bg-action text-card px-4 py-2 font-display text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
			>
				<span>{t().srs.openCourseCta}</span>
				<span aria-hidden="true">→</span>
			</button>
		</div>
	{/if}
</div>
