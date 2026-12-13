import { describe, expect, it } from "vitest";
import {
	alignSentenceTokens,
	normalizePinyinSearch,
	syllableToTonePinyin,
	toneCssVar,
} from "#lib/data/pinyin";

describe("pinyin helpers", () => {
	it("converts ASCII syllables and tones into tone-marked pinyin", () => {
		expect(syllableToTonePinyin("wo", 3)).toBe("wǒ");
		expect(syllableToTonePinyin("luu", 3)).toBe("lǚ");
		expect(syllableToTonePinyin("men", 0)).toBe("men");
		expect(syllableToTonePinyin("jiao", 4)).toBe("jiào");
	});

	it("aligns per-character ruby pinyin while skipping CJK punctuation", () => {
		const tokens = alignSentenceTokens(
			"我叫李明，他是我的朋友。",
			["wo", "jiao", "li", "ming", "ta", "shi", "wo", "de", "peng", "you"],
			[3, 4, 3, 2, 1, 4, 3, 0, 2, 0],
		);
		expect(tokens.map((token) => [token.char, token.pinyin])).toEqual([
			["我", "wǒ"],
			["叫", "jiào"],
			["李", "lǐ"],
			["明", "míng"],
			["，", null],
			["他", "tā"],
			["是", "shì"],
			["我", "wǒ"],
			["的", "de"],
			["朋", "péng"],
			["友", "you"],
			["。", null],
		]);
	});

	it("normalizes diacritics for case- and tone-insensitive pinyin search", () => {
		expect(normalizePinyinSearch("Jīntiān")).toBe("jintian");
		expect(normalizePinyinSearch("wǒmen")).toBe("women");
		expect(normalizePinyinSearch("lǚ")).toBe("lu");
	});

	it("maps tone 0 to --color-tone-neutral and tones 1-4 to --color-tone-N", () => {
		expect(toneCssVar(0)).toBe("var(--color-tone-neutral)");
		expect(toneCssVar(1)).toBe("var(--color-tone-1)");
		expect(toneCssVar(4)).toBe("var(--color-tone-4)");
	});
});
