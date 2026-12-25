import { describe, expect, it } from "vitest";
import { computeStudyInsights, toLocalDateKey } from "#lib/course/insights";
import { COURSE_UNITS, type CourseUnit } from "#lib/data/course-units";

describe("study insights analytics", () => {
	const unit1 = COURSE_UNITS[0] as CourseUnit;

	it("computes consecutive local-day streaks and 14-day activity buckets", () => {
		const now = new Date(2026, 5, 15, 14, 0, 0);
		const day0 = new Date(2026, 5, 15, 9, 0, 0);
		const day1 = new Date(2026, 5, 14, 18, 0, 0);
		const day2 = new Date(2026, 5, 13, 12, 0, 0);
		const olderDay1 = new Date(2026, 5, 10, 10, 0, 0);
		const olderDay2 = new Date(2026, 5, 9, 10, 0, 0);
		const olderDay3 = new Date(2026, 5, 8, 10, 0, 0);
		const olderDay4 = new Date(2026, 5, 7, 10, 0, 0);

		const insights = computeStudyInsights({
			now,
			nextUnit: unit1,
			calibrations: [
				{
					timestamp: day0,
					syllable: "ma",
					expectedTone: 1,
					accuracyScore: 92,
					passed: true,
				},
				{
					timestamp: day1,
					syllable: "ma",
					expectedTone: 3,
					accuracyScore: 55,
					passed: false,
				},
				{
					timestamp: day1,
					syllable: "hao",
					expectedTone: 3,
					accuracyScore: 65,
					passed: false,
				},
			],
			discriminationTests: [
				{
					timestamp: day2,
					testType: "SINGLE",
					targetPrompt: "mā",
					userSelection: "1",
					correct: true,
					responseTimeMs: 900,
				},
				{
					timestamp: day2,
					testType: "SINGLE",
					targetPrompt: "má",
					userSelection: "3",
					correct: false,
					responseTimeMs: 1100,
				},
				{
					timestamp: olderDay1,
					testType: "SINGLE",
					targetPrompt: "mā",
					userSelection: "1",
					correct: true,
					responseTimeMs: 850,
				},
				{
					timestamp: olderDay2,
					testType: "SINGLE",
					targetPrompt: "mā",
					userSelection: "1",
					correct: true,
					responseTimeMs: 850,
				},
				{
					timestamp: olderDay3,
					testType: "SINGLE",
					targetPrompt: "mā",
					userSelection: "1",
					correct: true,
					responseTimeMs: 850,
				},
				{
					timestamp: olderDay4,
					testType: "SINGLE",
					targetPrompt: "mā",
					userSelection: "1",
					correct: true,
					responseTimeMs: 850,
				},
			],
			characterMastery: [
				{
					character: unit1.targetCharacters[0] ?? "你",
					completedCleanly: true,
					lastPracticed: day0,
				},
			],
			lessonProgress: [
				{
					stepKey: "unit_01:grammar",
					unitId: "unit_01",
					completedAt: day0,
				},
			],
			checkpointResults: [
				{
					unitId: "unit_01",
					bestScore: 7,
					totalQuestions: 8,
					passed: true,
					completedAt: day0,
				},
			],
		});

		expect(insights.currentStreakDays).toBe(3);
		expect(insights.longestStreakDays).toBe(4);
		expect(insights.last14Days.length).toBe(14);
		expect(
			insights.last14Days.find((b) => b.dateKey === toLocalDateKey(now))?.count,
		).toBe(4);
		expect(insights.toneStats.find((s) => s.tone === 3)?.averageAccuracy).toBe(
			60,
		);
		expect(insights.discriminationAccuracy).toBe(83);
		expect(insights.totalActiveDays).toBe(7);
		expect(insights.toneDrillsCount).toBe(9);
		expect(insights.weakSpots.some((spot) => spot.id === "weak-tone-3")).toBe(
			true,
		);
		expect(
			insights.weakSpots.some((spot) => spot.id === `weak-hanzi-${unit1.id}`),
		).toBe(true);
	});
});
