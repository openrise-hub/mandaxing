import type { CourseUnit } from "#lib/data/course-units";
import type {
	CharacterMasteryRecord,
	CheckpointResultRecord,
	DiscriminationTestRecord,
	LessonProgressRecord,
	SRSReviewHistoryRecord,
	ToneCalibrationRecord,
} from "#lib/db/database";

export interface DailyActivityBucket {
	dateKey: string;
	count: number;
}

export interface ToneStatSummary {
	tone: 1 | 2 | 3 | 4;
	attempts: number;
	passed: number;
	averageAccuracy: number;
}

export interface WeakSpotRecommendation {
	id: string;
	kind: "tone" | "hanzi" | "review";
	labelEn: string;
	labelEs: string;
	detailEn: string;
	detailEs: string;
	targetView: "lab" | "studio" | "review";
	targetChar?: string;
}

export interface StudyInsights {
	currentStreakDays: number;
	longestStreakDays: number;
	totalActiveDays: number;
	last14Days: DailyActivityBucket[];
	toneStats: ToneStatSummary[];
	discriminationAccuracy: number | null;
	discriminationTotal: number;
	masteredCharactersCount: number;
	completedStepsCount: number;
	passedCheckpointsCount: number;
	totalReviewsCount: number;
	weakSpots: WeakSpotRecommendation[];
}

export interface InsightsInput {
	calibrations: readonly ToneCalibrationRecord[];
	discriminationTests: readonly DiscriminationTestRecord[];
	reviews: readonly SRSReviewHistoryRecord[];
	characterMastery: readonly CharacterMasteryRecord[];
	lessonProgress: readonly LessonProgressRecord[];
	checkpointResults: readonly CheckpointResultRecord[];
	dueCount: number;
	nextUnit: CourseUnit;
	now?: Date;
}

export function toLocalDateKey(date: Date): string {
	const year = date.getFullYear();
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const day = String(date.getDate()).padStart(2, "0");
	return `${year}-${month}-${day}`;
}

function addDays(date: Date, delta: number): Date {
	const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
	copy.setDate(copy.getDate() + delta);
	return copy;
}

export function computeStudyInsights(input: InsightsInput): StudyInsights {
	const now = input.now ?? new Date();
	const dailyCounts = new Map<string, number>();

	const recordEvent = (date: Date | undefined) => {
		if (!date || Number.isNaN(date.getTime())) return;
		const key = toLocalDateKey(date);
		dailyCounts.set(key, (dailyCounts.get(key) ?? 0) + 1);
	};

	for (const c of input.calibrations) recordEvent(c.timestamp);
	for (const d of input.discriminationTests) recordEvent(d.timestamp);
	for (const r of input.reviews) recordEvent(r.reviewTime);
	for (const m of input.characterMastery) recordEvent(m.lastPracticed);
	for (const l of input.lessonProgress) recordEvent(l.completedAt);
	for (const p of input.checkpointResults) recordEvent(p.completedAt);

	const last14Days: DailyActivityBucket[] = [];
	for (let offset = -13; offset <= 0; offset++) {
		const key = toLocalDateKey(addDays(now, offset));
		last14Days.push({
			dateKey: key,
			count: dailyCounts.get(key) ?? 0,
		});
	}

	const todayKey = toLocalDateKey(now);
	const yesterdayKey = toLocalDateKey(addDays(now, -1));
	let currentStreakDays = 0;
	let cursorDate = dailyCounts.has(todayKey)
		? now
		: dailyCounts.has(yesterdayKey)
			? addDays(now, -1)
			: null;
	while (cursorDate) {
		const key = toLocalDateKey(cursorDate);
		if (!dailyCounts.has(key)) break;
		currentStreakDays += 1;
		cursorDate = addDays(cursorDate, -1);
	}

	const sortedDays = [...dailyCounts.keys()].sort();
	let longestStreakDays = 0;
	let runLength = 0;
	let prevDate: Date | null = null;
	for (const key of sortedDays) {
		const [y, m, d] = key.split("-").map(Number);
		const currentDate = new Date(y ?? 0, (m ?? 1) - 1, d ?? 1);
		if (prevDate) {
			const expectedNext = toLocalDateKey(addDays(prevDate, 1));
			runLength = key === expectedNext ? runLength + 1 : 1;
		} else {
			runLength = 1;
		}
		if (runLength > longestStreakDays) {
			longestStreakDays = runLength;
		}
		prevDate = currentDate;
	}

	const toneStats: ToneStatSummary[] = ([1, 2, 3, 4] as const).map((tone) => {
		const matching = input.calibrations.filter(
			(item) => item.expectedTone === tone,
		);
		if (matching.length === 0) {
			return { tone, attempts: 0, passed: 0, averageAccuracy: 0 };
		}
		const sum = matching.reduce((acc, item) => acc + item.accuracyScore, 0);
		const passed = matching.filter((item) => item.passed).length;
		return {
			tone,
			attempts: matching.length,
			passed,
			averageAccuracy: Math.round(sum / matching.length),
		};
	});

	const discriminationTotal = input.discriminationTests.length;
	const discriminationCorrect = input.discriminationTests.filter(
		(item) => item.correct,
	).length;
	const discriminationAccuracy =
		discriminationTotal > 0
			? Math.round((discriminationCorrect / discriminationTotal) * 100)
			: null;

	const masteredSet = new Set(
		input.characterMastery
			.filter((entry) => entry.completedCleanly)
			.map((entry) => entry.character),
	);

	const weakSpots: WeakSpotRecommendation[] = [];

	const attemptedTones = toneStats
		.filter((stat) => stat.attempts > 0)
		.sort((a, b) => a.averageAccuracy - b.averageAccuracy);
	const weakestTone = attemptedTones[0];
	if (weakestTone && weakestTone.averageAccuracy < 85) {
		weakSpots.push({
			id: `weak-tone-${weakestTone.tone}`,
			kind: "tone",
			labelEn: `Tone ${weakestTone.tone} Pitch Accuracy (${weakestTone.averageAccuracy}%)`,
			labelEs: `Precisión del Tono ${weakestTone.tone} (${weakestTone.averageAccuracy}%)`,
			detailEn: `Scored lowest across ${weakestTone.attempts} recorded attempts. Calibrate this contour in Tone Lab.`,
			detailEs: `Tu promedio más bajo en ${weakestTone.attempts} intentos grabados. Practica este contorno en Tonos.`,
			targetView: "lab",
		});
	}

	const unmasteredInUnit = input.nextUnit.targetCharacters.filter(
		(char) => !masteredSet.has(char),
	);
	if (unmasteredInUnit.length > 0) {
		const nextChar = unmasteredInUnit[0];
		weakSpots.push({
			id: `weak-hanzi-${input.nextUnit.id}`,
			kind: "hanzi",
			labelEn: `Unmastered Hanzi: ${unmasteredInUnit.join(" ")}`,
			labelEs: `Caracteres pendientes: ${unmasteredInUnit.join(" ")}`,
			detailEn: `Trace ${unmasteredInUnit.length} remaining characters from Unit ${input.nextUnit.order}.`,
			detailEs: `Traza los ${unmasteredInUnit.length} caracteres pendientes de la Unidad ${input.nextUnit.order}.`,
			targetView: "studio",
			...(nextChar ? { targetChar: nextChar } : {}),
		});
	}

	if (input.dueCount > 0) {
		weakSpots.push({
			id: "weak-srs-due",
			kind: "review",
			labelEn: `${input.dueCount} SRS Cards Ready`,
			labelEs: `${input.dueCount} tarjetas pendientes`,
			detailEn: "Clear due flashcards today to lock in long-term retention.",
			detailEs:
				"Completa tus tarjetas pendientes hoy para consolidar la memoria.",
			targetView: "review",
		});
	}

	return {
		currentStreakDays,
		longestStreakDays,
		totalActiveDays: dailyCounts.size,
		last14Days,
		toneStats,
		discriminationAccuracy,
		discriminationTotal,
		masteredCharactersCount: masteredSet.size,
		completedStepsCount: input.lessonProgress.length,
		passedCheckpointsCount: input.checkpointResults.filter(
			(item) => item.passed,
		).length,
		totalReviewsCount: input.reviews.length,
		weakSpots,
	};
}
