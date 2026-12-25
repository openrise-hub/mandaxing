import { COURSE_UNITS, type CourseUnit } from "#lib/data/course-units";
import dialoguesData from "#lib/data/dialogues.json";
import gradedPassages from "#lib/data/graded-passages.json";
import syntaxSentences from "#lib/data/syntax-sentences.json";
import {
	CHARACTER_DETAILS_MAP,
	type StudioCharacterEntry,
	type WordCategory,
} from "#lib/data/word-banks";

export interface WordExampleSentence {
	hanzi: string;
	pinyin: string;
	en: string;
	es: string;
	source: "sentence" | "story" | "dialogue";
}

interface SyntaxWordChip {
	id: string;
	pinyin: string;
}

interface SyntaxEntry {
	targetCharacters: string;
	targetOrder: string[];
	wordPool: SyntaxWordChip[];
	promptEn: string;
	promptEs: string;
}

interface PassageSentence {
	hanzi: string;
	pinyin: string;
	en: string;
	es: string;
}

interface PassageEntry {
	sentences: PassageSentence[];
}

interface DialogueOption {
	hanzi: string;
	pinyin: string;
	en: string;
	es: string;
	appropriate: boolean;
}

interface DialogueTurn {
	speaker: "A" | "B";
	hanzi?: string;
	pinyin?: string;
	en?: string;
	es?: string;
	options?: DialogueOption[];
}

interface DialogueEntry {
	turns: DialogueTurn[];
}

const CJK_REGEX = /[\u4e00-\u9fff]/;

export function findWordExamples(
	characters: string,
	limit = 3,
): WordExampleSentence[] {
	if (!characters || limit <= 0) return [];
	const results: WordExampleSentence[] = [];
	const seen = new Set<string>();

	const pushUnique = (entry: WordExampleSentence): boolean => {
		if (seen.has(entry.hanzi)) return false;
		seen.add(entry.hanzi);
		results.push(entry);
		return results.length >= limit;
	};

	for (const item of syntaxSentences as SyntaxEntry[]) {
		if (!item.targetCharacters.includes(characters)) continue;
		const chipMap = new Map(
			item.wordPool.map((chip) => [chip.id, chip.pinyin]),
		);
		const pinyin = item.targetOrder
			.map((id) => chipMap.get(id) ?? "")
			.filter(Boolean)
			.join(" ");
		if (
			pushUnique({
				hanzi: item.targetCharacters,
				pinyin,
				en: item.promptEn,
				es: item.promptEs,
				source: "sentence",
			})
		) {
			return results;
		}
	}

	for (const passage of gradedPassages as PassageEntry[]) {
		for (const sentence of passage.sentences) {
			if (!sentence.hanzi.includes(characters)) continue;
			if (
				pushUnique({
					hanzi: sentence.hanzi,
					pinyin: sentence.pinyin,
					en: sentence.en,
					es: sentence.es,
					source: "story",
				})
			) {
				return results;
			}
		}
	}

	for (const dialogue of dialoguesData as DialogueEntry[]) {
		for (const turn of dialogue.turns) {
			if (turn.speaker === "A" && turn.hanzi?.includes(characters)) {
				if (
					pushUnique({
						hanzi: turn.hanzi,
						pinyin: turn.pinyin ?? "",
						en: turn.en ?? "",
						es: turn.es ?? "",
						source: "dialogue",
					})
				) {
					return results;
				}
			} else if (turn.speaker === "B" && turn.options) {
				for (const option of turn.options) {
					if (!option.appropriate || !option.hanzi.includes(characters)) {
						continue;
					}
					if (
						pushUnique({
							hanzi: option.hanzi,
							pinyin: option.pinyin,
							en: option.en,
							es: option.es,
							source: "dialogue",
						})
					) {
						return results;
					}
				}
			}
		}
	}

	return results;
}

export function getWordCharacters(characters: string): StudioCharacterEntry[] {
	const seen = new Set<string>();
	const out: StudioCharacterEntry[] = [];
	for (const char of Array.from(characters)) {
		if (!CJK_REGEX.test(char) || seen.has(char)) continue;
		seen.add(char);
		const known = CHARACTER_DETAILS_MAP.get(char);
		out.push(
			known ?? {
				character: char,
				syllable: "",
				tone: 0,
				pinyin: "",
				en: "",
				es: "",
				source: null,
				breakdown: null,
			},
		);
	}
	return out;
}

export function getWordUnits(categoryKey: WordCategory): CourseUnit[] {
	return COURSE_UNITS.filter(
		(unit) =>
			unit.wordBank === categoryKey ||
			unit.secondaryWordBanks?.includes(categoryKey),
	);
}
