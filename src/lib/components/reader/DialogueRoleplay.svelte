<script lang="ts">
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { onDestroy } from "svelte";
	import { AudioPlayer } from "#lib/audio/reference-audio";
	import dialoguesData from "#lib/data/dialogues.json";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import type {
		DialogueOption,
		DialogueScene,
		DialogueTurn,
	} from "#lib/types/catalogs";

	const scenes = dialoguesData as DialogueScene[];
	const player = new AudioPlayer();

	let currentSceneIndex = $state(0);
	let speed = $state<0.75 | 1.0>(1.0);
	let showPinyin = $state(true);
	let chosenOptions = $state<Record<string, DialogueOption>>({});
	let wrongOptionId = $state<string | null>(null);
	let playingId = $state<string | null>(null);
	let audioUnavailable = $state(false);

	let scene = $derived(scenes[currentSceneIndex] as DialogueScene);

	let unlockedTurnCount = $derived.by(() => {
		let count = 0;
		for (const turn of scene.turns) {
			count += 1;
			if (turn.speaker === "B" && !chosenOptions[turn.id]) {
				break;
			}
		}
		return count;
	});

	let visibleTurns = $derived(scene.turns.slice(0, unlockedTurnCount));

	let sceneCompleted = $derived(
		scene.turns
			.filter((turn) => turn.speaker === "B")
			.every((turn) => Boolean(chosenOptions[turn.id])),
	);

	onDestroy(() => {
		player.stop();
	});

	function selectScene(index: number): void {
		player.stop();
		currentSceneIndex = index;
		chosenOptions = {};
		wrongOptionId = null;
		playingId = null;
		audioUnavailable = false;
	}

	function restartScene(): void {
		selectScene(currentSceneIndex);
	}

	function handleSpeedChange(values: string[]): void {
		const next = values[0];
		if (next === "0.75") speed = 0.75;
		else if (next === "1") speed = 1.0;
	}

	async function playTurnAudio(
		id: string,
		syllables: readonly string[] | undefined,
		tones: readonly number[] | undefined,
	): Promise<void> {
		if (!syllables || syllables.length === 0) return;
		playingId = id;
		audioUnavailable = false;
		try {
			await player.play(
				syllables.map((syllable, idx) => ({
					syllable,
					tone: tones?.[idx] ?? 0,
				})),
				{ playbackRate: speed },
			);
		} catch {
			audioUnavailable = true;
		} finally {
			playingId = null;
		}
	}

	function pickOption(turn: DialogueTurn, option: DialogueOption): void {
		if (!option.appropriate) {
			wrongOptionId = option.id;
			void playTurnAudio(option.id, option.syllables, option.tones);
			return;
		}
		wrongOptionId = null;
		chosenOptions = { ...chosenOptions, [turn.id]: option };
		void playTurnAudio(option.id, option.syllables, option.tones);
	}
</script>

<div class="flex flex-col gap-5">
	<fieldset class="flex flex-wrap items-center gap-1.5 border-0 p-0 m-0" aria-label={t().reader.roleplayTab}>
		{#each scenes as item, idx (item.id)}
			{@const isActive = item.id === scene.id}
			<button
				type="button"
				onclick={() => selectScene(idx)}
				aria-pressed={isActive}
				class="data-pill px-2.5 py-1 text-xs font-mono font-bold cursor-pointer transition-colors {isActive
					? 'bg-card text-ink shadow-[2px_2px_0_0_var(--color-ink)]'
					: 'bg-panel text-ink-muted hover:text-ink'}"
			>
				{String(idx + 1).padStart(2, "0")} · {item.titleHanzi}
			</button>
		{/each}
	</fieldset>

	<div class="mech-card p-3 flex flex-wrap items-center justify-between gap-3 bg-panel">
		<div class="flex items-center gap-2">
			<span class="font-display text-xs font-bold text-ink-muted mr-1">
				{t().reader.speed}:
			</span>
			<ToggleGroup
				deselectable={false}
				value={[String(speed)]}
				onValueChange={handleSpeedChange}
				aria-label={t().reader.speed}
				class="inline-flex items-center gap-2"
			>
				<Toggle
					value="0.75"
					class="data-pill px-2.5 py-1 text-xs font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
				>
					0.75x
				</Toggle>
				<Toggle
					value="1"
					class="data-pill px-2.5 py-1 text-xs font-bold cursor-pointer data-pressed:bg-card data-pressed:text-ink data-pressed:shadow-[2px_2px_0px_#1E1B18]"
				>
					1.0x
				</Toggle>
			</ToggleGroup>
		</div>

		<div class="flex items-center gap-2">
			{#if audioUnavailable}
				<span role="status" aria-live="polite" class="data-pill bg-alert px-2 py-1 text-xs font-bold text-card">
					{t().common.audioUnavailable}
				</span>
			{/if}
			<Toggle
				pressed={showPinyin}
				onPressedChange={(next) => {
					showPinyin = next;
				}}
				class="mech-btn px-3 py-1 font-mono text-xs font-bold cursor-pointer data-pressed:bg-card"
			>
				{showPinyin ? t().reader.hidePinyin : t().reader.showPinyin}
			</Toggle>
		</div>
	</div>

	<article class="mech-card p-5 md:p-6 bg-card flex flex-col gap-4">
		<div class="flex flex-wrap items-center justify-between gap-2 border-b border-ink/15 pb-3">
			<div>
				<h2 class="font-display text-lg font-bold text-ink">
					{scene.titleHanzi} · {i18n.current === "es" ? scene.titleEs : scene.titleEn}
				</h2>
				<p class="font-sans text-xs text-ink-muted">
					{t().reader.roleplaySubtitle}
				</p>
			</div>
			<span class="data-pill px-2 py-0.5 text-xs font-mono font-bold bg-paper text-ink">
				{scene.level}
			</span>
		</div>

		<div class="flex flex-col gap-3">
			{#each visibleTurns as turn (turn.id)}
				{#if turn.speaker === "A"}
					<div class="self-start max-w-xl mech-card p-4 bg-paper flex flex-col gap-1.5">
						<div class="flex items-center justify-between gap-3">
							<span class="font-mono text-[11px] font-bold uppercase text-ink-muted">
								{i18n.current === "es" ? scene.speakerAEs : scene.speakerAEn}
							</span>
							<button
								type="button"
								disabled={playingId === turn.id}
								onclick={() => void playTurnAudio(turn.id, turn.syllables, turn.tones)}
								aria-label="{t().reader.roleplayReplay}: {turn.hanzi}"
								class="mech-btn min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer disabled:opacity-40"
							>
								{playingId === turn.id ? "…" : `▶ ${t().reader.roleplayReplay}`}
							</button>
						</div>
						<p class="font-hanzi text-2xl font-bold text-ink">
							{turn.hanzi}
						</p>
						{#if showPinyin && turn.pinyin}
							<p class="font-mono text-xs font-bold text-tone-2-strong">
								{turn.pinyin}
							</p>
							<p class="font-sans text-xs text-ink-muted">
								{i18n.current === "es" ? turn.es : turn.en}
							</p>
						{/if}
					</div>
				{:else}
					{@const chosen = chosenOptions[turn.id]}
					{#if chosen}
						<div class="self-end max-w-xl mech-card p-4 bg-card flex flex-col gap-1.5">
							<div class="flex items-center justify-between gap-3">
								<span class="font-mono text-[11px] font-bold uppercase text-success">
									{i18n.current === "es" ? scene.speakerBEs : scene.speakerBEn} · {t().reader.roleplayNatural}
								</span>
								<button
									type="button"
									disabled={playingId === chosen.id}
									onclick={() => void playTurnAudio(chosen.id, chosen.syllables, chosen.tones)}
									aria-label="{t().reader.roleplayReplay}: {chosen.hanzi}"
									class="mech-btn min-h-7 px-2.5 py-1 text-xs font-mono font-bold cursor-pointer disabled:opacity-40"
								>
									{playingId === chosen.id ? "…" : `▶ ${t().reader.roleplayReplay}`}
								</button>
							</div>
							<p class="font-hanzi text-2xl font-bold text-ink">
								{chosen.hanzi}
							</p>
							{#if showPinyin}
								<p class="font-mono text-xs font-bold text-tone-2-strong">
									{chosen.pinyin}
								</p>
								<p class="font-sans text-xs text-ink-muted">
									{i18n.current === "es" ? chosen.es : chosen.en}
								</p>
							{/if}
						</div>
					{:else if turn.options}
						<div class="mech-card p-4 bg-panel/70 flex flex-col gap-3">
							<div class="flex flex-col gap-0.5">
								<span class="font-mono text-[11px] font-bold uppercase text-action">
									{t().reader.roleplayChooseReply}
								</span>
								<p class="font-display text-sm font-bold text-ink">
									{i18n.current === "es" ? turn.promptEs : turn.promptEn}
								</p>
							</div>

							<div class="flex flex-col gap-2">
								{#each turn.options as opt (opt.id)}
									{@const isWrong = wrongOptionId === opt.id}
									<button
										type="button"
										onclick={() => pickOption(turn, opt)}
										class="mech-btn p-3 text-left flex flex-col gap-1 cursor-pointer {isWrong
											? 'bg-alert text-card'
											: 'bg-card text-ink hover:bg-paper'}"
									>
										<span class="font-hanzi text-xl font-bold">
											{opt.hanzi}
										</span>
										{#if showPinyin}
											<span class="font-mono text-xs opacity-85">
												{opt.pinyin}
											</span>
										{/if}
										<span class="font-sans text-xs opacity-85">
											{i18n.current === "es" ? opt.es : opt.en}
										</span>
									</button>
								{/each}
							</div>

							{#if wrongOptionId}
								<span role="status" aria-live="polite" class="font-mono text-xs font-bold text-alert">
									{t().reader.roleplayOffTopic}
								</span>
							{/if}
						</div>
					{/if}
				{/if}
			{/each}
		</div>

		{#if sceneCompleted}
			<div class="mech-card p-4 bg-paper flex flex-wrap items-center justify-between gap-3">
				<span class="data-pill px-2.5 py-1 text-xs font-mono font-bold bg-success text-card">
					{t().reader.roleplayComplete}
				</span>
				<div class="flex items-center gap-2">
					<button
						type="button"
						onclick={restartScene}
						class="mech-btn px-3 py-1.5 font-display text-xs font-bold bg-card text-ink cursor-pointer"
					>
						{t().reader.roleplayRestart}
					</button>
					{#if currentSceneIndex < scenes.length - 1}
						<button
							type="button"
							onclick={() => selectScene(currentSceneIndex + 1)}
							class="mech-btn px-3.5 py-1.5 font-display text-xs font-bold bg-action text-card cursor-pointer"
						>
							{t().reader.roleplayNextScene} →
						</button>
					{/if}
				</div>
			</div>
		{/if}
	</article>
</div>
