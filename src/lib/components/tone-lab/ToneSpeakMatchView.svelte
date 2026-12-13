<script lang="ts">
	import ControlPanel from "#lib/components/ControlPanel.svelte";
	import PitchCanvas from "#lib/components/PitchCanvas.svelte";
	import SectionHeader from "#lib/components/SectionHeader.svelte";
	import StimulusCard from "#lib/components/StimulusCard.svelte";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { lab } from "#lib/state/tone-lab.svelte";

	interface Props {
		onBack: () => void;
	}

	let { onBack }: Props = $props();

	const toneKeys = {
		0: "neutral",
		1: "tone1",
		2: "tone2",
		3: "tone3",
		4: "tone4",
	} as const;

	let current = $derived(lab.currentStimulus);
	let busy = $derived(lab.status === "loading" || lab.status === "evaluating");
	let canUse = $derived(
		Boolean(current) && !lab.currentUnavailable && lab.status !== "offline",
	);
	let micError = $derived<"denied" | "unavailable" | null>(
		lab.status === "mic-denied"
			? "denied"
			: lab.status === "mic-unavailable"
				? "unavailable"
				: null,
	);

	let translation = $derived.by(() => {
		if (!current) return "";
		if (current.en === "" && current.tones.length === 1) {
			const key = toneKeys[(current.tones[0] ?? 0) as keyof typeof toneKeys];
			const tone = t().toneLab.tones[key];
			return `${tone.name}: ${tone.description}`;
		}
		return i18n.locale === "es" ? current.es : current.en;
	});
</script>

<SectionHeader
	title={t().toneLab.speakAndMatch}
	subtitle={t().toneLab.speakAndMatchDesc}
	backLabel={t().toneLab.backToDictionary}
	{onBack}
/>

<div class="grid items-start gap-6 lg:grid-cols-2">
	<div class="flex flex-col gap-4">
		<StimulusCard
			pinyin={current?.pinyin ?? ""}
			hanzi={current?.hanzi}
			{translation}
			tones={current?.tones ?? []}
			label={current?.label}
		/>
		<div class="flex items-center gap-2">
			<button
				type="button"
				class="mech-btn px-4 py-1.5 text-sm font-display font-bold cursor-pointer"
				onclick={() => lab.setIndex(-1)}
			>
				{t().common.previous}
			</button>
			<button
				type="button"
				class="mech-btn px-4 py-1.5 text-sm font-display font-bold cursor-pointer"
				onclick={() => lab.setIndex(1)}
			>
				{t().common.next}
			</button>
		</div>
		<ControlPanel
			{busy}
			recording={lab.status === "recording"}
			{canUse}
			unavailable={lab.currentUnavailable}
			offline={lab.status === "offline"}
			{micError}
			onListen={() => void lab.play()}
			onRecord={() => void lab.startRecording()}
			onStop={() => void lab.stopRecording()}
			result={lab.result}
		/>
	</div>

	<div class="flex flex-col gap-4 lg:sticky lg:top-6">
		{#if lab.currentUnavailable || lab.status === "offline"}
			<p class="mech-card p-4 text-sm">
				{lab.currentUnavailable ? t().common.audioUnavailable : t().common.offline}
			</p>
		{:else}
			<PitchCanvas
				reference={lab.reference}
				user={lab.user}
				highlightTones={current?.tones ?? []}
			/>
		{/if}
	</div>
</div>
