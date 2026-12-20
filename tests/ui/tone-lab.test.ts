import { render } from "svelte/server";
import { Rating } from "ts-fsrs";
import { describe, expect, it } from "vitest";
import PitchCanvas from "#lib/components/PitchCanvas.svelte";
import RatingControlBar from "#lib/components/RatingControlBar.svelte";
import ToneLabView from "#lib/components/ToneLabView.svelte";
import { lab } from "#lib/state/tone-lab.svelte";

describe("ToneLabView, PitchCanvas, and RatingControlBar components", () => {
	it("renders ToneLabView with toggle-group mode controls and accessible tone badges", () => {
		lab.setMode("single");
		const { body } = render(ToneLabView);

		expect(body).toContain("Pinyin and Tones");
		expect(body).toContain('data-slot="toggle-group"');
		expect(body).toContain("Single Tones");
		expect(body).toContain("Tone Pairs");
		expect(body).toContain("Minimal Pairs");
		expect(body).toContain("Pinyin Chart");
		expect(body).toContain("Tone Sandhi");
		expect(body).toContain("color: var(--color-ink);");
		expect(body).toContain("--color-tone-2-strong");
		expect(body).toContain("--color-tone-neutral-strong");
		expect(body).toContain("Syllable Dictionary");
	});

	it("renders PitchCanvas with img role, localized aria-label, and sample count", () => {
		const { body } = render(PitchCanvas, {
			props: {
				reference: [],
				user: [
					{ timeMs: 0, frequency: 220 },
					{ timeMs: 20, frequency: 230 },
				],
				highlightTones: [1],
			},
		});

		expect(body).toContain('role="img"');
		expect(body).toContain(
			'aria-label="Pitch contour graph comparing reference and voice pitch"',
		);
		expect(body).toContain('data-samples="2"');
	});

	it("renders RatingControlBar with high-contrast Hard button fill", () => {
		const { body } = render(RatingControlBar, {
			props: {
				previews: [
					{ rating: Rating.Again, intervalMinutes: 1 },
					{ rating: Rating.Hard, intervalMinutes: 10 },
					{ rating: Rating.Good, intervalMinutes: 1440 },
					{ rating: Rating.Easy, intervalMinutes: 4320 },
				],
				onGrade: () => {},
			},
		});

		expect(body).toContain("bg-tone-2-strong");
		expect(body).not.toContain("bg-tone-2 ");
		expect(body).toContain("Hard");
		expect(body).toContain("1 day");
	});

	it("initializes with valid default mode and stimuli", () => {
		expect(lab.mode).toBeDefined();
		expect(lab.wordItems.length).toBeGreaterThan(0);
	});

	it("allows mode switching between single, pairs, and minimal", () => {
		lab.setMode("pairs");
		expect(lab.mode).toBe("pairs");
		lab.setMode("minimal");
		expect(lab.mode).toBe("minimal");
		lab.setMode("single");
		expect(lab.mode).toBe("single");
	});
});
