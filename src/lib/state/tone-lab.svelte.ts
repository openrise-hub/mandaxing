import { getAudioContext, resumeAudioContext } from "#lib/audio/audio-context";
import {
	AudioUnavailableError,
	fetchAudioBuffer,
} from "#lib/audio/cdn-resolver";
import {
	MicPitchTracker,
	MicrophoneUnavailableError,
} from "#lib/audio/pitch-tracker";
import {
	AudioPlayer,
	extractReferenceContour,
} from "#lib/audio/reference-audio";
import type { ContourPoint } from "#lib/audio/yin";
import bank01 from "#lib/data/bank-01-pronouns.json";
import isolatedTones from "#lib/data/isolated-tones.json";
import minimalPairs from "#lib/data/minimal-pairs.json";
import tonePairs from "#lib/data/tone-pairs.json";
import { db } from "#lib/db/database";
import { evaluateContour, type ScoreResult } from "#lib/dsp/scoring";
import { course } from "#lib/state/course.svelte";
import type {
	IsolatedToneItem,
	MinimalPairItem,
	TonePairItem,
	WordBankItem,
} from "#lib/types/catalogs";

export type LabMode = "single" | "pairs" | "minimal";
export type LabStatus =
	| "idle"
	| "loading"
	| "playing"
	| "recording"
	| "evaluating"
	| "unavailable"
	| "offline"
	| "mic-denied"
	| "mic-unavailable";
export type BlindFeedback = "idle" | "correct" | "incorrect";

const MAX_RECORDED_POINTS = 1500;

export interface Stimulus {
	id: string;
	pinyin: string;
	hanzi: string;
	en: string;
	es: string;
	tones: number[];
	label?: string;
	itemA?: MinimalPairItem["itemA"];
	itemB?: MinimalPairItem["itemB"];
	syllables: Array<{ syllable: string; tone: number }>;
}

function buildSingleStimuli(): Stimulus[] {
	return (isolatedTones as IsolatedToneItem[]).flatMap((item) =>
		item.tones.map((variant) => ({
			id: `${item.id}-${variant.tone}`,
			pinyin: variant.pinyin,
			hanzi: "",
			en: "",
			es: "",
			tones: [variant.tone],
			syllables: [{ syllable: item.syllable, tone: variant.tone }],
		})),
	);
}

function buildPairStimuli(): Stimulus[] {
	return (tonePairs as TonePairItem[]).map((pair, index) => ({
		id: `pair-${pair.pair}-${index}`,
		pinyin: pair.pinyin,
		hanzi: pair.hanzi,
		en: pair.en,
		es: pair.es,
		tones: pair.tones,
		label: pair.pair,
		syllables: pair.syllables.map((syllable, idx) => ({
			syllable,
			tone: pair.tones[idx] ?? 0,
		})),
	}));
}

function buildMinimalStimuli(): Stimulus[] {
	return (minimalPairs as MinimalPairItem[]).map((item) => ({
		id: item.id,
		pinyin: `${item.itemA.pinyin} / ${item.itemB.pinyin}`,
		hanzi: `${item.itemA.hanzi} / ${item.itemB.hanzi}`,
		en: `${item.itemA.en} / ${item.itemB.en}`,
		es: `${item.itemA.es} / ${item.itemB.es}`,
		tones: [item.itemA.tone, item.itemB.tone],
		label: item.contrast,
		itemA: item.itemA,
		itemB: item.itemB,
		syllables: [
			{ syllable: item.itemA.syllable, tone: item.itemA.tone },
			{ syllable: item.itemB.syllable, tone: item.itemB.tone },
		],
	}));
}

function buildWordStimulus(item: WordBankItem): Stimulus {
	return {
		id: item.id,
		pinyin: item.pinyin,
		hanzi: item.characters,
		en: item.en,
		es: item.es,
		tones: item.tones,
		syllables: item.syllables.map((syllable, index) => ({
			syllable,
			tone: item.tones[index] ?? 0,
		})),
	};
}

function classifyMicError(error: unknown): "mic-denied" | "mic-unavailable" {
	if (error instanceof MicrophoneUnavailableError) {
		return "mic-unavailable";
	}
	if (error instanceof DOMException) {
		if (
			error.name === "NotAllowedError" ||
			error.name === "PermissionDeniedError" ||
			error.name === "SecurityError"
		) {
			return "mic-denied";
		}
	}
	return "mic-unavailable";
}

class ToneLab {
	mode = $state<LabMode>("single");
	status = $state<LabStatus>("idle");
	index = $state(0);
	override = $state<Stimulus | null>(null);
	reference = $state<ContourPoint[]>([]);
	user = $state<ContourPoint[]>([]);
	result = $state<ScoreResult | null>(null);
	minimalTarget = $state<"A" | "B">("A");
	minimalAnswered = $state<"A" | "B" | null>(null);
	blindTarget = $state<Stimulus | null>(null);
	blindFeedback = $state<BlindFeedback>("idle");
	unavailableIds = $state<string[]>([]);
	readonly wordItems = bank01 as WordBankItem[];

	private singleList = buildSingleStimuli();
	private pairList = buildPairStimuli();
	private minimalList = buildMinimalStimuli();
	private referenceBuffers: AudioBuffer[] | null = null;
	private tracker: MicPitchTracker | null = null;
	private player = new AudioPlayer();
	private requestToken = 0;
	private promptStartedAt = 0;
	private sessionDiscriminationWins = 0;

	get list(): Stimulus[] {
		if (this.mode === "single") return this.singleList;
		if (this.mode === "pairs") return this.pairList;
		return this.minimalList;
	}

	get stimuli(): Stimulus[] {
		return this.list;
	}

	get currentStimulus(): Stimulus | undefined {
		return this.override ?? this.list[this.index];
	}

	get currentUnavailable(): boolean {
		const stimulus = this.currentStimulus;
		return (
			this.status === "unavailable" ||
			(!!stimulus && this.unavailableIds.includes(stimulus.id))
		);
	}

	teardown(): void {
		this.requestToken += 1;
		this.tracker?.stop();
		this.player.stop();
		if (
			this.status === "recording" ||
			this.status === "playing" ||
			this.status === "loading"
		) {
			this.status = "idle";
		}
	}

	setMode(mode: LabMode): void {
		if (this.mode === mode) return;
		this.mode = mode;
		this.index = 0;
		this.override = null;
		this.resetAttempt();
	}

	setIndex(delta: number): void {
		const list = this.list;
		if (list.length === 0) return;
		this.index = (this.index + delta + list.length) % list.length;
		this.override = null;
		this.resetAttempt();
	}

	selectWord(item: WordBankItem): void {
		this.override = buildWordStimulus(item);
		this.resetAttempt();
	}

	selectStimulusById(id: string): void {
		const targetIndex = this.list.findIndex((s) => s.id === id);
		if (targetIndex >= 0) {
			this.index = targetIndex;
			this.override = null;
			this.resetAttempt();
		}
	}

	private resetAttempt(): void {
		this.teardown();
		this.status = "idle";
		this.reference = [];
		this.user = [];
		this.result = null;
		this.referenceBuffers = null;
		this.minimalAnswered = null;
	}

	private recordUnavailable(id: string): void {
		if (!this.unavailableIds.includes(id)) {
			this.unavailableIds = [...this.unavailableIds, id];
		}
	}

	private handleAudioFailure(error: unknown, stimulusId: string): void {
		if (error instanceof AudioUnavailableError) {
			this.recordUnavailable(stimulusId);
			this.status = "unavailable";
		} else {
			this.status = "offline";
		}
	}

	private async ensureReference(
		stimulus: Stimulus,
		token: number,
	): Promise<boolean> {
		if (this.referenceBuffers) return true;
		if (this.unavailableIds.includes(stimulus.id)) {
			this.status = "unavailable";
			return false;
		}
		this.status = "loading";
		try {
			const context = getAudioContext();
			const buffers = await Promise.all(
				stimulus.syllables.map(({ syllable, tone }) =>
					fetchAudioBuffer(context, syllable, tone),
				),
			);
			if (token !== this.requestToken) return false;
			this.referenceBuffers = buffers;
			this.reference = extractReferenceContour(buffers);
			this.status = "idle";
			return true;
		} catch (error) {
			if (token !== this.requestToken) return false;
			this.handleAudioFailure(error, stimulus.id);
			return false;
		}
	}

	async play(): Promise<void> {
		const stimulus = this.currentStimulus;
		if (!stimulus || this.status === "recording") return;
		this.player.stop();
		const token = ++this.requestToken;
		if (!(await this.ensureReference(stimulus, token))) return;
		if (!this.referenceBuffers || token !== this.requestToken) return;
		await resumeAudioContext();
		if (token !== this.requestToken) return;
		this.status = "playing";
		await this.player.playBuffers(this.referenceBuffers);
		if (token === this.requestToken && this.status === "playing") {
			this.status = "idle";
		}
	}

	async playSyllable(syllable: string, tone: number): Promise<void> {
		if (this.status === "recording") return;
		this.player.stop();
		const token = ++this.requestToken;
		this.status = "loading";
		try {
			const context = getAudioContext();
			const buffer = await fetchAudioBuffer(context, syllable, tone);
			if (token !== this.requestToken) return;
			await resumeAudioContext();
			if (token !== this.requestToken) return;
			this.status = "playing";
			await this.player.playBuffers([buffer]);
			if (token === this.requestToken && this.status === "playing") {
				this.status = "idle";
			}
		} catch (error) {
			if (token !== this.requestToken) return;
			this.handleAudioFailure(error, `syl_${syllable}-${tone}`);
		}
	}

	async startRecording(): Promise<void> {
		const stimulus = this.currentStimulus;
		if (!stimulus || this.status === "recording") return;
		this.player.stop();
		const token = ++this.requestToken;
		if (!(await this.ensureReference(stimulus, token))) return;
		if (token !== this.requestToken) return;
		this.user = [];
		this.result = null;
		const startedAt = performance.now();
		this.tracker ??= new MicPitchTracker();
		try {
			await this.tracker.start(
				(frame) => {
					if (token !== this.requestToken) return;
					if (frame.frequency > 0 && this.user.length < MAX_RECORDED_POINTS) {
						this.user.push({
							timeMs: frame.timestamp - startedAt,
							frequency: frame.frequency,
						});
					}
				},
				() => {
					if (token === this.requestToken) {
						this.status = "mic-unavailable";
					}
				},
			);
			if (token !== this.requestToken) {
				this.tracker.stop();
				return;
			}
			this.status = "recording";
		} catch (error) {
			if (token !== this.requestToken) return;
			this.status = classifyMicError(error);
		}
	}

	async stopRecording(): Promise<void> {
		if (this.status !== "recording") return;
		this.tracker?.stop();
		this.status = "evaluating";
		this.result = evaluateContour(this.user, this.reference);
		this.status = "idle";
		await this.persistCalibration();
		if (this.result?.passed && course.activeStep?.step === "tones") {
			await course.markStepComplete(course.activeStep.unitId, "tones");
		}
	}

	async playMinimalPrompt(): Promise<void> {
		const item = (minimalPairs as MinimalPairItem[])[this.index];
		if (!item) return;
		this.player.stop();
		const token = ++this.requestToken;
		this.minimalTarget = Math.random() < 0.5 ? "A" : "B";
		this.minimalAnswered = null;
		const chosen = this.minimalTarget === "A" ? item.itemA : item.itemB;
		this.status = "loading";
		try {
			const context = getAudioContext();
			const buffer = await fetchAudioBuffer(
				context,
				chosen.syllable,
				chosen.tone,
			);
			if (token !== this.requestToken) return;
			await resumeAudioContext();
			if (token !== this.requestToken) return;
			this.status = "playing";
			this.promptStartedAt = performance.now();
			await this.player.playBuffers([buffer]);
			if (token === this.requestToken && this.status === "playing") {
				this.status = "idle";
			}
		} catch (error) {
			if (token !== this.requestToken) return;
			this.handleAudioFailure(error, item.id);
		}
	}

	async answerMinimal(choice: "A" | "B"): Promise<void> {
		if (this.minimalAnswered) return;
		this.minimalAnswered = choice;
		const item = (minimalPairs as MinimalPairItem[])[this.index];
		if (!item) return;
		const played = this.minimalTarget === "A" ? item.itemA : item.itemB;
		const selected = choice === "A" ? item.itemA : item.itemB;
		await this.persistDiscrimination(
			"MINIMAL",
			played.pinyin,
			selected.pinyin,
			choice === this.minimalTarget,
		);
		if (choice === this.minimalTarget) {
			await this.maybeCompleteTonesStep();
		}
	}

	get minimalResult(): boolean | null {
		if (!this.minimalAnswered) return null;
		return this.minimalAnswered === this.minimalTarget;
	}

	async playBlindPrompt(): Promise<void> {
		const candidates = this.singleList.filter(
			(stimulus) => (stimulus.tones[0] ?? 0) !== 0,
		);
		const target = candidates[Math.floor(Math.random() * candidates.length)];
		if (!target) return;
		this.player.stop();
		const token = ++this.requestToken;
		this.blindTarget = target;
		this.blindFeedback = "idle";
		this.status = "loading";
		try {
			const context = getAudioContext();
			const buffers = await Promise.all(
				target.syllables.map(({ syllable, tone }) =>
					fetchAudioBuffer(context, syllable, tone),
				),
			);
			if (token !== this.requestToken) return;
			await resumeAudioContext();
			if (token !== this.requestToken) return;
			this.status = "playing";
			this.promptStartedAt = performance.now();
			await this.player.playBuffers(buffers);
			if (token === this.requestToken && this.status === "playing") {
				this.status = "idle";
			}
		} catch (error) {
			if (token !== this.requestToken) return;
			this.handleAudioFailure(error, target.id);
		}
	}

	async answerBlindTone(tone: number): Promise<void> {
		const target = this.blindTarget;
		if (!target || this.blindFeedback !== "idle") return;
		this.blindFeedback =
			(target.tones[0] ?? 0) === tone ? "correct" : "incorrect";
		await this.persistDiscrimination(
			"SINGLE",
			target.pinyin,
			String(tone),
			this.blindFeedback === "correct",
		);
		if (this.blindFeedback === "correct") {
			await this.maybeCompleteTonesStep();
		}
	}

	private async maybeCompleteTonesStep(): Promise<void> {
		this.sessionDiscriminationWins += 1;
		if (
			this.sessionDiscriminationWins >= 3 &&
			course.activeStep?.step === "tones"
		) {
			await course.markStepComplete(course.activeStep.unitId, "tones");
		}
	}

	private async persistCalibration(): Promise<void> {
		const stimulus = this.currentStimulus;
		if (!stimulus || !this.result) return;
		try {
			await db.calibrations.add({
				timestamp: new Date(),
				syllable: stimulus.syllables.map(({ syllable }) => syllable).join("-"),
				expectedTone: stimulus.tones[0] ?? 0,
				accuracyScore: this.result.score,
				passed: this.result.passed,
			});
		} catch {
			return;
		}
	}

	private async persistDiscrimination(
		testType: "SINGLE" | "PAIR" | "MINIMAL",
		targetPrompt: string,
		userSelection: string,
		correct: boolean,
	): Promise<void> {
		try {
			await db.discriminationTests.add({
				timestamp: new Date(),
				testType,
				targetPrompt,
				userSelection,
				correct,
				responseTimeMs: Math.round(performance.now() - this.promptStartedAt),
			});
		} catch {
			return;
		}
	}
}

export const lab = new ToneLab();
