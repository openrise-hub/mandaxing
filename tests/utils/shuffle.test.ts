import { describe, expect, it } from "vitest";
import { shuffle } from "#lib/utils/shuffle";

describe("Fisher-Yates shuffle", () => {
	it("preserves every element without mutating the source array", () => {
		const source = [1, 2, 3, 4, 5, 6];
		const shuffled = shuffle(source, () => 0.25);
		expect(source).toEqual([1, 2, 3, 4, 5, 6]);
		expect([...shuffled].sort((a, b) => a - b)).toEqual(source);
		expect(shuffled).not.toEqual(source);
	});
});
