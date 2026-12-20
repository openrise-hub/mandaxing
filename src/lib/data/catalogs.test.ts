import { describe, expect, it } from "vitest";
import type {
	DialogueScene,
	IsolatedToneItem,
	MinimalPairItem,
	TonePairItem,
	WordBankEntry,
	WordBankItem,
} from "#lib/types/catalogs";
import { COURSE_UNITS } from "./course-units";
import dialoguesData from "./dialogues.json";
import gradedPassages from "./graded-passages.json";
import isolatedTones from "./isolated-tones.json";
import minimalPairs from "./minimal-pairs.json";
import syntaxSentences from "./syntax-sentences.json";
import tonePairs from "./tone-pairs.json";
import toneSandhi from "./tone-sandhi.json";
import {
	ALL_STUDIO_CHARACTERS,
	ALL_WORD_BANK_ITEMS,
	hasBreakdown,
	WORD_BANKS,
} from "./word-banks";

const SYLLABLE_PATTERN = /^[a-z]+$/;

const isolated = isolatedTones as IsolatedToneItem[];
const pairs = tonePairs as TonePairItem[];
const minimal = minimalPairs as MinimalPairItem[];

function expectUniqueIds(items: Array<{ id: string }>): void {
	const ids = items.map((item) => item.id);
	expect(new Set(ids).size, "ids must be unique").toBe(ids.length);
}

function expectValidTone(tone: number, context: string): void {
	expect(Number.isInteger(tone), `${context}: tone must be an integer`).toBe(
		true,
	);
	expect(tone, `${context}: tone must be at least 0`).toBeGreaterThanOrEqual(0);
	expect(tone, `${context}: tone must be at most 4`).toBeLessThanOrEqual(4);
}

function expectAudioReadyEntries(items: WordBankItem[]): void {
	expectUniqueIds(items);
	for (const item of items) {
		expect(
			item.syllables.length,
			`${item.id}: syllable/tone length mismatch`,
		).toBe(item.tones.length);
		for (const syllable of item.syllables) {
			expect(syllable, `${item.id}: syllable must be ASCII pinyin`).toMatch(
				SYLLABLE_PATTERN,
			);
		}
		for (const tone of item.tones) {
			expectValidTone(tone, item.id);
		}
		expect(
			item.characters.trim(),
			`${item.id}: characters must not be empty`,
		).not.toBe("");
		expect(item.en.trim(), `${item.id}: en must not be empty`).not.toBe("");
		expect(item.es.trim(), `${item.id}: es must not be empty`).not.toBe("");
	}
}

function expectPhonosemanticBreakdown(items: WordBankEntry[]): void {
	for (const item of items) {
		const characters = Array.from(item.characters);
		expect(
			item.breakdown.length,
			`${item.id}: breakdown must cover every character`,
		).toBe(characters.length);
		for (const [index, entry] of item.breakdown.entries()) {
			expect(
				entry.character,
				`${item.id}: breakdown character mismatch at ${index}`,
			).toBe(characters[index]);
			expect(
				entry.radical.trim(),
				`${item.id}/${entry.character}: radical must not be empty`,
			).not.toBe("");
			expect(
				entry.radicalMeaning.en.trim(),
				`${item.id}/${entry.character}: radicalMeaning.en must not be empty`,
			).not.toBe("");
			expect(
				entry.radicalMeaning.es.trim(),
				`${item.id}/${entry.character}: radicalMeaning.es must not be empty`,
			).not.toBe("");
			if (entry.phonetic === null) {
				expect(
					entry.phoneticHint,
					`${item.id}/${entry.character}: hint must be null without a phonetic`,
				).toBeNull();
			} else {
				expect(
					entry.phonetic.trim(),
					`${item.id}/${entry.character}: phonetic must not be empty`,
				).not.toBe("");
				expect(
					entry.phoneticHint === null ? "" : entry.phoneticHint.trim(),
					`${item.id}/${entry.character}: phonetic needs a reading hint`,
				).not.toBe("");
			}
		}
	}
}

describe("isolated tones catalog", () => {
	it("has unique ids and complete tone variants", () => {
		expectUniqueIds(isolated);
		for (const item of isolated) {
			expect(
				item.syllable,
				`${item.id}: syllable must be ASCII pinyin`,
			).toMatch(SYLLABLE_PATTERN);
			expect(
				item.tones.length,
				`${item.id}: needs at least one tone variant`,
			).toBeGreaterThanOrEqual(1);
			for (const variant of item.tones) {
				expectValidTone(variant.tone, item.id);
				expect(
					variant.pinyin.trim(),
					`${item.id}: pinyin must not be empty`,
				).not.toBe("");
			}
		}
	});

	it("renders ü tone marks cleanly for uu syllables", () => {
		const luu = isolated.find((item) => item.syllable === "luu");
		const nuu = isolated.find((item) => item.syllable === "nuu");
		expect(luu?.tones.map((variant) => variant.pinyin)).toEqual([
			"lǖ",
			"lǘ",
			"lǚ",
			"lǜ",
		]);
		expect(nuu?.tones.map((variant) => variant.pinyin)).toEqual([
			"nǖ",
			"nǘ",
			"nǚ",
			"nǜ",
		]);
		for (const item of isolated) {
			for (const variant of item.tones) {
				expect(variant.pinyin).not.toMatch(/u[ūúǔù]/);
			}
		}
	});

	it("defines valid two-speaker dialogue scenes with audio-ready turns", () => {
		const scenes = dialoguesData as DialogueScene[];
		expect(scenes.length).toBe(16);
		expectUniqueIds(scenes);
		for (const scene of scenes) {
			expect(scene.turns.length).toBeGreaterThanOrEqual(4);
			for (const turn of scene.turns) {
				if (turn.speaker === "A") {
					expect(turn.syllables?.length).toBe(turn.tones?.length);
				} else {
					const opts = turn.options ?? [];
					expect(opts.length).toBeGreaterThanOrEqual(3);
					expect(opts.filter((o) => o.appropriate).length).toBe(1);
					for (const opt of opts) {
						expect(opt.syllables.length).toBe(opt.tones.length);
					}
				}
			}
		}
	});
});

describe("tone pairs catalog", () => {
	it("covers the full 20-pair matrix", () => {
		expect(pairs.length).toBeGreaterThanOrEqual(20);
		expect(toneSandhi.length).toBe(18);
		expect(
			new Set(pairs.map((item) => item.pair)).size,
			"covers all 20 tone pair combinations",
		).toBe(20);
	});

	it("keeps syllables, tones and labels consistent", () => {
		for (const item of pairs) {
			expect(
				item.syllables.length,
				`${item.pair}: syllable/tone length mismatch`,
			).toBe(item.tones.length);
			for (const syllable of item.syllables) {
				expect(syllable, `${item.pair}: syllable must be ASCII pinyin`).toMatch(
					SYLLABLE_PATTERN,
				);
			}
			for (const tone of item.tones) {
				expectValidTone(tone, item.pair);
			}
			const [first, second] = item.tones;
			const labelIsLexical = `${first}+${second}` === item.pair;
			const isSandhiPair = item.pair === "3+3" && first === 2 && second === 3;
			expect(
				labelIsLexical || isSandhiPair,
				`${item.pair}: tones must match the label (3+3 stores its surface sandhi tones)`,
			).toBe(true);
			expect(
				item.hanzi.trim(),
				`${item.pair}: hanzi must not be empty`,
			).not.toBe("");
			expect(item.en.trim(), `${item.pair}: en must not be empty`).not.toBe("");
			expect(item.es.trim(), `${item.pair}: es must not be empty`).not.toBe("");
		}
	});

	it("defines valid two-speaker dialogue scenes with audio-ready turns", () => {
		const scenes = dialoguesData as DialogueScene[];
		expect(scenes.length).toBe(16);
		expectUniqueIds(scenes);
		for (const scene of scenes) {
			expect(scene.turns.length).toBeGreaterThanOrEqual(4);
			for (const turn of scene.turns) {
				if (turn.speaker === "A") {
					expect(turn.syllables?.length).toBe(turn.tones?.length);
				} else {
					const opts = turn.options ?? [];
					expect(opts.length).toBeGreaterThanOrEqual(3);
					expect(opts.filter((o) => o.appropriate).length).toBe(1);
					for (const opt of opts) {
						expect(opt.syllables.length).toBe(opt.tones.length);
					}
				}
			}
		}
	});
});

describe("minimal pairs catalog", () => {
	it("has unique ids and valid A/B variants", () => {
		expectUniqueIds(minimal);
		for (const item of minimal) {
			for (const variant of [item.itemA, item.itemB]) {
				expect(
					variant.syllable,
					`${item.id}: syllable must be ASCII pinyin`,
				).toMatch(SYLLABLE_PATTERN);
				expectValidTone(variant.tone, item.id);
				expect(
					variant.pinyin.trim(),
					`${item.id}: pinyin must not be empty`,
				).not.toBe("");
				expect(
					variant.hanzi.trim(),
					`${item.id}: hanzi must not be empty`,
				).not.toBe("");
				expect(variant.en.trim(), `${item.id}: en must not be empty`).not.toBe(
					"",
				);
				expect(variant.es.trim(), `${item.id}: es must not be empty`).not.toBe(
					"",
				);
			}
		}
	});

	it("defines valid two-speaker dialogue scenes with audio-ready turns", () => {
		const scenes = dialoguesData as DialogueScene[];
		expect(scenes.length).toBe(16);
		expectUniqueIds(scenes);
		for (const scene of scenes) {
			expect(scene.turns.length).toBeGreaterThanOrEqual(4);
			for (const turn of scene.turns) {
				if (turn.speaker === "A") {
					expect(turn.syllables?.length).toBe(turn.tones?.length);
				} else {
					const opts = turn.options ?? [];
					expect(opts.length).toBeGreaterThanOrEqual(3);
					expect(opts.filter((o) => o.appropriate).length).toBe(1);
					for (const opt of opts) {
						expect(opt.syllables.length).toBe(opt.tones.length);
					}
				}
			}
		}
	});
});

describe("word banks registry", () => {
	it("registers all 20 word banks with unique ids and audio-ready entries", () => {
		expect(WORD_BANKS.length).toBe(20);
		expect(ALL_WORD_BANK_ITEMS.length).toBe(444);
		expectAudioReadyEntries(ALL_WORD_BANK_ITEMS);
		for (const bank of WORD_BANKS) {
			expect(bank.items.length).toBeGreaterThan(0);
			if (bank.key !== "pronouns") {
				expectPhonosemanticBreakdown(bank.items.filter(hasBreakdown));
				expect(bank.items.every(hasBreakdown)).toBe(true);
			}
		}
	});

	it("has no legacy lv syllables in audio catalogs", () => {
		const used = new Set(
			[...pairs, ...ALL_WORD_BANK_ITEMS].flatMap((item) => item.syllables),
		);
		expect(used.has("lv")).toBe(false);
	});

	it("deduplicates studio characters across all 8 banks and includes 儿", () => {
		const chars = ALL_STUDIO_CHARACTERS.map((entry) => entry.character);
		expect(new Set(chars).size).toBe(chars.length);
		expect(chars).toContain("儿");
		expect(chars).toContain("我");
		expect(chars).toContain("水");
		expect(chars).toContain("大");
	});
});

describe("graded reader passages", () => {
	const punctuation = "，。！？、；：“”‘’（）《》";

	it("defines dictionary vocabulary entries for every character in every passage", () => {
		for (const passage of gradedPassages) {
			const vocabSet = new Set(passage.vocabulary.map((v) => v.character));
			for (const sentence of passage.sentences) {
				const hanChars = Array.from(sentence.hanzi).filter(
					(char) => !punctuation.includes(char),
				);
				expect(
					sentence.syllables.length,
					`${passage.id}/${sentence.id}: syllable count must match character count`,
				).toBe(hanChars.length);
				for (const char of hanChars) {
					expect(
						vocabSet.has(char),
						`${passage.id}: missing vocabulary entry for ${char}`,
					).toBe(true);
				}
			}
		}
	});

	it("defines comprehension questions for every passage", () => {
		expect(gradedPassages.length).toBe(16);
		for (const passage of gradedPassages) {
			expect(passage.questions.length).toBeGreaterThanOrEqual(2);
			for (const question of passage.questions) {
				expect(question.optionsEn.length).toBe(question.optionsEs.length);
				expect(question.correctIndex).toBeGreaterThanOrEqual(0);
				expect(question.correctIndex).toBeLessThan(question.optionsEn.length);
			}
		}
	});

	it("defines valid two-speaker dialogue scenes with audio-ready turns", () => {
		const scenes = dialoguesData as DialogueScene[];
		expect(scenes.length).toBe(16);
		expectUniqueIds(scenes);
		for (const scene of scenes) {
			expect(scene.turns.length).toBeGreaterThanOrEqual(4);
			for (const turn of scene.turns) {
				if (turn.speaker === "A") {
					expect(turn.syllables?.length).toBe(turn.tones?.length);
				} else {
					const opts = turn.options ?? [];
					expect(opts.length).toBeGreaterThanOrEqual(3);
					expect(opts.filter((o) => o.appropriate).length).toBe(1);
					for (const opt of opts) {
						expect(opt.syllables.length).toBe(opt.tones.length);
					}
				}
			}
		}
	});
});

describe("guided course units and syntax drills", () => {
	it("connects all 16 units cleanly to valid banks, characters, drills, and passages", () => {
		expect(COURSE_UNITS.length).toBe(16);
		const bankKeys = new Set(WORD_BANKS.map((bank) => bank.key));
		const sentenceIds = new Set(syntaxSentences.map((sentence) => sentence.id));
		const passageIds = new Set(gradedPassages.map((passage) => passage.id));
		const studioChars = new Set(
			ALL_STUDIO_CHARACTERS.map((entry) => entry.character),
		);

		expect(syntaxSentences.length).toBe(48);
		for (const unit of COURSE_UNITS) {
			expect(bankKeys.has(unit.wordBank)).toBe(true);
			expect(passageIds.has(unit.passageId)).toBe(true);
			expect(unit.sentenceIds.length).toBeGreaterThanOrEqual(3);
			for (const sentenceId of unit.sentenceIds) {
				expect(sentenceIds.has(sentenceId)).toBe(true);
			}
			for (const character of unit.targetCharacters) {
				expect(
					studioChars.has(character),
					`${unit.id}: target character ${character} must exist in studio catalog`,
				).toBe(true);
			}
		}
	});

	it("defines valid two-speaker dialogue scenes with audio-ready turns", () => {
		const scenes = dialoguesData as DialogueScene[];
		expect(scenes.length).toBe(16);
		expectUniqueIds(scenes);
		for (const scene of scenes) {
			expect(scene.turns.length).toBeGreaterThanOrEqual(4);
			for (const turn of scene.turns) {
				if (turn.speaker === "A") {
					expect(turn.syllables?.length).toBe(turn.tones?.length);
				} else {
					const opts = turn.options ?? [];
					expect(opts.length).toBeGreaterThanOrEqual(3);
					expect(opts.filter((o) => o.appropriate).length).toBe(1);
					for (const opt of opts) {
						expect(opt.syllables.length).toBe(opt.tones.length);
					}
				}
			}
		}
	});
});
