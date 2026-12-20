import type { CourseUnit } from "#lib/data/course-units";
import gradedPassages from "#lib/data/graded-passages.json";
import syntaxSentences from "#lib/data/syntax-sentences.json";
import {
	ALL_STUDIO_CHARACTERS,
	ALL_WORD_BANK_ITEMS,
	type AnyWordBankItem,
	CHARACTER_DETAILS_MAP,
	WORD_BANKS,
} from "#lib/data/word-banks";
import type { SyntaxSentence } from "#lib/syntax/validator";

export type CheckpointQuestionKind =
	| "listening"
	| "vocabulary"
	| "hanzi"
	| "comprehension";

export interface CheckpointQuestion {
	id: string;
	kind: CheckpointQuestionKind;
	promptEn: string;
	promptEs: string;
	hanziDisplay?: string;
	audio?: Array<{ syllable: string; tone: number }>;
	optionsEn: string[];
	optionsEs: string[];
	correctIndex: number;
}

interface PassageQuestionData {
	id: string;
	promptEn: string;
	promptEs: string;
	optionsEn: string[];
	optionsEs: string[];
	correctIndex: number;
}

interface PassageData {
	id: string;
	questions?: PassageQuestionData[];
}

function deterministicInsert<T>(
	distractors: readonly T[],
	correct: T,
	slotSeed: number,
): { options: T[]; correctIndex: number } {
	const count = distractors.length + 1;
	const correctIndex = ((slotSeed % count) + count) % count;
	const options = [...distractors];
	options.splice(correctIndex, 0, correct);
	return { options, correctIndex };
}

function unitWordsFor(unit: CourseUnit): AnyWordBankItem[] {
	const bankKeys = [unit.wordBank, ...(unit.secondaryWordBanks ?? [])];
	const items: AnyWordBankItem[] = [];
	const seen = new Set<string>();
	for (const key of bankKeys) {
		const bank = WORD_BANKS.find((entry) => entry.key === key);
		if (!bank) continue;
		for (const item of bank.items) {
			if (!seen.has(item.id)) {
				seen.add(item.id);
				items.push(item);
			}
		}
	}
	return items;
}

function pickDistractorWords(
	target: AnyWordBankItem,
	unitWords: readonly AnyWordBankItem[],
	count: number,
	offset: number,
): AnyWordBankItem[] {
	const pool = [
		...unitWords.filter(
			(w) => w.id !== target.id && w.characters !== target.characters,
		),
		...ALL_WORD_BANK_ITEMS.filter(
			(w) => w.id !== target.id && w.characters !== target.characters,
		),
	];
	const result: AnyWordBankItem[] = [];
	const seenChars = new Set<string>([target.characters]);
	const seenMeanings = new Set<string>([target.en.toLowerCase()]);
	const len = pool.length;
	for (let i = 0; i < len && result.length < count; i++) {
		const candidate = pool[(i + offset) % len];
		if (!candidate) continue;
		if (
			seenChars.has(candidate.characters) ||
			seenMeanings.has(candidate.en.toLowerCase())
		) {
			continue;
		}
		seenChars.add(candidate.characters);
		seenMeanings.add(candidate.en.toLowerCase());
		result.push(candidate);
	}
	return result;
}

function buildListeningQuestion(
	unit: CourseUnit,
	target: AnyWordBankItem,
	unitWords: readonly AnyWordBankItem[],
	index: number,
): CheckpointQuestion {
	const distractors = pickDistractorWords(target, unitWords, 3, index * 5 + 1);
	const slotSeed = unit.order + index;
	const enPacked = deterministicInsert(
		distractors.map((w) => `${w.characters} - ${w.en}`),
		`${target.characters} - ${target.en}`,
		slotSeed,
	);
	const esPacked = deterministicInsert(
		distractors.map((w) => `${w.characters} - ${w.es}`),
		`${target.characters} - ${target.es}`,
		slotSeed,
	);
	return {
		id: `${unit.id}_cp_listen_${index}`,
		kind: "listening",
		promptEn: "Listen and select the matching word:",
		promptEs: "Escucha y selecciona la palabra correcta:",
		audio: target.syllables.map((syllable, idx) => ({
			syllable,
			tone: target.tones[idx] ?? 0,
		})),
		optionsEn: enPacked.options,
		optionsEs: esPacked.options,
		correctIndex: enPacked.correctIndex,
	};
}

function buildVocabQuestion(
	unit: CourseUnit,
	target: AnyWordBankItem,
	unitWords: readonly AnyWordBankItem[],
	index: number,
): CheckpointQuestion {
	const distractors = pickDistractorWords(target, unitWords, 3, index * 7 + 3);
	const slotSeed = unit.order + index + 2;
	const enPacked = deterministicInsert(
		distractors.map((w) => w.en),
		target.en,
		slotSeed,
	);
	const esPacked = deterministicInsert(
		distractors.map((w) => w.es),
		target.es,
		slotSeed,
	);
	return {
		id: `${unit.id}_cp_vocab_${index}`,
		kind: "vocabulary",
		promptEn: `What does "${target.characters}" (${target.pinyin}) mean?`,
		promptEs: `¿Qué significa "${target.characters}" (${target.pinyin})?`,
		hanziDisplay: target.characters,
		optionsEn: enPacked.options,
		optionsEs: esPacked.options,
		correctIndex: enPacked.correctIndex,
	};
}

function buildHanziQuestion(
	unit: CourseUnit,
	character: string,
	index: number,
): CheckpointQuestion {
	const entry =
		CHARACTER_DETAILS_MAP.get(character) ?? ALL_STUDIO_CHARACTERS[0];
	const targetPinyin = entry?.pinyin ?? character;
	const targetAudio = entry?.syllable
		? [{ syllable: entry.syllable, tone: entry.tone }]
		: undefined;
	const distractors: string[] = [];
	const seenPinyin = new Set<string>([targetPinyin.toLowerCase()]);
	const candidateChars = [
		...unit.targetCharacters,
		...ALL_STUDIO_CHARACTERS.map((c) => c.character),
	];
	for (let i = 0; i < candidateChars.length && distractors.length < 3; i++) {
		const candidateChar =
			candidateChars[(i + index * 3) % candidateChars.length];
		if (!candidateChar || candidateChar === character) continue;
		const details = CHARACTER_DETAILS_MAP.get(candidateChar);
		if (!details?.pinyin) continue;
		const normalized = details.pinyin.toLowerCase();
		if (seenPinyin.has(normalized)) continue;
		seenPinyin.add(normalized);
		distractors.push(details.pinyin);
	}
	const packed = deterministicInsert(
		distractors,
		targetPinyin,
		unit.order + index + 1,
	);
	return {
		id: `${unit.id}_cp_hanzi_${index}`,
		kind: "hanzi",
		promptEn: `Choose the matching pinyin for ${character}:`,
		promptEs: `Elige el pinyin correcto para ${character}:`,
		hanziDisplay: character,
		...(targetAudio ? { audio: targetAudio } : {}),
		optionsEn: packed.options,
		optionsEs: packed.options,
		correctIndex: packed.correctIndex,
	};
}

function buildSentenceQuestion(
	unit: CourseUnit,
	sentence: SyntaxSentence,
	index: number,
): CheckpointQuestion {
	const poolMap = new Map(sentence.wordPool.map((w) => [w.id, w.characters]));
	const target = sentence.targetCharacters;
	const wordChars = sentence.targetOrder
		.map((id) => poolMap.get(id) ?? "")
		.filter(Boolean);
	const variants = new Set<string>();
	if (wordChars.length >= 2) {
		variants.add([...wordChars].reverse().join(""));
		variants.add(
			[...wordChars.slice(1), wordChars[0] ?? ""].filter(Boolean).join(""),
		);
	}
	for (const other of syntaxSentences as SyntaxSentence[]) {
		if (variants.size >= 3) break;
		if (other.id !== sentence.id && other.targetCharacters !== target) {
			variants.add(other.targetCharacters);
		}
	}
	variants.delete(target);
	const distractors = [...variants].slice(0, 3);
	const packed = deterministicInsert(distractors, target, unit.order + index);
	const sentenceAudio =
		sentence.syllables && sentence.tones
			? sentence.syllables.map((syllable, idx) => ({
					syllable,
					tone: sentence.tones?.[idx] ?? 0,
				}))
			: undefined;
	return {
		id: `${unit.id}_cp_sent_${index}`,
		kind: "comprehension",
		promptEn: `Choose the natural Mandarin sentence for: "${sentence.promptEn}"`,
		promptEs: `Elige la oración correcta en mandarín para: "${sentence.promptEs}"`,
		...(sentenceAudio ? { audio: sentenceAudio } : {}),
		optionsEn: packed.options,
		optionsEs: packed.options,
		correctIndex: packed.correctIndex,
	};
}

export function buildUnitCheckpoint(unit: CourseUnit): CheckpointQuestion[] {
	const words = unitWordsFor(unit);
	const fallbackWords = words.length >= 4 ? words : ALL_WORD_BANK_ITEMS;
	const wordAt = (idx: number) =>
		fallbackWords[idx % fallbackWords.length] as AnyWordBankItem;

	const questions: CheckpointQuestion[] = [
		buildListeningQuestion(unit, wordAt(0), fallbackWords, 0),
		buildListeningQuestion(unit, wordAt(1), fallbackWords, 1),
		buildVocabQuestion(unit, wordAt(2), fallbackWords, 0),
		buildVocabQuestion(unit, wordAt(3), fallbackWords, 1),
		buildHanziQuestion(unit, unit.targetCharacters[0] ?? "你", 0),
		buildHanziQuestion(
			unit,
			unit.targetCharacters[1] ?? unit.targetCharacters[0] ?? "好",
			1,
		),
	];

	const passage = (gradedPassages as PassageData[]).find(
		(entry) => entry.id === unit.passageId,
	);
	const firstComprehension = passage?.questions?.[0];
	if (firstComprehension) {
		questions.push({
			id: `${unit.id}_cp_read_0`,
			kind: "comprehension",
			promptEn: firstComprehension.promptEn,
			promptEs: firstComprehension.promptEs,
			optionsEn: [...firstComprehension.optionsEn],
			optionsEs: [...firstComprehension.optionsEs],
			correctIndex: firstComprehension.correctIndex,
		});
	} else {
		questions.push(buildVocabQuestion(unit, wordAt(4), fallbackWords, 2));
	}

	const sentence = (syntaxSentences as SyntaxSentence[]).find(
		(entry) => entry.id === unit.sentenceIds[0],
	);
	if (sentence) {
		questions.push(buildSentenceQuestion(unit, sentence, 0));
	} else if (passage?.questions?.[1]) {
		const second = passage.questions[1];
		questions.push({
			id: `${unit.id}_cp_read_1`,
			kind: "comprehension",
			promptEn: second.promptEn,
			promptEs: second.promptEs,
			optionsEn: [...second.optionsEn],
			optionsEs: [...second.optionsEs],
			correctIndex: second.correctIndex,
		});
	} else {
		questions.push(buildVocabQuestion(unit, wordAt(5), fallbackWords, 3));
	}

	return questions;
}
