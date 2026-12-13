export interface VectorPoint {
	x: number;
	y: number;
}

export const HANZI_Y_OFFSET = 900;

export function svgToHanziPoint(point: VectorPoint): VectorPoint {
	return {
		x: point.x,
		y: HANZI_Y_OFFSET - point.y,
	};
}

export function hanziToSvgPoint(point: VectorPoint): VectorPoint {
	return {
		x: point.x,
		y: HANZI_Y_OFFSET - point.y,
	};
}

export const STROKE_EVALUATION = {
	averageDeviationTolerance: 85,
	endpointTolerance: 220,
	sampleCount: 24,
} as const;

export type StrokeEvaluationReason = "valid" | "start" | "end" | "deviation";

export interface StrokeEvaluation {
	valid: boolean;
	reason: StrokeEvaluationReason;
	averageDeviation: number;
	startDistance: number;
	endDistance: number;
}

function pointToSegmentDistance(
	point: VectorPoint,
	start: VectorPoint,
	end: VectorPoint,
): number {
	const dx = end.x - start.x;
	const dy = end.y - start.y;
	const lengthSquared = dx * dx + dy * dy;
	if (lengthSquared === 0) {
		return Math.hypot(point.x - start.x, point.y - start.y);
	}
	const t = Math.max(
		0,
		Math.min(
			1,
			((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared,
		),
	);
	return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

function pointToPolylineDistance(
	point: VectorPoint,
	polyline: VectorPoint[],
): number {
	if (polyline.length === 0) return Number.POSITIVE_INFINITY;
	let minimum = Number.POSITIVE_INFINITY;
	for (let index = 0; index < polyline.length - 1; index += 1) {
		const start = polyline[index];
		const end = polyline[index + 1];
		if (!start || !end) continue;
		minimum = Math.min(minimum, pointToSegmentDistance(point, start, end));
	}
	if (minimum === Number.POSITIVE_INFINITY) {
		const only = polyline[0];
		if (!only) return Number.POSITIVE_INFINITY;
		return Math.hypot(point.x - only.x, point.y - only.y);
	}
	return minimum;
}

function polylineLength(points: VectorPoint[]): number {
	let length = 0;
	for (let index = 0; index < points.length - 1; index += 1) {
		const a = points[index];
		const b = points[index + 1];
		if (!a || !b) continue;
		length += Math.hypot(b.x - a.x, b.y - a.y);
	}
	return length;
}

function resamplePolyline(points: VectorPoint[], count: number): VectorPoint[] {
	if (points.length === 0 || count <= 0) return [];
	if (points.length === 1 || count === 1) {
		return new Array<VectorPoint>(count).fill(points[0] as VectorPoint);
	}
	const total = polylineLength(points);
	if (total === 0) {
		return new Array<VectorPoint>(count).fill(points[0] as VectorPoint);
	}

	const cumulative: number[] = [0];
	for (let index = 0; index < points.length - 1; index += 1) {
		const a = points[index] as VectorPoint;
		const b = points[index + 1] as VectorPoint;
		cumulative.push(
			(cumulative[index] ?? 0) + Math.hypot(b.x - a.x, b.y - a.y),
		);
	}

	const sampled: VectorPoint[] = [];
	let segIndex = 0;
	for (let step = 0; step < count; step += 1) {
		const targetDist = (step / (count - 1)) * total;
		while (
			segIndex < points.length - 2 &&
			(cumulative[segIndex + 1] ?? 0) < targetDist
		) {
			segIndex += 1;
		}
		const segStart = points[segIndex] as VectorPoint;
		const segEnd = points[segIndex + 1] as VectorPoint;
		const d0 = cumulative[segIndex] ?? 0;
		const d1 = cumulative[segIndex + 1] ?? d0;
		const segLen = d1 - d0;
		const ratio = segLen > 0 ? (targetDist - d0) / segLen : 0;
		sampled.push({
			x: segStart.x + (segEnd.x - segStart.x) * ratio,
			y: segStart.y + (segEnd.y - segStart.y) * ratio,
		});
	}
	return sampled;
}

function averageDistanceToPolyline(
	samples: VectorPoint[],
	polyline: VectorPoint[],
): number {
	if (samples.length === 0) return Number.POSITIVE_INFINITY;
	const total = samples.reduce(
		(sum, point) => sum + pointToPolylineDistance(point, polyline),
		0,
	);
	return total / samples.length;
}

function toPoints(median: number[][]): VectorPoint[] {
	return median.flatMap((pair) => {
		const x = pair[0];
		const y = pair[1];
		return typeof x === "number" && typeof y === "number" ? [{ x, y }] : [];
	});
}

export function validateStrokePath(
	path: VectorPoint[],
	median: number[][],
): StrokeEvaluation {
	const target = toPoints(median);
	const first = path[0];
	const last = path[path.length - 1];
	const start = target[0];
	const end = target[target.length - 1];
	if (!first || !last || !start || !end || path.length < 2) {
		return {
			valid: false,
			reason: "deviation",
			averageDeviation: Number.POSITIVE_INFINITY,
			startDistance: Number.POSITIVE_INFINITY,
			endDistance: Number.POSITIVE_INFINITY,
		};
	}

	const startDistance = Math.hypot(first.x - start.x, first.y - start.y);
	const endDistance = Math.hypot(last.x - end.x, last.y - end.y);
	const targetLength = polylineLength(target);
	const effectiveEndpointTolerance = Math.min(
		STROKE_EVALUATION.endpointTolerance,
		Math.max(60, targetLength * 0.45),
	);

	const resampledPath = resamplePolyline(path, STROKE_EVALUATION.sampleCount);
	const resampledTarget = resamplePolyline(
		target,
		STROKE_EVALUATION.sampleCount,
	);
	const forwardDeviation = averageDistanceToPolyline(resampledPath, target);
	const reverseDeviation = averageDistanceToPolyline(resampledTarget, path);
	const averageDeviation = Math.max(forwardDeviation, reverseDeviation);
	const evaluation = { averageDeviation, startDistance, endDistance };

	const directVectorX = end.x - start.x;
	const directVectorY = end.y - start.y;
	const directSpan = Math.hypot(directVectorX, directVectorY);
	if (directSpan > 40) {
		const userVectorX = last.x - first.x;
		const userVectorY = last.y - first.y;
		const dot = directVectorX * userVectorX + directVectorY * userVectorY;
		if (dot <= 0) {
			return { valid: false, reason: "start", ...evaluation };
		}
	}

	if (startDistance > effectiveEndpointTolerance) {
		return { valid: false, reason: "start", ...evaluation };
	}
	if (endDistance > effectiveEndpointTolerance) {
		return { valid: false, reason: "end", ...evaluation };
	}
	if (averageDeviation > STROKE_EVALUATION.averageDeviationTolerance) {
		return { valid: false, reason: "deviation", ...evaluation };
	}
	return { valid: true, reason: "valid", ...evaluation };
}
