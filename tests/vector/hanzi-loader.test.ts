import { afterEach, describe, expect, it, vi } from "vitest";
import {
	fetchHanziData,
	getHanziDataUrl,
	HanziDataUnavailableError,
} from "#lib/vector/hanzi-loader";

afterEach(() => {
	vi.unstubAllGlobals();
});

describe("hanzi-loader hardening", () => {
	it("rejects non-Han and path-traversal inputs", () => {
		expect(() => getHanziDataUrl("../etc")).toThrow(HanziDataUnavailableError);
		expect(() => getHanziDataUrl("你好")).toThrow(HanziDataUnavailableError);
		expect(() => getHanziDataUrl("")).toThrow(HanziDataUnavailableError);
	});

	it("does not cache malformed JSON responses", async () => {
		const cache = {
			match: vi.fn(async () => undefined),
			put: vi.fn(async () => undefined),
		};
		vi.stubGlobal("caches", { open: vi.fn(async () => cache) });
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => new Response("{bad", { status: 200 })),
		);

		await expect(fetchHanziData("我")).rejects.toBeInstanceOf(
			HanziDataUnavailableError,
		);
		expect(cache.put).not.toHaveBeenCalled();
	});

	it("survives cache quota errors and sets a fetch AbortSignal", async () => {
		const validPayload = JSON.stringify({
			strokes: ["M 0 0 L 100 100"],
			medians: [
				[
					[0, 0],
					[100, 100],
				],
			],
		});
		const cache = {
			match: vi.fn(async () => {
				throw new DOMException("blocked", "SecurityError");
			}),
			put: vi.fn(async () => {
				throw new DOMException("quota", "QuotaExceededError");
			}),
		};
		const fetchMock = vi.fn(
			async () => new Response(validPayload, { status: 200 }),
		);
		vi.stubGlobal("caches", { open: vi.fn(async () => cache) });
		vi.stubGlobal("fetch", fetchMock);

		const data = await fetchHanziData("我");
		expect(data.strokes).toHaveLength(1);
		expect(fetchMock.mock.calls[0]?.[1]?.signal).toBeInstanceOf(AbortSignal);
	});
});
