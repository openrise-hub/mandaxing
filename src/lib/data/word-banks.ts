import bank01 from "#lib/data/bank-01-pronouns.json";
import bank02 from "#lib/data/bank-02-questions.json";
import bank03 from "#lib/data/bank-03-verbs.json";
import bank04 from "#lib/data/bank-04-logical.json";
import bank05 from "#lib/data/bank-05-space-time.json";
import bank06 from "#lib/data/bank-06-numbers-classifiers.json";
import bank07 from "#lib/data/bank-07-survival-nouns.json";
import bank08 from "#lib/data/bank-08-polar-adjectives.json";
import bank09 from "#lib/data/bank-09-greetings-social.json";
import bank10 from "#lib/data/bank-10-family-people.json";
import bank11 from "#lib/data/bank-11-food-drink.json";
import bank12 from "#lib/data/bank-12-places-daily-life.json";
import bank13 from "#lib/data/bank-13-weather-seasons.json";
import bank14 from "#lib/data/bank-14-shopping-money.json";
import bank15 from "#lib/data/bank-15-transport-directions.json";
import bank16 from "#lib/data/bank-16-health-body.json";
import bank17 from "#lib/data/bank-17-work-study.json";
import bank18 from "#lib/data/bank-18-hobbies-media.json";
import bank19 from "#lib/data/bank-19-grammar-particles.json";
import bank20 from "#lib/data/bank-20-daily-actions.json";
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
	| "adjectives"
	| "greetings"
	| "family"
	| "food"
	| "places"
	| "weather"
	| "shopping"
	| "transport"
	| "health"
	| "work"
	| "hobbies"
	| "particles"
	| "actions";

export type AnyWordBankItem = WordBankItem | WordBankEntry;

export type WordBankGroup = "word-type" | "topic";

export interface WordBankDefinition {
	key: WordCategory;
	group: WordBankGroup;
	level: "HSK 1" | "HSK 2";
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
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-01-pronouns.json",
		labelEn: "Pronouns",
		labelEs: "Pronombres",
		items: bank01 as WordBankItem[],
	},
	{
		key: "questions",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-02-questions.json",
		labelEn: "Questions",
		labelEs: "Preguntas",
		items: bank02 as WordBankEntry[],
	},
	{
		key: "verbs",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-03-verbs.json",
		labelEn: "Core Verbs",
		labelEs: "Verbos Clave",
		items: bank03 as WordBankEntry[],
	},
	{
		key: "logical",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-04-logical.json",
		labelEn: "Connectors",
		labelEs: "Conectores",
		items: bank04 as WordBankEntry[],
	},
	{
		key: "spacetime",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-05-space-time.json",
		labelEn: "Space and Time",
		labelEs: "Espacio y Tiempo",
		items: bank05 as WordBankEntry[],
	},
	{
		key: "numbers",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-06-numbers-classifiers.json",
		labelEn: "Numbers",
		labelEs: "Números",
		items: bank06 as WordBankEntry[],
	},
	{
		key: "nouns",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-07-survival-nouns.json",
		labelEn: "Survival Nouns",
		labelEs: "Sustantivos",
		items: bank07 as WordBankEntry[],
	},
	{
		key: "adjectives",
		group: "word-type",
		level: "HSK 1",
		fileName: "bank-08-polar-adjectives.json",
		labelEn: "Adjectives",
		labelEs: "Adjetivos",
		items: bank08 as WordBankEntry[],
	},
	{
		key: "greetings",
		group: "topic",
		level: "HSK 1",
		fileName: "bank-09-greetings-social.json",
		labelEn: "Greetings",
		labelEs: "Saludos",
		items: bank09 as WordBankEntry[],
	},
	{
		key: "family",
		group: "topic",
		level: "HSK 1",
		fileName: "bank-10-family-people.json",
		labelEn: "Family and People",
		labelEs: "Familia y Personas",
		items: bank10 as WordBankEntry[],
	},
	{
		key: "food",
		group: "topic",
		level: "HSK 1",
		fileName: "bank-11-food-drink.json",
		labelEn: "Food and Drink",
		labelEs: "Comida y Bebida",
		items: bank11 as WordBankEntry[],
	},
	{
		key: "places",
		group: "topic",
		level: "HSK 1",
		fileName: "bank-12-places-daily-life.json",
		labelEn: "Places and Travel",
		labelEs: "Lugares y Viajes",
		items: bank12 as WordBankEntry[],
	},
	{
		key: "weather",
		group: "topic",
		level: "HSK 2",
		fileName: "bank-13-weather-seasons.json",
		labelEn: "Weather & Seasons",
		labelEs: "Clima y Estaciones",
		items: bank13 as WordBankEntry[],
	},
	{
		key: "shopping",
		group: "topic",
		level: "HSK 2",
		fileName: "bank-14-shopping-money.json",
		labelEn: "Shopping & Colors",
		labelEs: "Compras y Colores",
		items: bank14 as WordBankEntry[],
	},
	{
		key: "transport",
		group: "topic",
		level: "HSK 2",
		fileName: "bank-15-transport-directions.json",
		labelEn: "Transit & Directions",
		labelEs: "Transporte y Rutas",
		items: bank15 as WordBankEntry[],
	},
	{
		key: "health",
		group: "topic",
		level: "HSK 2",
		fileName: "bank-16-health-body.json",
		labelEn: "Health & Body",
		labelEs: "Salud y Cuerpo",
		items: bank16 as WordBankEntry[],
	},
	{
		key: "work",
		group: "topic",
		level: "HSK 2",
		fileName: "bank-17-work-study.json",
		labelEn: "Work & Study",
		labelEs: "Trabajo y Estudio",
		items: bank17 as WordBankEntry[],
	},
	{
		key: "hobbies",
		group: "topic",
		level: "HSK 2",
		fileName: "bank-18-hobbies-media.json",
		labelEn: "Hobbies & Media",
		labelEs: "Ocio y Medios",
		items: bank18 as WordBankEntry[],
	},
	{
		key: "particles",
		group: "word-type",
		level: "HSK 2",
		fileName: "bank-19-grammar-particles.json",
		labelEn: "Grammar Particles",
		labelEs: "Partículas y Nexos",
		items: bank19 as WordBankEntry[],
	},
	{
		key: "actions",
		group: "word-type",
		level: "HSK 2",
		fileName: "bank-20-daily-actions.json",
		labelEn: "Daily Actions",
		labelEs: "Acciones Diarias",
		items: bank20 as WordBankEntry[],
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
