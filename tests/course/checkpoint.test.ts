import { describe, expect, it } from "vitest";
import { buildUnitCheckpoint } from "#lib/course/checkpoint";
import { COURSE_UNITS } from "#lib/data/course-units";

describe("unit checkpoint generator", () => {
	it("generates 8 well-formed multiple-choice questions for every unit", () => {
		for (const unit of COURSE_UNITS) {
			const questions = buildUnitCheckpoint(unit);
			expect(questions.length).toBe(8);
			const kinds = new Set(questions.map((q) => q.kind));
			expect(kinds.has("listening")).toBe(true);
			expect(kinds.has("vocabulary")).toBe(true);
			expect(kinds.has("hanzi")).toBe(true);
			expect(kinds.has("comprehension")).toBe(true);

			for (const q of questions) {
				expect(q.optionsEn.length).toBeGreaterThanOrEqual(3);
				expect(q.optionsEn.length).toBe(q.optionsEs.length);
				expect(q.correctIndex).toBeGreaterThanOrEqual(0);
				expect(q.correctIndex).toBeLessThan(q.optionsEn.length);
				expect(new Set(q.optionsEn).size).toBe(q.optionsEn.length);
				expect(new Set(q.optionsEs).size).toBe(q.optionsEs.length);
				expect(q.promptEn.trim()).not.toBe("");
				expect(q.promptEs.trim()).not.toBe("");
			}
		}
	});
});
