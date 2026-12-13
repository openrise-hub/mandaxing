import bank01 from "#lib/data/bank-01-pronouns.json";
import bank02 from "#lib/data/bank-02-questions.json";
import bank03 from "#lib/data/bank-03-verbs.json";
import bank04 from "#lib/data/bank-04-logical.json";
import bank05 from "#lib/data/bank-05-space-time.json";
import bank06 from "#lib/data/bank-06-numbers-classifiers.json";
import bank07 from "#lib/data/bank-07-survival-nouns.json";
import bank08 from "#lib/data/bank-08-polar-adjectives.json";
import gradedPassages from "#lib/data/graded-passages.json";
import type {
	ComponentBreakdown,
	WordBankEntry,
	WordBankItem,
} from "#lib/types/catalogs";

export type WordCategory =
	| "pronouns"
	| "questions"
	| "verbs"
	| "logical"
	| "spacetime"
	| "numbers"
	| "nouns"
	| "adjectives";

export type AnyWordBankItem = WordBankItem | WordBankEntry;

export interface WordBankDefinition {
	key: WordCategory;
	fileName: string;
	labelEn: string;
	labelEs: string;
	items: AnyWordBankItem[];
}

export interface StudioCharacterEntry {
	character: string;
	syllable: string;
	tone: number;
	pinyin: string;
	en: string;
	es: string;
	source: AnyWordBankItem | null;
	breakdown: ComponentBreakdown | null;
}

export function hasBreakdown(item: AnyWordBankItem): item is WordBankEntry {
	return "breakdown" in item && Array.isArray(item.breakdown);
}

export const WORD_BANKS: readonly WordBankDefinition[] = [
	{
		key: "pronouns",
		fileName: "bank-01-pronouns.json",
		labelEn: "Pronouns",
		labelEs: "Pronombres",
		items: bank01 as WordBankItem[],
	},
	{
		key: "questions",
		fileName: "bank-02-questions.json",
		labelEn: "Questions",
		labelEs: "Preguntas",
		items: bank02 as WordBankEntry[],
	},
	{
		key: "verbs",
		fileName: "bank-03-verbs.json",
		labelEn: "Core Verbs",
		labelEs: "Verbos Clave",
		items: bank03 as WordBankEntry[],
	},
	{
		key: "logical",
		fileName: "bank-04-logical.json",
		labelEn: "Connectors",
		labelEs: "Conectores",
		items: bank04 as WordBankEntry[],
	},
	{
		key: "spacetime",
		fileName: "bank-05-space-time.json",
		labelEn: "Space and Time",
		labelEs: "Espacio y Tiempo",
		items: bank05 as WordBankEntry[],
	},
	{
		key: "numbers",
		fileName: "bank-06-numbers-classifiers.json",
		labelEn: "Numbers",
		labelEs: "Números",
		items: bank06 as WordBankEntry[],
	},
	{
		key: "nouns",
		fileName: "bank-07-survival-nouns.json",
		labelEn: "Survival Nouns",
		labelEs: "Sustantivos",
		items: bank07 as WordBankEntry[],
	},
	{
		key: "adjectives",
		fileName: "bank-08-polar-adjectives.json",
		labelEn: "Adjectives",
		labelEs: "Adjetivos",
		items: bank08 as WordBankEntry[],
	},
];

export const ALL_WORD_BANK_ITEMS: AnyWordBankItem[] = WORD_BANKS.flatMap(
	(bank) => bank.items,
);

export const WORD_BANK_BY_ID = new Map<string, AnyWordBankItem>(
	ALL_WORD_BANK_ITEMS.map((item) => [item.id, item]),
);

export const WORD_CATEGORY_BY_ID = new Map<string, WordCategory>(
	WORD_BANKS.flatMap((bank) =>
		bank.items.map((item) => [item.id, bank.key] as const),
	),
);

export function getCategoryItemIds(category: WordCategory): Set<string> {
	const found = WORD_BANKS.find((bank) => bank.key === category);
	return new Set((found?.items ?? []).map((item) => item.id));
}

function buildStudioCharacters(): StudioCharacterEntry[] {
	const seen = new Map<string, StudioCharacterEntry>();
	const orderedBanks = [...WORD_BANKS.slice(1), WORD_BANKS[0]].filter(
		(bank): bank is WordBankDefinition => bank !== undefined,
	);

	for (const bank of orderedBanks) {
		for (const item of bank.items) {
			const chars = Array.from(item.characters);
			const breakdowns = hasBreakdown(item) ? item.breakdown : null;
			chars.forEach((character, index) => {
				if (seen.has(character)) return;
				const syllable = item.syllables[index] ?? item.syllables[0] ?? "";
				const tone = item.tones[index] ?? item.tones[0] ?? 0;
				const breakdown = breakdowns?.[index] ?? null;
				seen.set(character, {
					character,
					syllable,
					tone,
					pinyin: chars.length === 1 ? item.pinyin : syllable,
					en: item.en,
					es: item.es,
					source: item,
					breakdown,
				});
			});
		}
	}

	return [...seen.values()];
}

export const ALL_STUDIO_CHARACTERS: StudioCharacterEntry[] =
	buildStudioCharacters();

interface ReaderVocabularyEntry {
	character: string;
	pinyin: string;
	en: string;
	es: string;
}

interface ReaderPassageData {
	vocabulary: ReaderVocabularyEntry[];
}

export const CHARACTER_DETAILS_MAP = (() => {
	const map = new Map<string, StudioCharacterEntry>();
	for (const entry of ALL_STUDIO_CHARACTERS) {
		map.set(entry.character, entry);
	}
	for (const passage of gradedPassages as ReaderPassageData[]) {
		for (const vocab of passage.vocabulary) {
			const existing = map.get(vocab.character);
			if (existing) {
				if (
					existing.source &&
					Array.from(existing.source.characters).length > 1
				) {
					map.set(vocab.character, {
						...existing,
						pinyin: vocab.pinyin,
						en: vocab.en,
						es: vocab.es,
					});
				}
			} else {
				map.set(vocab.character, {
					character: vocab.character,
					syllable: "",
					tone: 0,
					pinyin: vocab.pinyin,
					en: vocab.en,
					es: vocab.es,
					source: null,
					breakdown: null,
				});
			}
		}
	}
	return map;
})();
