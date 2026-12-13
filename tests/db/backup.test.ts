import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import {
	BACKUP_FORMAT_VERSION,
	BackupValidationError,
	exportDatabaseToJson,
	importDatabaseFromJson,
} from "#lib/db/backup";
import { db } from "#lib/db/database";

const DUE = "2026-01-01T00:00:00.000Z";
const TAMPER_STAMP = "2026-01-02T00:00:00.000Z";

async function clearAll(): Promise<void> {
	await db.transaction(
		"rw",
		[
			db.calibrations,
			db.discriminationTests,
			db.preferences,
			db.cards,
			db.reviews,
			db.characterMastery,
			db.lessonProgress,
			db.checkpointResults,
		],
		async () => {
			await Promise.all([
				db.calibrations.clear(),
				db.discriminationTests.clear(),
				db.preferences.clear(),
				db.cards.clear(),
				db.reviews.clear(),
				db.characterMastery.clear(),
				db.lessonProgress.clear(),
				db.checkpointResults.clear(),
			]);
		},
	);
}

async function seedAll(): Promise<void> {
	await db.calibrations.add({
		timestamp: new Date("2026-01-01T10:00:00.000Z"),
		syllable: "ma",
		expectedTone: 3,
		accuracyScore: 90,
		passed: true,
	});
	await db.discriminationTests.add({
		timestamp: new Date("2026-01-01T10:05:00.000Z"),
		testType: "MINIMAL",
		targetPrompt: "bā",
		userSelection: "pā",
		correct: false,
		responseTimeMs: 1200,
	});
	await db.preferences.put({ key: "locale", value: "es" });
	const cardId = await db.cards.add({
		itemType: "word",
		itemId: "wb1_women",
		due: new Date(DUE),
		stability: 0,
		difficulty: 0,
		elapsedDays: 0,
		scheduledDays: 0,
		learningSteps: 0,
		reps: 0,
		lapses: 0,
		state: 0,
	});
	await db.reviews.add({
		cardId,
		reviewTime: new Date("2026-01-01T12:00:00.000Z"),
		rating: 3,
	});
	await db.characterMastery.add({
		character: "什",
		completedCleanly: true,
		lastPracticed: new Date("2026-01-01T12:30:00.000Z"),
	});
}

async function exportAsRecord(): Promise<Record<string, unknown>> {
	const json = await exportDatabaseToJson();
	return JSON.parse(json) as Record<string, unknown>;
}

beforeEach(async () => {
	await clearAll();
});

describe("backup export", () => {
	it("exposes the version 2 stores on the database", async () => {
		await db.open();
		const names = db.tables.map((table) => table.name);
		expect(names).toEqual(
			expect.arrayContaining(["cards", "reviews", "characterMastery"]),
		);
	});

	it("includes every table with the format version and an ISO timestamp", async () => {
		await seedAll();
		const payload = await exportAsRecord();
		expect(payload.version).toBe(BACKUP_FORMAT_VERSION);
		expect(typeof payload.exportedAt).toBe("string");
		expect(Number.isNaN(Date.parse(payload.exportedAt as string))).toBe(false);
		expect((payload.cards as unknown[]).length).toBe(1);
		expect((payload.characterMastery as unknown[]).length).toBe(1);
	});
});

describe("backup round trip", () => {
	it("restores every table without losing records", async () => {
		await seedAll();
		const json = await exportDatabaseToJson();
		await clearAll();
		const summary = await importDatabaseFromJson(json);
		expect(summary).toEqual({
			calibrations: 1,
			discriminationTests: 1,
			preferences: 1,
			cards: 1,
			reviews: 1,
			characterMastery: 1,
			lessonProgress: 0,
			checkpointResults: 0,
		});
		const cards = await db.cards.toArray();
		expect(cards.length).toBe(1);
		expect(cards[0]?.due instanceof Date).toBe(true);
		expect(cards[0]?.due.getTime()).toBe(new Date(DUE).getTime());
		expect(await db.preferences.get("locale")).toEqual({
			key: "locale",
			value: "es",
		});
		expect(await db.reviews.count()).toBe(1);
		expect(await db.characterMastery.count()).toBe(1);
	});
});

describe("backup import validation", () => {
	it("rejects input that is not valid JSON", async () => {
		await expect(importDatabaseFromJson("not json")).rejects.toThrow(
			BackupValidationError,
		);
	});

	it("rejects prototype pollution attempts without touching Object.prototype", async () => {
		const malicious = `{"exportedAt":"${TAMPER_STAMP}","version":${BACKUP_FORMAT_VERSION},"calibrations":[],"discriminationTests":[],"preferences":[],"cards":[],"reviews":[],"characterMastery":[{"__proto__":{"polluted":true},"character":"x","completedCleanly":true,"lastPracticed":"${TAMPER_STAMP}"}]}`;
		await expect(importDatabaseFromJson(malicious)).rejects.toThrow(
			BackupValidationError,
		);
		expect(({} as Record<string, unknown>).polluted).toBeUndefined();
	});

	it("rejects corrupted record types", async () => {
		const badCard = await exportAsRecord();
		(badCard.cards as Record<string, unknown>[]).push({
			itemType: "word",
			itemId: "wb1_women",
			due: 12345,
			stability: 0,
			difficulty: 0,
			elapsedDays: 0,
			scheduledDays: 0,
			reps: 0,
			lapses: 0,
			state: 0,
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(badCard)),
		).rejects.toThrow(BackupValidationError);
		const badReview = await exportAsRecord();
		(badReview.reviews as Record<string, unknown>[]).push({
			cardId: 1,
			reviewTime: TAMPER_STAMP,
			rating: 9,
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(badReview)),
		).rejects.toThrow(BackupValidationError);
	});

	it("rejects unsupported backup versions", async () => {
		const payload = await exportAsRecord();
		payload.version = 1;
		await expect(
			importDatabaseFromJson(JSON.stringify(payload)),
		).rejects.toThrow(BackupValidationError);
	});

	it("leaves existing data untouched when validation fails", async () => {
		await db.preferences.put({ key: "locale", value: "es" });
		const payload = await exportAsRecord();
		(payload.cards as Record<string, unknown>[]).push({
			itemType: "word",
			itemId: "",
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(payload)),
		).rejects.toThrow(BackupValidationError);
		expect(await db.preferences.get("locale")).toEqual({
			key: "locale",
			value: "es",
		});
	});

	it("rejects oversized backup payloads", async () => {
		const oversized = `${" ".repeat(5 * 1024 * 1024 + 10)}{}`;
		await expect(importDatabaseFromJson(oversized)).rejects.toThrow(
			/maximum size/i,
		);
	});

	it("rejects deeply nested JSON without overflowing the call stack", async () => {
		const depth = 64;
		const nested = `${"[".repeat(depth)}0${"]".repeat(depth)}`;
		const json = `{"exportedAt":"${TAMPER_STAMP}","version":${BACKUP_FORMAT_VERSION},"calibrations":${nested},"discriminationTests":[],"preferences":[],"cards":[],"reviews":[],"characterMastery":[]}`;
		await expect(importDatabaseFromJson(json)).rejects.toThrow(
			/nesting depth/i,
		);
	});

	it("rejects tables exceeding the record count limit", async () => {
		const payload = await exportAsRecord();
		const calibrations = payload.calibrations as Record<string, unknown>[];
		for (let i = 0; i < 10_001; i++) {
			calibrations.push({
				timestamp: TAMPER_STAMP,
				syllable: "ma",
				expectedTone: 1,
				accuracyScore: 95,
				passed: true,
			});
		}
		await expect(
			importDatabaseFromJson(JSON.stringify(payload)),
		).rejects.toThrow(BackupValidationError);
	});

	it("rejects accuracy scores above 100 and card difficulty above 10", async () => {
		const badCalibration = await exportAsRecord();
		(badCalibration.calibrations as Record<string, unknown>[]).push({
			timestamp: TAMPER_STAMP,
			syllable: "ma",
			expectedTone: 1,
			accuracyScore: 101,
			passed: true,
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(badCalibration)),
		).rejects.toThrow(BackupValidationError);

		const badCard = await exportAsRecord();
		(badCard.cards as Record<string, unknown>[]).push({
			id: 1,
			itemType: "word",
			itemId: "wb1_wo",
			due: DUE,
			stability: 1,
			difficulty: 11,
			elapsedDays: 0,
			scheduledDays: 0,
			learningSteps: 0,
			reps: 0,
			lapses: 0,
			state: 0,
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(badCard)),
		).rejects.toThrow(BackupValidationError);
	});

	it("enforces the preference key and value allowlist", async () => {
		const unknownKey = await exportAsRecord();
		(unknownKey.preferences as Record<string, unknown>[]).push({
			key: "arbitrary",
			value: "bad",
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(unknownKey)),
		).rejects.toThrow(BackupValidationError);

		const invalidLocale = await exportAsRecord();
		(invalidLocale.preferences as Record<string, unknown>[]).push({
			key: "locale",
			value: "fr",
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(invalidLocale)),
		).rejects.toThrow(BackupValidationError);
	});

	it("rejects reviews referencing missing card IDs", async () => {
		const payload = await exportAsRecord();
		(payload.reviews as Record<string, unknown>[]).push({
			id: 1,
			cardId: 999,
			reviewTime: TAMPER_STAMP,
			rating: 3,
		});
		await expect(
			importDatabaseFromJson(JSON.stringify(payload)),
		).rejects.toThrow(BackupValidationError);
	});

	it("rejects duplicate primary keys and natural unique keys as BackupValidationError", async () => {
		const dupCardKey = await exportAsRecord();
		(dupCardKey.cards as Record<string, unknown>[]).push(
			{
				id: 1,
				itemType: "word",
				itemId: "wb1_wo",
				due: DUE,
				stability: 0,
				difficulty: 0,
				elapsedDays: 0,
				scheduledDays: 0,
				learningSteps: 0,
				reps: 0,
				lapses: 0,
				state: 0,
			},
			{
				id: 2,
				itemType: "word",
				itemId: "wb1_wo",
				due: DUE,
				stability: 0,
				difficulty: 0,
				elapsedDays: 0,
				scheduledDays: 0,
				learningSteps: 0,
				reps: 0,
				lapses: 0,
				state: 0,
			},
		);
		await expect(
			importDatabaseFromJson(JSON.stringify(dupCardKey)),
		).rejects.toThrow(BackupValidationError);

		const dupMastery = await exportAsRecord();
		(dupMastery.characterMastery as Record<string, unknown>[]).push(
			{
				id: 1,
				character: "我",
				completedCleanly: true,
				lastPracticed: TAMPER_STAMP,
			},
			{
				id: 2,
				character: "我",
				completedCleanly: true,
				lastPracticed: TAMPER_STAMP,
			},
		);
		await expect(
			importDatabaseFromJson(JSON.stringify(dupMastery)),
		).rejects.toThrow(BackupValidationError);

		const dupPref = await exportAsRecord();
		(dupPref.preferences as Record<string, unknown>[]).push(
			{ key: "locale", value: "en" },
			{ key: "locale", value: "es" },
		);
		await expect(
			importDatabaseFromJson(JSON.stringify(dupPref)),
		).rejects.toThrow(BackupValidationError);
	});

	it("validates checkpointResults entries and stays backwards compatible when omitted", async () => {
		await seedAll();
		const valid = await exportAsRecord();
		delete valid.checkpointResults;
		const summaryWithout = await importDatabaseFromJson(JSON.stringify(valid));
		expect(summaryWithout.checkpointResults).toBe(0);

		const badUnit = await exportAsRecord();
		badUnit.checkpointResults = [
			{
				unitId: "bad-unit",
				bestScore: 7,
				totalQuestions: 8,
				passed: true,
				completedAt: DUE,
			},
		];
		await expect(
			importDatabaseFromJson(JSON.stringify(badUnit)),
		).rejects.toThrow(BackupValidationError);

		const badScore = await exportAsRecord();
		badScore.checkpointResults = [
			{
				unitId: "unit_01",
				bestScore: 10,
				totalQuestions: 8,
				passed: true,
				completedAt: DUE,
			},
		];
		await expect(
			importDatabaseFromJson(JSON.stringify(badScore)),
		).rejects.toThrow(BackupValidationError);
	});
});

describe("database uniqueness constraints", () => {
	it("enforces unique compound index on cards and unique character on characterMastery", async () => {
		await db.cards.add({
			itemType: "word",
			itemId: "wb1_wo",
			due: new Date(DUE),
			stability: 0,
			difficulty: 0,
			elapsedDays: 0,
			scheduledDays: 0,
			learningSteps: 0,
			reps: 0,
			lapses: 0,
			state: 0,
		});
		await expect(
			db.cards.add({
				itemType: "word",
				itemId: "wb1_wo",
				due: new Date(DUE),
				stability: 0,
				difficulty: 0,
				elapsedDays: 0,
				scheduledDays: 0,
				learningSteps: 0,
				reps: 0,
				lapses: 0,
				state: 0,
			}),
		).rejects.toThrow();

		await db.characterMastery.add({
			character: "我",
			completedCleanly: true,
			lastPracticed: new Date(DUE),
		});
		await expect(
			db.characterMastery.add({
				character: "我",
				completedCleanly: false,
				lastPracticed: new Date(DUE),
			}),
		).rejects.toThrow();
	});
});
