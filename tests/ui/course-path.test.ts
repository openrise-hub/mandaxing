import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import CoursePathView from "#lib/components/CoursePathView.svelte";
import HanziStudioView from "#lib/components/HanziStudioView.svelte";
import SentenceBuilder from "#lib/components/SentenceBuilder.svelte";
import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
import { course } from "#lib/state/course.svelte";

describe("Guided Course and contextual study guides", () => {
	it("shows one ordered list with a single available lesson for beginners", () => {
		course.loaded = true;
		const { body } = render(CoursePathView);
		expect(body).toContain("Start Lesson 1");
		expect(body).toContain("Finish Lesson 1 to unlock");
		expect(body.match(/<li\b/g)).toHaveLength(16);
		expect(body).not.toMatch(/Mark done|All Units|Checkpoint|Start Lesson 2/);
	});
	it("keeps optional practice independent of course navigation", () => {
		const { body } = render(StudyGuideBanner, { props: { module: "matrix" } });
		expect(body).toContain("How to use this workspace");
		expect(body).not.toMatch(/Unit 1|Course Path|Mark done/);
	});
	it("renders HanziStudioView with stroke demo, blind recall, radical filter, and character index picker", () => {
		const { body } = render(HanziStudioView);

		expect(body).toContain("Character index");
		expect(body).toContain("Watch demo");
		expect(body).toContain("Blind recall");
		expect(body).toContain("By radical");
		expect(body).toContain('role="progressbar"');
		expect(body).toContain("How to use this workspace");
	});

	it("renders SentenceBuilder with unit filters, grammar tip, and syntax role legend", () => {
		const { body } = render(SentenceBuilder);

		expect(body).toContain("All units (48)");
		expect(body).toContain("Grammar tip:");
		expect(body).toContain("Subject");
		expect(body).toContain("Location");
		expect(body).toContain("How to use this workspace");
	});
});
