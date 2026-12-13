<script lang="ts">
	import { type Grade, Rating } from "ts-fsrs";
	import { t } from "#lib/i18n/index.svelte";
	import { formatReviewInterval } from "#lib/srs/format-interval";
	import type { RatingPreview } from "#lib/srs/scheduler";

	interface Props {
		previews: RatingPreview[];
		disabled?: boolean | undefined;
		onGrade: (rating: Grade) => void;
	}

	let { previews, disabled = false, onGrade }: Props = $props();

	const labels: Record<Grade, "again" | "hard" | "good" | "easy"> = {
		[Rating.Again]: "again",
		[Rating.Hard]: "hard",
		[Rating.Good]: "good",
		[Rating.Easy]: "easy",
	};

	const colors: Record<Grade, string> = {
		[Rating.Again]: "bg-alert",
		[Rating.Hard]: "bg-tone-2",
		[Rating.Good]: "bg-action",
		[Rating.Easy]: "bg-success",
	};

	function formatInterval(minutes: number): string {
		return formatReviewInterval(minutes, t().srs);
	}
</script>

<section class="grid grid-cols-2 gap-2 md:grid-cols-4">
	{#each previews as preview, i (preview.rating)}
		<button
			type="button"
			class="mech-btn flex flex-col items-center gap-1.5 px-3 py-3 text-card disabled:opacity-40 cursor-pointer {colors[
				preview.rating
			]}"
			disabled={disabled}
			onclick={() => onGrade(preview.rating)}
			aria-label="{i + 1}: {t().srs.ratings[labels[preview.rating]]} ({formatInterval(preview.intervalMinutes)})"
		>
			<div class="flex items-center gap-1.5">
				<span class="inline-flex items-center justify-center w-4 h-4 bg-black/25 text-white font-mono text-[10px] font-bold rounded-xs">
					{i + 1}
				</span>
				<span class="font-display text-sm font-bold">
					{t().srs.ratings[labels[preview.rating]]}
				</span>
			</div>
			<span class="font-mono text-xs tabular-nums opacity-90">{formatInterval(preview.intervalMinutes)}</span>
		</button>
	{/each}
</section>
