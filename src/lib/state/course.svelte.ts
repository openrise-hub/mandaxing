import {
	COURSE_STEP_KINDS,
	COURSE_UNIT_BY_ID,
	COURSE_UNITS,
	type CourseStepKind,
	type CourseUnit,
	makeStepKey,
	TOTAL_COURSE_STEPS,
} from "#lib/data/course-units";
import { db } from "#lib/db/database";

export interface GuidedStepRef {
	unitId: string;
	step: CourseStepKind;
}

class CourseState {
	completedSteps = $state<Set<string>>(new Set());
	activeStep = $state<GuidedStepRef | null>(null);
	loaded = $state(false);

	async init(): Promise<void> {
		if (this.loaded) return;
		await this.rehydrate();
	}

	async rehydrate(): Promise<void> {
		try {
			const rows = await db.lessonProgress.toArray();
			this.completedSteps = new Set(rows.map((row) => row.stepKey));
		} catch {
			this.completedSteps = new Set();
		} finally {
			this.loaded = true;
		}
	}

	isStepComplete(unitId: string, step: CourseStepKind): boolean {
		return this.completedSteps.has(makeStepKey(unitId, step));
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
}

export const course = new CourseState();
