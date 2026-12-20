import { AudioPlayer } from "#lib/audio/reference-audio";
import sentencesData from "#lib/data/syntax-sentences.json";
import { course } from "#lib/state/course.svelte";
import {
	type SyntaxSentence,
	type SyntaxWord,
	type ValidationResult,
	validateSentenceAssembly,
} from "#lib/syntax/validator";

class SyntaxAssemblyState {
	allSentences = $state<SyntaxSentence[]>(sentencesData as SyntaxSentence[]);
	unitFilter = $state<string | null>(null);
	currentIndex = $state(0);
	placedWordIds = $state<string[]>([]);
	validation = $state<ValidationResult | null>(null);
	solvedSentenceIds = $state<Set<string>>(new Set());
	playing = $state(false);
	audioUnavailable = $state(false);
	private player = new AudioPlayer();

	get sentences(): SyntaxSentence[] {
		if (!this.unitFilter) return this.allSentences;
		const filtered = this.allSentences.filter(
			(sentence) => sentence.unitId === this.unitFilter,
		);
		return filtered.length > 0 ? filtered : this.allSentences;
	}

	get currentSentence(): SyntaxSentence {
		return (
			this.sentences[this.currentIndex] ?? (this.sentences[0] as SyntaxSentence)
		);
	}

	get placedWords(): SyntaxWord[] {
		const poolMap = new Map(
			this.currentSentence.wordPool.map((w) => [w.id, w]),
		);
		return this.placedWordIds.flatMap((id) => {
			const item = poolMap.get(id);
			return item ? [item] : [];
		});
	}

	get availablePool(): SyntaxWord[] {
		const placedSet = new Set(this.placedWordIds);
		return this.currentSentence.wordPool.filter((w) => !placedSet.has(w.id));
	}

	setUnitFilter(unitId: string | null): void {
		this.unitFilter = unitId;
		this.currentIndex = 0;
		this.clear();
	}

	selectSentenceById(id: string): boolean {
		const idx = this.sentences.findIndex((sentence) => sentence.id === id);
		if (idx !== -1) {
			this.currentIndex = idx;
			this.clear();
			return true;
		}
		this.unitFilter = null;
		const globalIdx = this.allSentences.findIndex(
			(sentence) => sentence.id === id,
		);
		if (globalIdx === -1) return false;
		this.currentIndex = globalIdx;
		this.clear();
		return true;
	}

	placeWord(wordId: string): void {
		if (this.placedWordIds.includes(wordId)) return;
		this.placedWordIds = [...this.placedWordIds, wordId];
		this.validation = null;
	}

	removeWord(wordId: string): void {
		this.placedWordIds = this.placedWordIds.filter((id) => id !== wordId);
		this.validation = null;
	}

	clear(): void {
		this.player.stop();
		this.placedWordIds = [];
		this.validation = null;
		this.playing = false;
		this.audioUnavailable = false;
	}

	validate(): ValidationResult {
		const result = validateSentenceAssembly(
			this.placedWordIds,
			this.currentSentence,
		);
		this.validation = result;
		if (result.valid && result.completed) {
			const nextSolved = new Set(this.solvedSentenceIds);
			nextSolved.add(this.currentSentence.id);
			this.solvedSentenceIds = nextSolved;
			void course.checkSentenceUnitsComplete(nextSolved);
		}
		return result;
	}

	async playCurrentSentence(): Promise<void> {
		const sentence = this.currentSentence;
		if (!sentence.syllables?.length || !sentence.tones?.length) return;
		this.audioUnavailable = false;
		this.playing = true;
		try {
			await this.player.play(
				sentence.syllables.map((syllable, index) => ({
					syllable,
					tone: sentence.tones?.[index] ?? 0,
				})),
			);
		} catch {
			this.audioUnavailable = true;
		} finally {
			this.playing = false;
		}
	}

	next(): void {
		if (this.currentIndex < this.sentences.length - 1) {
			this.currentIndex++;
			this.clear();
		}
	}

	previous(): void {
		if (this.currentIndex > 0) {
			this.currentIndex--;
			this.clear();
		}
	}
}

export const syntaxAssembly = new SyntaxAssemblyState();
