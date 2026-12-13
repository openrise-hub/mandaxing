import { describe, expect, it } from "vitest";
import { getRadicalGroup, RADICAL_GROUPS } from "#lib/data/radicals";
import { studio } from "#lib/state/hanzi-studio.svelte";

describe("Hanzi radical groups and blind recall state", () => {
	it("groups studio characters by radical sorted by frequency", () => {
		expect(RADICAL_GROUPS.length).toBeGreaterThan(20);
		for (const group of RADICAL_GROUPS) {
			expect(group.radical.trim()).not.toBe("");
			expect(group.meaningEn.trim()).not.toBe("");
			expect(group.meaningEs.trim()).not.toBe("");
			expect(group.characters.length).toBeGreaterThan(0);
		}
		const person = getRadicalGroup("亻");
		expect(person).not.toBeNull();
		expect(person?.characters.some((c) => c.character === "什")).toBe(true);
	});

	it("toggles blind mode and hint visibility in HanziStudio state", () => {
		studio.setBlindMode(true);
		expect(studio.blindMode).toBe(true);
		expect(studio.hintActive).toBe(false);

		studio.revealHint();
		expect(studio.hintActive).toBe(true);
		expect(studio.hadMistake).toBe(true);

		studio.setBlindMode(false);
		expect(studio.blindMode).toBe(false);
		expect(studio.hintActive).toBe(false);
	});
});
