import { describe, expect, it } from "vitest";
import isolatedTones from "#lib/data/isolated-tones.json";
import {
	getPinyinChartCell,
	PINYIN_ARTICULATION_GROUPS,
	PINYIN_CHART_MATRIX,
	PINYIN_FINALS,
	PINYIN_INITIALS,
} from "#lib/data/pinyin-chart";
import toneSandhi from "#lib/data/tone-sandhi.json";
import type { IsolatedToneItem, ToneSandhiItem } from "#lib/types/catalogs";

const isolatedSet = new Set(
	(isolatedTones as IsolatedToneItem[]).map((item) => item.syllable),
);

describe("Pinyin sound chart matrix", () => {
	it("maps every chart cell to an existing isolated-tones catalog entry", () => {
		expect(PINYIN_CHART_MATRIX.size).toBeGreaterThanOrEqual(390);
		for (const cell of PINYIN_CHART_MATRIX.values()) {
			expect(isolatedSet.has(cell.syllable)).toBe(true);
			expect(cell.tones.length).toBeGreaterThanOrEqual(1);
		}
	});

	it("handles special Mandarin spelling rules (j/q/x/y + ü, n/l + ü, zero initial)", () => {
		expect(getPinyinChartCell("", "er")?.syllable).toBe("er");
		expect(getPinyinChartCell("y", "ü")?.syllable).toBe("yu");
		expect(getPinyinChartCell("y", "üe")?.syllable).toBe("yue");
		expect(getPinyinChartCell("y", "üan")?.syllable).toBe("yuan");
		expect(getPinyinChartCell("y", "ün")?.syllable).toBe("yun");
		expect(getPinyinChartCell("j", "ü")?.syllable).toBe("ju");
		expect(getPinyinChartCell("j", "u")).toBeNull();
		expect(getPinyinChartCell("l", "ü")?.syllable).toBe("luu");
		expect(getPinyinChartCell("n", "ü")?.syllable).toBe("nuu");
		expect(getPinyinChartCell("n", "üe")?.syllable).toBe("nuue");
		expect(getPinyinChartCell("w", "ua")?.syllable).toBe("wa");
		expect(getPinyinChartCell("w", "eng")?.syllable).toBe("weng");
		expect(PINYIN_INITIALS).toContain("zh");
		expect(PINYIN_FINALS).toContain("ong");
	});

	it("provides bilingual articulation guides", () => {
		expect(PINYIN_ARTICULATION_GROUPS.length).toBeGreaterThanOrEqual(6);
		for (const group of PINYIN_ARTICULATION_GROUPS) {
			expect(group.labelEn.trim()).not.toBe("");
			expect(group.labelEs.trim()).not.toBe("");
			expect(group.tipEn.trim()).not.toBe("");
			expect(group.tipEs.trim()).not.toBe("");
		}
	});
});

describe("Tone sandhi catalog", () => {
	const items = toneSandhi as ToneSandhiItem[];

	it("covers all three core sandhi rules cleanly", () => {
		expect(items.length).toBe(18);
		expect(items.filter((item) => item.rule === "third-tone").length).toBe(6);
		expect(items.filter((item) => item.rule === "bu").length).toBe(6);
		expect(items.filter((item) => item.rule === "yi").length).toBe(6);
	});

	it("applies mathematically consistent tone shifts", () => {
		for (const item of items) {
			expect(item.syllables.length).toBe(item.underlyingTones.length);
			expect(item.syllables.length).toBe(item.spokenTones.length);
			if (item.rule === "third-tone") {
				expect(item.underlyingTones).toEqual([3, 3]);
				expect(item.spokenTones).toEqual([2, 3]);
			} else if (item.rule === "bu") {
				expect(item.underlyingTones).toEqual([4, 4]);
				expect(item.spokenTones).toEqual([2, 4]);
			} else if (item.rule === "yi") {
				const second = item.underlyingTones[1];
				expect(item.underlyingTones[0]).toBe(1);
				expect(item.spokenTones[0]).toBe(second === 4 ? 2 : 4);
				expect(item.spokenTones[1]).toBe(second);
			}
		}
	});
});
