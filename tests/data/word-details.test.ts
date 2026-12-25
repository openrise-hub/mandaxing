import { describe, expect, it } from "vitest";
import { WORD_BANKS } from "#lib/data/word-banks";
import {
	findWordExamples,
	getWordCharacters,
	getWordUnits,
} from "#lib/data/word-details";

describe("word bank grouping and detail lookups", () => {
	it("splits all 20 word banks evenly into word types and topics", () => {
		const wordTypes = WORD_BANKS.filter((bank) => bank.group === "word-type");
		const topics = WORD_BANKS.filter((bank) => bank.group === "topic");
		expect(wordTypes).toHaveLength(10);
		expect(topics).toHaveLength(10);
	});

	it("finds deduplicated example sentences containing a target word", () => {
		const examples = findWordExamples("我");
		expect(examples.length).toBeGreaterThan(0);
		expect(examples.length).toBeLessThanOrEqual(3);
		for (const example of examples) {
			expect(example.hanzi).toContain("我");
			expect(example.pinyin.length).toBeGreaterThan(0);
			expect(example.en.length).toBeGreaterThan(0);
		}
		const unique = new Set(examples.map((example) => example.hanzi));
		expect(unique.size).toBe(examples.length);
	});

	it("extracts unique CJK character entries for multi-character words", () => {
		const chars = getWordCharacters("你好");
		expect(chars.map((entry) => entry.character)).toEqual(["你", "好"]);
	});

	it("finds course units teaching a given word bank category", () => {
		const units = getWordUnits("greetings");
		expect(units.some((unit) => unit.id === "unit_01")).toBe(true);
	});
});
