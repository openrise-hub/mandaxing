import { describe, expect, it } from "vitest";
import {
	hanziToSvgPoint,
	STROKE_EVALUATION,
	svgToHanziPoint,
	type VectorPoint,
	validateStrokePath,
} from "#lib/vector/stroke-evaluator";

const HORIZONTAL_MEDIAN: number[][] = [
	[100, 500],
	[500, 500],
	[900, 500],
];

function horizontalPath(y: number): VectorPoint[] {
	const points: VectorPoint[] = [];
	for (let index = 0; index <= 10; index += 1) {
		points.push({ x: 100 + index * 80, y });
	}
	return points;
}

describe("stroke path evaluation", () => {
	it("accepts a path that follows the median", () => {
		const result = validateStrokePath(horizontalPath(500), HORIZONTAL_MEDIAN);
		expect(result.valid).toBe(true);
		expect(result.reason).toBe("valid");
		expect(result.averageDeviation).toBeLessThanOrEqual(
			STROKE_EVALUATION.averageDeviationTolerance,
		);
	});

	it("rejects a reversed stroke", () => {
		const reversed = [...horizontalPath(500)].reverse();
		const result = validateStrokePath(reversed, HORIZONTAL_MEDIAN);
		expect(result.valid).toBe(false);
	});

	it("rejects a path that drifts off the median", () => {
		const result = validateStrokePath(horizontalPath(650), HORIZONTAL_MEDIAN);
		expect(result.valid).toBe(false);
		expect(result.reason).toBe("deviation");
		expect(result.averageDeviation).toBe(150);
	});

	it("rejects a path that does not start at the median start", () => {
		const shifted = horizontalPath(500).map((point) => ({
			x: point.x + 300,
			y: point.y,
		}));
		const result = validateStrokePath(shifted, HORIZONTAL_MEDIAN);
		expect(result.valid).toBe(false);
		expect(result.reason).toBe("start");
	});

	it("rejects an empty path", () => {
		const result = validateStrokePath([], HORIZONTAL_MEDIAN);
		expect(result.valid).toBe(false);
	});

	it("rejects a 2-point straight shortcut on a bent stroke", () => {
		const hookMedian: number[][] = [
			[100, 800],
			[800, 800],
			[800, 200],
		];
		const shortcut: VectorPoint[] = [
			{ x: 100, y: 800 },
			{ x: 800, y: 200 },
		];
		const result = validateStrokePath(shortcut, hookMedian);
		expect(result.valid).toBe(false);
		expect(result.reason).toBe("deviation");
	});

	it("rejects a reversed short stroke shorter than endpointTolerance", () => {
		const shortMedian: number[][] = [
			[400, 500],
			[580, 500],
		];
		const reversedShort: VectorPoint[] = [
			{ x: 580, y: 500 },
			{ x: 490, y: 500 },
			{ x: 400, y: 500 },
		];
		const result = validateStrokePath(reversedShort, shortMedian);
		expect(result.valid).toBe(false);
	});

	it("flips MakeMeAHanzi Y-up coordinates into upright SVG space and back", () => {
		const dataTop = { x: 200, y: 800 };
		const svgTop = hanziToSvgPoint(dataTop);
		expect(svgTop).toEqual({ x: 200, y: 100 });
		expect(svgToHanziPoint(svgTop)).toEqual(dataTop);
	});
});
