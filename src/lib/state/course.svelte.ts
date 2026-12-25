import {
	COURSE_STEP_KINDS,
	COURSE_UNIT_BY_ID,
	COURSE_UNITS,
	type CourseStepKind,
	type CourseUnit,
	makeStepKey,
	TOTAL_COURSE_STEPS,
} from "#lib/data/course-units";
import { type CheckpointResultRecord, db } from "#lib/db/database";

export interface GuidedStepRef {
	unitId: string;
	step: CourseStepKind;
}

export const CHECKPOINT_PASS_RATIO = 0.75;

class CourseState {
	completedSteps = $state<Set<string>>(new Set());
	checkpointResults = $state<Map<string, CheckpointResultRecord>>(new Map());
	activeStep = $state<GuidedStepRef | null>(null);
	pendingCheckpointUnitId = $state<string | null>(null);
	loaded = $state(false);

	async init(): Promise<void> {
		if (this.loaded) return;
		await this.rehydrate();
	}

	async rehydrate(): Promise<void> {
		try {
			const [rows, checkpoints] = await Promise.all([
				db.lessonProgress.toArray(),
				db.checkpointResults.toArray(),
			]);
			this.completedSteps = new Set(rows.map((row) => row.stepKey));
			this.checkpointResults = new Map(
				checkpoints.map((row) => [row.unitId, row]),
			);
		} catch {
			this.completedSteps = new Set();
			this.checkpointResults = new Map();
		} finally {
			this.loaded = true;
		}
	}

	isStepComplete(unitId: string, step: CourseStepKind): boolean {
		return this.completedSteps.has(makeStepKey(unitId, step));
	}

	getCheckpointResult(unitId: string): CheckpointResultRecord | null {
		return this.checkpointResults.get(unitId) ?? null;
	}

	get passedCheckpointsCount(): number {
		let count = 0;
		for (const result of this.checkpointResults.values()) {
			if (result.passed) count += 1;
		}
		return count;
	}

	async recordCheckpointResult(
		unitId: string,
		score: number,
		totalQuestions: number,
	): Promise<CheckpointResultRecord> {
		const passedAttempt =
			totalQuestions > 0 && score / totalQuestions >= CHECKPOINT_PASS_RATIO;
		const existing = this.checkpointResults.get(unitId);
		const bestScore = Math.max(existing?.bestScore ?? 0, score);
		const passed = Boolean(existing?.passed || passedAttempt);
		const record: CheckpointResultRecord = {
			unitId,
			bestScore,
			totalQuestions,
			passed,
			completedAt: new Date(),
		};
		const nextMap = new Map(this.checkpointResults);
		nextMap.set(unitId, record);
		this.checkpointResults = nextMap;
		try {
			await db.transaction("rw", [db.checkpointResults], async () => {
				const stored = await db.checkpointResults
					.where("unitId")
					.equals(unitId)
					.first();
				if (stored?.id !== undefined) {
					await db.checkpointResults.put({
						...stored,
						bestScore: Math.max(stored.bestScore, score),
						totalQuestions,
						passed: stored.passed || passedAttempt,
						completedAt: record.completedAt,
					});
				} else {
					await db.checkpointResults.add(record);
				}
			});
		} catch {
			return record;
		}
		return record;
	}

	async markStepComplete(unitId: string, step: CourseStepKind): Promise<void> {
		const stepKey = makeStepKey(unitId, step);
		if (this.completedSteps.has(stepKey)) return;
		const next = new Set(this.completedSteps);
		next.add(stepKey);
		this.completedSteps = next;
		try {
			await db.lessonProgress.put({
				stepKey,
				unitId,
				completedAt: new Date(),
			});
		} catch {
			return;
		}
	}

	async toggleStepComplete(
		unitId: string,
		step: CourseStepKind,
	): Promise<void> {
		const stepKey = makeStepKey(unitId, step);
		if (this.completedSteps.has(stepKey)) {
			const next = new Set(this.completedSteps);
			next.delete(stepKey);
			this.completedSteps = next;
			try {
				await db.lessonProgress.where("stepKey").equals(stepKey).delete();
			} catch {
				return;
			}
		} else {
			await this.markStepComplete(unitId, step);
		}
	}

	async checkHanziUnitsComplete(mastered: Set<string>): Promise<void> {
		for (const unit of COURSE_UNITS) {
			if (
				unit.targetCharacters.length > 0 &&
				unit.targetCharacters.every((char) => mastered.has(char))
			) {
				await this.markStepComplete(unit.id, "hanzi");
			}
		}
	}

	async checkSentenceUnitsComplete(solvedIds: Set<string>): Promise<void> {
		for (const unit of COURSE_UNITS) {
			if (
				unit.sentenceIds.length > 0 &&
				unit.sentenceIds.every((id) => solvedIds.has(id))
			) {
				await this.markStepComplete(unit.id, "sentences");
			}
		}
	}

	async markVocabularyCompleteForCategory(categoryKey: string): Promise<void> {
		for (const unit of COURSE_UNITS) {
			if (
				unit.wordBank === categoryKey ||
				unit.secondaryWordBanks?.includes(categoryKey as CourseUnit["wordBank"])
			) {
				await this.markStepComplete(unit.id, "vocabulary");
			}
		}
	}

	async markReaderCompleteForPassage(passageId: string): Promise<void> {
		for (const unit of COURSE_UNITS) {
			if (unit.passageId === passageId) {
				await this.markStepComplete(unit.id, "reader");
			}
		}
	}

	getUnitCompletedCount(unitId: string): number {
		let count = 0;
		for (const step of COURSE_STEP_KINDS) {
			if (this.completedSteps.has(makeStepKey(unitId, step))) {
				count += 1;
			}
		}
		return count;
	}

	isUnitComplete(unitId: string): boolean {
		return this.getUnitCompletedCount(unitId) === COURSE_STEP_KINDS.length;
	}

	get completedCount(): number {
		return this.completedSteps.size;
	}

	get totalSteps(): number {
		return TOTAL_COURSE_STEPS;
	}

	get completionPercent(): number {
		if (TOTAL_COURSE_STEPS === 0) return 0;
		return Math.round((this.completedSteps.size / TOTAL_COURSE_STEPS) * 100);
	}

	get nextRecommendedStep(): { unit: CourseUnit; step: CourseStepKind } {
		for (const unit of COURSE_UNITS) {
			for (const step of COURSE_STEP_KINDS) {
				if (!this.completedSteps.has(makeStepKey(unit.id, step))) {
					return { unit, step };
				}
			}
		}
		const lastUnit = COURSE_UNITS[COURSE_UNITS.length - 1] as CourseUnit;
		return { unit: lastUnit, step: "reader" };
	}

	get nextStepAfterActive(): { unit: CourseUnit; step: CourseStepKind } | null {
		const current = this.activeStep;
		if (!current) return null;
		const unit = COURSE_UNIT_BY_ID.get(current.unitId);
		if (!unit) return null;
		const idx = COURSE_STEP_KINDS.indexOf(current.step);
		if (idx >= 0 && idx < COURSE_STEP_KINDS.length - 1) {
			const nextStep = COURSE_STEP_KINDS[idx + 1];
			if (nextStep) return { unit, step: nextStep };
		}
		const unitIdx = COURSE_UNITS.findIndex((entry) => entry.id === unit.id);
		const nextUnit = COURSE_UNITS[unitIdx + 1];
		if (nextUnit) {
			return { unit: nextUnit, step: "grammar" };
		}
		return null;
	}

	setActiveStep(unitId: string, step: CourseStepKind): void {
		this.activeStep = { unitId, step };
	}

	clearActiveStep(): void {
		this.activeStep = null;
	}

	openCheckpoint(unitId: string): void {
		this.pendingCheckpointUnitId = unitId;
	}

	consumePendingCheckpoint(): string | null {
		const target = this.pendingCheckpointUnitId;
		this.pendingCheckpointUnitId = null;
		return target;
	}
}

export const course = new CourseState();
