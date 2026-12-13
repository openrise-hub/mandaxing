export interface ToneVariant {
	tone: number;
	pinyin: string;
}

export interface IsolatedToneItem {
	id: string;
	syllable: string;
	tones: ToneVariant[];
}

export interface TonePairItem {
	pair: string;
	pinyin: string;
	hanzi: string;
	en: string;
	es: string;
	syllables: string[];
	tones: number[];
}

export interface MinimalPairVariant {
	syllable: string;
	tone: number;
	pinyin: string;
	hanzi: string;
	en: string;
	es: string;
}

export interface MinimalPairItem {
	id: string;
	contrast: string;
	itemA: MinimalPairVariant;
	itemB: MinimalPairVariant;
}

export interface WordBankItem {
	id: string;
	characters: string;
	pinyin: string;
	syllables: string[];
	tones: number[];
	en: string;
	es: string;
}

export interface LocalizedText {
	en: string;
	es: string;
}

export interface ComponentBreakdown {
	character: string;
	radical: string;
	radicalMeaning: LocalizedText;
	phonetic: string | null;
	phoneticHint: string | null;
}

export interface WordBankEntry extends WordBankItem {
	breakdown: ComponentBreakdown[];
}

export type ToneSandhiRule = "third-tone" | "bu" | "yi";

export interface ToneSandhiItem {
	id: string;
	rule: ToneSandhiRule;
	hanzi: string;
	underlyingPinyin: string;
	spokenPinyin: string;
	underlyingTones: number[];
	spokenTones: number[];
	syllables: string[];
	en: string;
	es: string;
}

export interface DialogueOption {
	id: string;
	hanzi: string;
	pinyin: string;
	syllables: string[];
	tones: number[];
	en: string;
	es: string;
	appropriate: boolean;
}

export interface DialogueTurn {
	id: string;
	speaker: "A" | "B";
	hanzi?: string;
	pinyin?: string;
	syllables?: string[];
	tones?: number[];
	en?: string;
	es?: string;
	promptEn?: string;
	promptEs?: string;
	options?: DialogueOption[];
}

export interface DialogueScene {
	id: string;
	unitId: string;
	level: "HSK 1" | "HSK 1+" | "HSK 2";
	titleHanzi: string;
	titlePinyin: string;
	titleEn: string;
	titleEs: string;
	speakerAEn: string;
	speakerAEs: string;
	speakerBEn: string;
	speakerBEs: string;
	turns: DialogueTurn[];
}
