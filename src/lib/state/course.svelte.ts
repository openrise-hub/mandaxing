import {
	COURSE_STEP_KINDS,
	COURSE_UNITS,
	type CourseStepKind,
	type CourseUnit,
	makeStepKey,
	TOTAL_COURSE_STEPS,
} from "#lib/data/course-units";
import { type CheckpointResultRecord, db } from "#lib/db/database";

export const CHECKPOINT_PASS_RATIO = 0.75;

class CourseState {
	completedSteps = $state<Set<string>>(new Set());
	checkpointResults = $state<Map<string, CheckpointResultRecord>>(new Map());
	storageFailed = $state(false);
	loaded = $state(false);

	async init(): Promise<void> {
		if (this.loaded) return;
		await this.rehydrate();
	}

	async rehydrate(): Promise<void> {
		this.storageFailed = false;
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
			this.storageFailed = true;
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
			this.storageFailed = true;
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

	get lessonCount() {
		return COURSE_UNITS.length;
	}
	get completedLessons() {
		return COURSE_UNITS.filter((unit) => this.isUnitComplete(unit.id)).length;
	}
	available(unit: CourseUnit) {
		return (
			this.loaded &&
			(this.isUnitComplete(unit.id) ||
				unit.order === this.nextRecommendedStep.unit.order)
		);
	}
	resume(unit: CourseUnit) {
		const first = COURSE_STEP_KINDS.findIndex(
			(kind) => !this.isStepComplete(unit.id, kind),
		);
		return first < 0 ? 1 : first + 1;
	}
}

export const course = new CourseState();
