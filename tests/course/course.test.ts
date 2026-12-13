import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { exportDatabaseToJson, importDatabaseFromJson } from "#lib/db/backup";
import { db } from "#lib/db/database";
import { course } from "#lib/state/course.svelte";

describe("guided course progress and backup integration", () => {
	beforeEach(async () => {
		await db.lessonProgress.clear();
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
		expect(course.nextStepAfterActive).toBeNull();
	});

	it("exports and restores lesson progress cleanly in JSON backups", async () => {
		await course.markStepComplete("unit_01", "grammar");
		await course.markStepComplete("unit_01", "tones");

		const exported = await exportDatabaseToJson();
		await db.lessonProgress.clear();
		await course.rehydrate();
		expect(course.completedCount).toBe(0);

		const summary = await importDatabaseFromJson(exported);
		expect(summary.lessonProgress).toBe(2);

		await course.rehydrate();
		expect(course.isStepComplete("unit_01", "grammar")).toBe(true);
		expect(course.isStepComplete("unit_01", "tones")).toBe(true);
	});
});
