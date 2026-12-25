import { render } from "svelte/server";
import { describe, expect, it } from "vitest";
import CoursePathView from "#lib/components/CoursePathView.svelte";
import HanziStudioView from "#lib/components/HanziStudioView.svelte";
import SentenceBuilder from "#lib/components/SentenceBuilder.svelte";
import StudyGuideBanner from "#lib/components/StudyGuideBanner.svelte";
import { course } from "#lib/state/course.svelte";

describe("Guided Course and contextual study guides", () => {
	it("renders CoursePathView with tabs, progress bar, checkpoint launcher, and 6-step checklist", () => {
		const { body } = render(CoursePathView);

		expect(body).toContain("Guided Mandarin Path");
		expect(body).toContain("Units &amp; Checkpoints");
		expect(body).toContain("Progress &amp; Insights");
		expect(body).toContain("Take Unit Checkpoint");
		expect(body).toContain('role="progressbar"');
		expect(body).toContain("Unit 01");
		expect(body).toContain("Sounds, Tones, and First Greetings");
		expect(body).toContain("Unit Grammar Note");
		expect(body).toContain("All Units");
		expect(body).toContain("HSK 2");
		expect(body).toContain("U16");
		expect(body).toContain("Grammar");
		expect(body).toContain("Vocabulary");
		expect(body).toContain("Story");
	});

	it("renders focused Grammar lesson view when activeStep is grammar", () => {
		course.setActiveStep("unit_01", "grammar");
		const { body } = render(CoursePathView);

		expect(body).toContain("1/6 · Grammar");
		expect(body).toContain("Continue to Tones");
		expect(body).toContain("All 16 Units");
		expect(body).toContain("Sounds, Tones, and First Greetings");
		expect(body).not.toContain("Progress &amp; Insights");
		course.clearActiveStep();
	});

	it("renders StudyGuideBanner with how-it-works guide, stepper, goal, and active Next Step handoff", () => {
		course.setActiveStep("unit_01", "vocabulary");
		const { body } = render(StudyGuideBanner, {
			props: { module: "matrix", stepKind: "vocabulary" },
		});

		expect(body).toContain("How to use this workspace");
		expect(body).toContain("Unit 01");
		expect(body).toContain("Next step: Hanzi");
		expect(body).toContain("Course Path");
		expect(body).toContain("Review the unit word bank with audio");
		course.clearActiveStep();
	});

	it("renders beginner prompt in StudyGuideBanner when opening a module directly with 0 progress", () => {
		course.clearActiveStep();
		const { body } = render(StudyGuideBanner, {
			props: { module: "lab", stepKind: "tones" },
		});

		expect(body).toContain("New to Mandarin? Follow Unit 1 step by step.");
		expect(body).toContain("Start Unit 1");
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
