import { describe, expect, it } from "vitest";
import { formatCount, formatUnit } from "#lib/i18n/plural";

describe("Intl plural helpers", () => {
	it("formats English singular and plural counts including thousands", () => {
		expect(formatCount("en", 0, "word", "words")).toBe("0 words");
		expect(formatCount("en", 1, "word", "words")).toBe("1 word");
		expect(formatCount("en", 2, "word", "words")).toBe("2 words");
		expect(formatCount("en", 1000, "word", "words")).toBe("1,000 words");
	});

	it("formats Spanish singular and plural counts", () => {
		expect(formatCount("es", 0, "día", "días")).toBe("0 días");
		expect(formatCount("es", 1, "día", "días")).toBe("1 día");
		expect(formatCount("es", 2, "día", "días")).toBe("2 días");
		expect(formatUnit("es", 1000, "intento", "intentos")).toBe("intentos");
	});

	it("returns just the unit for split display layouts", () => {
		expect(formatUnit("en", 0, "day", "days")).toBe("days");
		expect(formatUnit("en", 1, "day", "days")).toBe("day");
		expect(formatUnit("en", 1.5, "second", "seconds")).toBe("seconds");
	});
});
