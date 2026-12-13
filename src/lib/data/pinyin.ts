const TONE_VOWELS: Record<string, readonly [string, string, string, string]> = {
	a: ["ā", "á", "ǎ", "à"],
	e: ["ē", "é", "ě", "è"],
	o: ["ō", "ó", "ǒ", "ò"],
	i: ["ī", "í", "ǐ", "ì"],
	u: ["ū", "ú", "ǔ", "ù"],
	ü: ["ǖ", "ǘ", "ǚ", "ǜ"],
};

export const CJK_PUNCTUATION = "，。！？、；：“”‘’（）《》";

export function isCjkPunctuation(char: string): boolean {
	return CJK_PUNCTUATION.includes(char);
}

export function syllableToTonePinyin(syllable: string, tone: number): string {
	const normalized = syllable
		.toLowerCase()
		.trim()
		.replace(/uu/g, "ü")
		.replace(/v/g, "ü");
	if (tone < 1 || tone > 4) return normalized;
	const toneIndex = tone - 1;
	if (normalized.includes("a")) {
		return normalized.replace("a", TONE_VOWELS.a?.[toneIndex] ?? "a");
	}
	if (normalized.includes("e")) {
		return normalized.replace("e", TONE_VOWELS.e?.[toneIndex] ?? "e");
	}
	if (normalized.includes("ou")) {
		return normalized.replace("o", TONE_VOWELS.o?.[toneIndex] ?? "o");
	}
	const chars = Array.from(normalized);
	let lastVowelIndex = -1;
	for (let i = chars.length - 1; i >= 0; i--) {
		const ch = chars[i];
		if (ch && ch in TONE_VOWELS) {
			lastVowelIndex = i;
			break;
		}
	}
	if (lastVowelIndex === -1) return normalized;
	const vowel = chars[lastVowelIndex] as string;
	chars[lastVowelIndex] = TONE_VOWELS[vowel]?.[toneIndex] ?? vowel;
	return chars.join("");
}

export interface AlignedSentenceToken {
	char: string;
	pinyin: string | null;
	isPunctuation: boolean;
}

export function alignSentenceTokens(
	hanzi: string,
	syllables: readonly string[],
	tones: readonly number[],
): AlignedSentenceToken[] {
	const tokens: AlignedSentenceToken[] = [];
	let syllableIndex = 0;
	for (const char of Array.from(hanzi)) {
		if (isCjkPunctuation(char)) {
			tokens.push({ char, pinyin: null, isPunctuation: true });
			continue;
		}
		const syllable = syllables[syllableIndex];
		const tone = tones[syllableIndex] ?? 0;
		syllableIndex += 1;
		tokens.push({
			char,
			pinyin: syllable ? syllableToTonePinyin(syllable, tone) : "",
			isPunctuation: false,
		});
	}
	return tokens;
}

export function normalizePinyinSearch(input: string): string {
	return input
		.normalize("NFD")
		.replace(/[\u0300-\u036f]/g, "")
		.toLowerCase()
		.replace(/v/g, "u")
		.replace(/ü/g, "u")
		.trim();
}

export function toneCssVar(tone: number): string {
	if (tone >= 1 && tone <= 4) {
		return `var(--color-tone-${tone})`;
	}
	return "var(--color-tone-neutral)";
}

export function toneBadgeStyle(tone: number): string {
	if (tone === 1) {
		return "background-color: var(--color-tone-1); color: var(--color-ink);";
	}
	if (tone === 2) {
		return "background-color: var(--color-tone-2-strong); color: var(--color-card);";
	}
	if (tone === 3) {
		return "background-color: var(--color-tone-3); color: var(--color-card);";
	}
	if (tone === 4) {
		return "background-color: var(--color-tone-4); color: var(--color-card);";
	}
	return "background-color: var(--color-tone-neutral-strong); color: var(--color-card);";
}
