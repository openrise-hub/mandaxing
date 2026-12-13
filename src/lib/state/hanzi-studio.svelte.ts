import { AudioPlayer } from "#lib/audio/reference-audio";
import {
	ALL_STUDIO_CHARACTERS,
	ALL_WORD_BANK_ITEMS,
	type AnyWordBankItem,
	CHARACTER_DETAILS_MAP,
	type StudioCharacterEntry,
} from "#lib/data/word-banks";
import { db } from "#lib/db/database";
import { ensureCard } from "#lib/srs/queue";
import { course } from "#lib/state/course.svelte";
import {
	fetchHanziData,
	HanziDataUnavailableError,
	type HanziStrokeData,
} from "#lib/vector/hanzi-loader";
import {
	type StrokeEvaluation,
	type VectorPoint,
	validateStrokePath,
} from "#lib/vector/stroke-evaluator";

export type StudioCharacter = StudioCharacterEntry;

export type StudioStatus = "idle" | "loading" | "unavailable" | "offline";

export type StrokeFeedback = "idle" | "accepted" | "rejected";

export interface AdHocCharacterLookup {
	character: string;
	pinyin?: string | undefined;
	en?: string | undefined;
	es?: string | undefined;
}

export const STUDIO_CHARACTERS = ALL_STUDIO_CHARACTERS;

class HanziStudio {
	index = $state(0);
	adHocCharacter = $state<StudioCharacter | null>(null);
	status = $state<StudioStatus>("idle");
	strokeData = $state<HanziStrokeData | null>(null);
	completedStrokes = $state(0);
	feedback = $state<StrokeFeedback>("idle");
	rejectionReason = $state<"start" | "end" | "deviation" | null>(null);
	hadMistake = $state(false);
	mastered = $state(false);
	masteredCharacters = $state<Set<string>>(new Set());
	blindMode = $state(false);
	hintActive = $state(false);
	playing = $state(false);
	audioUnavailable = $state(false);
	private player = new AudioPlayer();
	private loadToken = 0;
	private loadController: AbortController | null = null;
	private loadedCharacter: string | null = null;

	get characters(): StudioCharacter[] {
		return STUDIO_CHARACTERS;
	}

	get current(): StudioCharacter | undefined {
		return this.adHocCharacter ?? STUDIO_CHARACTERS[this.index];
	}

	get totalStrokes(): number {
		return this.strokeData?.strokes.length ?? 0;
	}

	get compoundWords(): AnyWordBankItem[] {
		const current = this.current;
		if (!current) return [];
		return ALL_WORD_BANK_ITEMS.filter(
			(item) =>
				item.id !== current.source?.id &&
				item.characters.includes(current.character),
		);
	}

	private resetAttempt(): void {
		this.strokeData = null;
		this.completedStrokes = 0;
		this.feedback = "idle";
		this.rejectionReason = null;
		this.hadMistake = false;
		this.mastered = false;
		this.hintActive = false;
		this.audioUnavailable = false;
	}

	setBlindMode(enabled: boolean): void {
		this.blindMode = enabled;
		this.hintActive = false;
		this.clear();
	}

	revealHint(): void {
		this.hintActive = true;
		this.hadMistake = true;
	}

	async refreshMastery(): Promise<void> {
		const current = this.current;
		try {
			const all = await db.characterMastery.toArray();
			const cleanSet = new Set(
				all.filter((row) => row.completedCleanly).map((row) => row.character),
			);
			this.masteredCharacters = cleanSet;
			this.mastered = current ? cleanSet.has(current.character) : false;
		} catch {
			this.mastered = false;
			this.masteredCharacters = new Set();
		}
	}

	async ensureLoaded(): Promise<void> {
		const current = this.current;
		if (!current) return;
		if (
			this.loadedCharacter === current.character &&
			(this.status === "loading" || this.strokeData !== null)
		) {
			return;
		}
		await this.load();
	}

	async load(): Promise<void> {
		const current = this.current;
		this.loadController?.abort();
		this.loadController = null;
		const token = ++this.loadToken;
		this.resetAttempt();
		if (!current) {
			this.loadedCharacter = null;
			return;
		}
		this.loadedCharacter = current.character;
		this.status = "loading";
		const controller = new AbortController();
		this.loadController = controller;
		try {
			const data = await fetchHanziData(current.character, controller.signal);
			if (token !== this.loadToken) return;
			const mastery = await db.characterMastery
				.where("character")
				.equals(current.character)
				.first();
			if (token !== this.loadToken) return;
			this.strokeData = data;
			this.mastered = mastery?.completedCleanly ?? false;
			this.status = "idle";
		} catch (error) {
			if (token !== this.loadToken) return;
			this.status =
				error instanceof HanziDataUnavailableError ? "unavailable" : "offline";
		} finally {
			if (this.loadController === controller) {
				this.loadController = null;
			}
		}
	}

	async select(delta: number): Promise<void> {
		const total = STUDIO_CHARACTERS.length;
		if (total === 0) return;
		this.adHocCharacter = null;
		this.index = (this.index + delta + total) % total;
		await this.load();
	}

	async selectCharacter(
		char: string,
		lookup?: AdHocCharacterLookup,
	): Promise<void> {
		const targetIndex = STUDIO_CHARACTERS.findIndex(
			(entry) => entry.character === char,
		);
		if (targetIndex !== -1) {
			this.adHocCharacter = null;
			this.index = targetIndex;
			await this.load();
			return;
		}
		const known = CHARACTER_DETAILS_MAP.get(char);
		this.adHocCharacter = known ?? {
			character: char,
			syllable: "",
			tone: 0,
			pinyin: lookup?.pinyin ?? "",
			en: lookup?.en ?? "",
			es: lookup?.es ?? "",
			source: null,
			breakdown: null,
		};
		await this.load();
	}

	clear(): void {
		this.completedStrokes = 0;
		this.feedback = "idle";
		this.rejectionReason = null;
		this.hadMistake = false;
		this.hintActive = false;
	}

	async playAudio(): Promise<void> {
		const current = this.current;
		if (!current?.syllable) return;
		this.audioUnavailable = false;
		this.playing = true;
		try {
			await this.player.play([
				{ syllable: current.syllable, tone: current.tone },
			]);
		} catch {
			this.audioUnavailable = true;
		} finally {
			this.playing = this.player.playing;
		}
	}

	submitStroke(points: VectorPoint[]): StrokeEvaluation | null {
		const data = this.strokeData;
		const median = data?.medians[this.completedStrokes];
		if (!data || !median) return null;
		const evaluation = validateStrokePath(points, median);
		if (evaluation.valid) {
			this.feedback = "accepted";
			this.rejectionReason = null;
			this.hintActive = false;
			this.completedStrokes += 1;
			if (this.completedStrokes >= data.strokes.length) {
				void this.completeCharacter(!this.hadMistake);
			}
		} else {
			this.hadMistake = true;
			this.feedback = "rejected";
			this.rejectionReason =
				evaluation.reason === "valid" ? "deviation" : evaluation.reason;
		}
		return evaluation;
	}

	private async completeCharacter(clean: boolean): Promise<void> {
		const current = this.current;
		if (!current) return;
		const targetCharacter = current.character;
		const token = this.loadToken;
		try {
			const timestamp = new Date();
			let persistedClean = clean;
			await db.transaction("rw", [db.characterMastery], async () => {
				const existing = await db.characterMastery
					.where("character")
					.equals(targetCharacter)
					.first();
				if (existing?.id !== undefined) {
					persistedClean = existing.completedCleanly || clean;
					await db.characterMastery.put({
						...existing,
						completedCleanly: persistedClean,
						lastPracticed: timestamp,
					});
				} else {
					await db.characterMastery.add({
						character: targetCharacter,
						completedCleanly: clean,
						lastPracticed: timestamp,
					});
				}
			});
			await ensureCard("character", targetCharacter);
			if (persistedClean) {
				const next = new Set(this.masteredCharacters);
				next.add(targetCharacter);
				this.masteredCharacters = next;
				await course.checkHanziUnitsComplete(next);
			}
			if (
				token === this.loadToken &&
				this.current?.character === targetCharacter
			) {
				this.mastered = persistedClean;
			}
		} catch {
			if (
				token === this.loadToken &&
				this.current?.character === targetCharacter
			) {
				this.mastered = false;
			}
		}
	}
}

export const studio = new HanziStudio();
