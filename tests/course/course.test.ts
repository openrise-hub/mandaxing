import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { COURSE_UNITS, type CourseUnit } from "#lib/data/course-units";
import { exportDatabaseToJson, importDatabaseFromJson } from "#lib/db/backup";
import { db } from "#lib/db/database";
import { course } from "#lib/state/course.svelte";

describe("guided course progress and backup integration", () => {
	beforeEach(async () => {
		await db.lessonProgress.clear();
		await db.checkpointResults.clear();
		course.loaded = false;
		course.clearActiveStep();
		await course.rehydrate();
	});

	it("starts at unit_01 grammar and advances nextRecommendedStep as steps complete", async () => {
		expect(course.completedCount).toBe(0);
		expect(course.nextRecommendedStep.unit.id).toBe("unit_01");
		expect(course.nextRecommendedStep.step).toBe("grammar");

		await course.markStepComplete("unit_01", "grammar");
		expect(course.isStepComplete("unit_01", "grammar")).toBe(true);
		expect(course.getUnitCompletedCount("unit_01")).toBe(1);
		expect(course.nextRecommendedStep.step).toBe("tones");

		await course.toggleStepComplete("unit_01", "grammar");
		expect(course.isStepComplete("unit_01", "grammar")).toBe(false);
		expect(course.completedCount).toBe(0);
	});

	it("auto-completes unit steps from Hanzi mastery, sentences, vocabulary, and reader", async () => {
		const unit1 = COURSE_UNITS[0] as CourseUnit;
		await course.checkHanziUnitsComplete(new Set(unit1.targetCharacters));
		expect(course.isStepComplete("unit_01", "hanzi")).toBe(true);

		await course.checkSentenceUnitsComplete(new Set(unit1.sentenceIds));
		expect(course.isStepComplete("unit_01", "sentences")).toBe(true);

		await course.markVocabularyCompleteForCategory(unit1.wordBank);
		expect(course.isStepComplete("unit_01", "vocabulary")).toBe(true);

		await course.markReaderCompleteForPassage(unit1.passageId);
		expect(course.isStepComplete("unit_01", "reader")).toBe(true);
	});

	it("records checkpoint results preserving bestScore and passed status", async () => {
		await course.recordCheckpointResult("unit_01", 6, 8);
		expect(course.getCheckpointResult("unit_01")?.passed).toBe(true);
		expect(course.passedCheckpointsCount).toBe(1);

		await course.recordCheckpointResult("unit_01", 4, 8);
		expect(course.getCheckpointResult("unit_01")?.bestScore).toBe(6);
		expect(course.getCheckpointResult("unit_01")?.passed).toBe(true);
	});

	it("computes the next step within a unit and rolls over to the next unit", () => {
		course.setActiveStep("unit_01", "vocabulary");
		expect(course.nextStepAfterActive).toMatchObject({
			unit: { id: "unit_01" },
			step: "hanzi",
		});

		course.setActiveStep("unit_01", "reader");
		expect(course.nextStepAfterActive).toMatchObject({
			unit: { id: "unit_02" },
			step: "grammar",
		});

		course.setActiveStep("unit_08", "reader");
		expect(course.nextStepAfterActive).toMatchObject({
			unit: { id: "unit_09" },
			step: "grammar",
		});

		course.setActiveStep("unit_16", "reader");
		expect(course.nextStepAfterActive).toBeNull();
	});

	it("exports and restores lesson progress and checkpoints cleanly in JSON backups", async () => {
		await course.markStepComplete("unit_01", "grammar");
		await course.markStepComplete("unit_01", "tones");
		await course.recordCheckpointResult("unit_01", 7, 8);

		const exported = await exportDatabaseToJson();
		await db.lessonProgress.clear();
		await db.checkpointResults.clear();
		await course.rehydrate();
		expect(course.completedCount).toBe(0);
		expect(course.passedCheckpointsCount).toBe(0);

		const summary = await importDatabaseFromJson(exported);
		expect(summary.lessonProgress).toBe(2);
		expect(summary.checkpointResults).toBe(1);

		await course.rehydrate();
		expect(course.isStepComplete("unit_01", "grammar")).toBe(true);
		expect(course.isStepComplete("unit_01", "tones")).toBe(true);
		expect(course.getCheckpointResult("unit_01")?.bestScore).toBe(7);
	});
});
