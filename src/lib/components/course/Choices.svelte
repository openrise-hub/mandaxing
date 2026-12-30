<script lang="ts">
	import { t } from "#lib/i18n/index.svelte";

	let {
		options,
		correct,
		solved,
		disabled = false,
		oncorrect,
	}: {
		options: string[];
		correct: number;
		solved: boolean;
		disabled?: boolean;
		oncorrect: () => void;
	} = $props();
	let wrong = $state(-1);

	function select(i: number) {
		if (i === correct) oncorrect();
		else wrong = i;
	}
</script>

<div class="grid gap-3 sm:grid-flow-col sm:auto-cols-fr">
	{#each options as option, i}
		<button type="button" class="answer" class:incorrect={!solved && wrong === i} class:correct={solved && i === correct}
			disabled={disabled || solved} onclick={() => select(i)}>
			{option}
		</button>
	{/each}
</div>
<div role="status">
	{#if solved}<p class="text-success font-bold">✓ {t().common.valid}</p>
	{:else if wrong>=0}<p class="text-alert font-bold">{t().common.retry}</p>{/if}
</div>

<style>
	.answer.incorrect {
		border-color: var(--color-alert);
		background: #fff1eb;
		color: var(--color-alert);
	}
	.answer.correct {
		background: var(--color-success);
		border-color: var(--color-ink);
		color: white;
	}
</style>
