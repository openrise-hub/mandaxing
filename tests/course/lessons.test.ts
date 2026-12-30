import { expect, it } from "vitest";
import { lessonContent } from "#lib/course/lessons";
import { COURSE_UNITS } from "#lib/data/course-units";
import isolated from "#lib/data/isolated-tones.json";

it.each(COURSE_UNITS)("provides short bilingual activities for $id", (unit) => {
	const { words, passage, sentences, syllable } = lessonContent(unit);
	expect(words.length).toBeGreaterThanOrEqual(6);
	expect(words.length).toBeLessThanOrEqual(8);
	for (const key of ["en", "es", "characters"] as const) {
		expect(new Set(words.map((word) => word[key])).size).toBe(words.length);
	}
	expect(
		isolated.find((item) => item.syllable === syllable)?.tones.length,
	).toBeGreaterThanOrEqual(4);
	expect(sentences).toHaveLength(3);
	for (const sentence of sentences) {
		expect(
			sentence.targetOrder
				.map((id) => sentence.wordPool.find((w) => w.id === id)?.characters)
				.join(""),
		).toBe(sentence.targetCharacters);
	}
	expect(passage.questions).toHaveLength(2);
	expect(passage.sentences.length).toBeGreaterThan(0);
});
