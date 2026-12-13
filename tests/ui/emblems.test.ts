import { describe, expect, it } from "vitest";
import StudyEmblem from "#lib/components/emblems/StudyEmblem.svelte";

describe("tactile emblem component", () => {
	it("exports the unified StudyEmblem component", () => {
		expect(StudyEmblem).toBeDefined();
	});
});
