import { describe, expect, it } from "vitest";
import {
	checkPinyinAnswer,
	numberedPinyinToDiacritics,
} from "#lib/data/pinyin";

describe("numbered pinyin conversion and dictation checking", () => {
	it("converts numbered pinyin tokens including ü/v and neutral tone 5 into diacritics", () => {
		expect(numberedPinyinToDiacritics("ni3hao3")).toBe("nǐhǎo");
		expect(numberedPinyinToDiacritics("ni3 hao3")).toBe("nǐ hǎo");
		expect(numberedPinyinToDiacritics("lv4cha2")).toBe("lǜchá");
		expect(numberedPinyinToDiacritics("xie4xie5")).toBe("xièxie");
		expect(numberedPinyinToDiacritics("lu:3")).toBe("lǚ");
	});

	it("evaluates dictation answers distinguishing exact tone matches from base syllable matches", () => {
		const target = {
			syllables: ["ni", "hao"],
			tones: [3, 3],
			pinyin: "nǐhǎo",
		};
		expect(checkPinyinAnswer("ni3hao3", target).exactMatch).toBe(true);
		expect(checkPinyinAnswer("nǐ hǎo", target).exactMatch).toBe(true);

		const wrongTone = checkPinyinAnswer("ni2hao4", target);
		expect(wrongTone.exactMatch).toBe(false);
		expect(wrongTone.syllablesMatch).toBe(true);
		expect(wrongTone.tonesMatch).toBe(false);

		const wrongWord = checkPinyinAnswer("ma1ma", target);
		expect(wrongWord.exactMatch).toBe(false);
		expect(wrongWord.syllablesMatch).toBe(false);

		const luuTarget = {
			syllables: ["luu", "cha"],
			tones: [4, 2],
			pinyin: "lǜchá",
		};
		expect(checkPinyinAnswer("lv4 cha2", luuTarget).exactMatch).toBe(true);
	});
});
