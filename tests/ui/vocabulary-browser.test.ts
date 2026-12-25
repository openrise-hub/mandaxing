import { render } from "svelte/server";
import { beforeEach, describe, expect, it } from "vitest";
import VocabularyBrowser from "#lib/components/VocabularyBrowser.svelte";
import { CATEGORIES, wordMatrix } from "#lib/state/word-matrix.svelte";

describe("Vocabulary Browser and Word Matrix", () => {
	beforeEach(() => {
		wordMatrix.selectedCategory = "pronouns";
		wordMatrix.searchQuery = "";
	});

	it("renders VocabularyBrowser with ui-sdk Tabs, category ToggleGroup, and word table", () => {
		const { body } = render(VocabularyBrowser);

		expect(body).toContain("Vocabulary Matrix");
		expect(body).not.toContain("outline-none");
		expect(body).toContain('data-slot="tabs-list"');
		expect(body).toContain('role="tablist"');
		expect(body).toContain('role="tab"');
		expect(body).toContain('role="tabpanel"');
		expect(body).toContain('data-slot="toggle-group"');
		expect(body).toContain("Dictation");
		expect(body).toContain("All Levels");
		expect(body).toContain("HSK 2");
		expect(body).toContain("Word Types");
		expect(body).toContain("Topics");
		expect(body).toContain("Pronouns");
		expect(body).toContain("我");
		expect(body).toContain("wǒ");
	});

	it("has 20 populated grammatical categories across HSK 1 and HSK 2", () => {
		expect(CATEGORIES).toHaveLength(20);
		expect(CATEGORIES.filter((cat) => cat.level === "HSK 1")).toHaveLength(12);
		expect(CATEGORIES.filter((cat) => cat.level === "HSK 2")).toHaveLength(8);
		for (const cat of CATEGORIES) {
			expect(cat.items.length).toBeGreaterThan(0);
		}
	});

	it("filters words according to search query", () => {
		wordMatrix.selectedCategory = "pronouns";
		const initialCount = wordMatrix.filteredWords.length;
		expect(initialCount).toBeGreaterThan(0);

		wordMatrix.searchQuery = "我";
		expect(wordMatrix.filteredWords).toHaveLength(2);
		expect(wordMatrix.filteredWords[0]?.characters).toBe("我");

		wordMatrix.searchQuery = "nonexistent_query_xyz";
		expect(wordMatrix.filteredWords).toHaveLength(0);
	});

	it("switches category and updates active category meta", () => {
		wordMatrix.selectedCategory = "numbers";
		expect(wordMatrix.activeCategory.key).toBe("numbers");
		expect(wordMatrix.filteredWords.length).toBeGreaterThanOrEqual(10);
	});

	it("provides complete properties for study modes across all categories", () => {
		for (const cat of CATEGORIES) {
			for (const item of cat.items) {
				expect(item.id).toBeTruthy();
				expect(item.characters).toBeTruthy();
				expect(item.pinyin).toBeTruthy();
				expect(item.en).toBeTruthy();
				expect(item.es).toBeTruthy();
				expect(Array.isArray(item.tones)).toBe(true);
			}
		}
	});
});
