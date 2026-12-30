import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
	COURSE_STEP_KINDS,
	COURSE_UNITS,
	type CourseUnit,
} from "#lib/data/course-units";
import { exportDatabaseToJson, importDatabaseFromJson } from "#lib/db/backup";
import { db } from "#lib/db/database";
import { course } from "#lib/state/course.svelte";

describe("guided course progress and backup integration", () => {
	beforeEach(async () => {
		await db.lessonProgress.clear();
		await db.checkpointResults.clear();
		course.loaded = false;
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
	});

	it("unlocks lessons in order and keeps finished ones available", async () => {
		const first = COURSE_UNITS[0] as CourseUnit;
		const second = COURSE_UNITS[1] as CourseUnit;
		expect(course.available(second)).toBe(false);
		for (const kind of COURSE_STEP_KINDS)
			await course.markStepComplete(first.id, kind);
		await course.rehydrate();
		expect(course.available(second)).toBe(true);
		expect(course.available(first)).toBe(true);
		expect(course.completedLessons).toBe(1);
	});

	it("records checkpoint results preserving bestScore and passed status", async () => {
		await course.recordCheckpointResult("unit_01", 6, 8);
		expect(course.getCheckpointResult("unit_01")?.passed).toBe(true);
		expect(course.passedCheckpointsCount).toBe(1);

		await course.recordCheckpointResult("unit_01", 4, 8);
		expect(course.getCheckpointResult("unit_01")?.bestScore).toBe(6);
		expect(course.getCheckpointResult("unit_01")?.passed).toBe(true);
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
