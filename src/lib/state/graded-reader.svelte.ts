import { AudioPlayer } from "#lib/audio/reference-audio";
import passagesData from "#lib/data/graded-passages.json";
import { en } from "#lib/i18n/locales/en";
import { es } from "#lib/i18n/locales/es";

export interface GradedSentence {
	id: string;
	hanzi: string;
	pinyin: string;
	en: string;
	es: string;
	syllables: string[];
	tones: number[];
}

export interface CharacterWordLookup {
	character: string;
	pinyin: string;
	en: string;
	es: string;
}

export interface ComprehensionQuestion {
	id: string;
	promptEn: string;
	promptEs: string;
	optionsEn: string[];
	optionsEs: string[];
	correctIndex: number;
}

export interface GradedPassage {
	id: string;
	unitId?: string | undefined;
	titleHanzi: string;
	titlePinyin: string;
	titleEn: string;
	titleEs: string;
	level: string;
	sentences: GradedSentence[];
	vocabulary: CharacterWordLookup[];
	questions?: ComprehensionQuestion[] | undefined;
}

class GradedReaderState {
	passages = $state<GradedPassage[]>(passagesData as GradedPassage[]);
	currentPassageIndex = $state(0);
	activeSentenceId = $state<string | null>(null);
	selectedCharacter = $state<CharacterWordLookup | null>(null);
	playbackSpeed = $state<0.75 | 1.0>(1.0);
	isPlaying = $state(false);
	audioUnavailable = $state(false);
	showPinyin = $state(false);
	private player = new AudioPlayer();

	get currentPassage(): GradedPassage {
		return (
			this.passages[this.currentPassageIndex] ??
			(this.passages[0] as GradedPassage)
		);
	}

	selectCharacter(character: string): void {
		const vocab = this.currentPassage.vocabulary;
		const found = vocab.find((v) => v.character === character);
		if (found) {
			this.selectedCharacter = found;
		} else {
			this.selectedCharacter = {
				character,
				pinyin: "",
				en: en.reader.characterFallback,
				es: es.reader.characterFallback,
			};
		}
	}

	closePopover(): void {
		this.selectedCharacter = null;
	}

	togglePinyin(): void {
		this.showPinyin = !this.showPinyin;
	}

	setSpeed(speed: 0.75 | 1.0): void {
		this.playbackSpeed = speed;
	}

	async playSentence(sentence: GradedSentence): Promise<void> {
		if (sentence.syllables.length === 0) return;
		this.audioUnavailable = false;
		this.isPlaying = true;
		this.activeSentenceId = sentence.id;
		try {
			await this.player.play(
				sentence.syllables.map((syllable, index) => ({
					syllable,
					tone: sentence.tones[index] ?? 0,
				})),
				{ playbackRate: this.playbackSpeed },
			);
		} catch {
			this.audioUnavailable = true;
		} finally {
			if (this.activeSentenceId === sentence.id) {
				this.isPlaying = false;
				this.activeSentenceId = null;
			}
		}
	}

	selectPassageById(id: string): boolean {
		const index = this.passages.findIndex((p) => p.id === id);
		if (index === -1) return false;
		this.player.stop();
		this.currentPassageIndex = index;
		this.closePopover();
		this.activeSentenceId = null;
		this.isPlaying = false;
		this.audioUnavailable = false;
		return true;
	}

	nextPassage(): void {
		if (this.currentPassageIndex < this.passages.length - 1) {
			this.player.stop();
			this.currentPassageIndex++;
			this.closePopover();
			this.activeSentenceId = null;
			this.isPlaying = false;
			this.audioUnavailable = false;
		}
	}

	previousPassage(): void {
		if (this.currentPassageIndex > 0) {
			this.player.stop();
			this.currentPassageIndex--;
			this.closePopover();
			this.activeSentenceId = null;
			this.isPlaying = false;
			this.audioUnavailable = false;
		}
	}
}

export const gradedReader = new GradedReaderState();
