import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import StudyEmblem from "#lib/components/emblems/StudyEmblem.svelte";
import ReviewVisual from "#lib/components/shapes/ReviewVisual.svelte";

describe("StudyEmblem component", () => {
	it("renders title, subtitle, high-contrast due badge, and non-destructive ARIA references", () => {
		const { body } = render(StudyEmblem, {
			props: {
				title: "Daily Review",
				subtitle: "Spaced Repetition",
				badge: "12 Due",
				visual: ReviewVisual,
			},
		});

		expect(body).toContain("Daily Review");
		expect(body).toContain("Spaced Repetition");
		expect(body).toContain("12 Due");
		expect(body).toContain("bg-tone-2-strong");
		expect(body).toContain("aria-labelledby=");
		expect(body).toContain("aria-describedby=");
		expect(body).not.toContain('aria-label="Daily Review"');
		expect(body).toContain("<svg");
	});
});
