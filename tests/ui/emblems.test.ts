import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import StudyEmblem from "#lib/components/emblems/StudyEmblem.svelte";
import PathVisual from "#lib/components/shapes/PathVisual.svelte";

describe("StudyEmblem component", () => {
	it("renders title, high-contrast status badge, and non-destructive ARIA references", () => {
		const { body } = render(StudyEmblem, {
			props: {
				title: "Study Path",
				badge: "Start Here",
				visual: PathVisual,
			},
		});

		expect(body).toContain("Study Path");
		expect(body).toContain("Start Here");
		expect(body).toContain("bg-tone-2-strong");
		expect(body).toContain("aria-labelledby=");
		expect(body).toContain("aria-describedby=");
		expect(body).not.toContain('aria-label="Study Path"');
		expect(body).toContain("<svg");
	});
});
