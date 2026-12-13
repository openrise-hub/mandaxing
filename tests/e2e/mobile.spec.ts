import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { interceptAudioCdn } from "./helpers";

const hanziFixture = readFileSync(
	path.join(process.cwd(), "tests", "fixtures", "hanzi", "stroke-fixture.json"),
);

test.describe("Mobile viewport accessibility and layout", () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test("renders mobile dashboard with accessible descriptions and no horizontal overflow", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.goto("/");

		const reviewBtn = page.getByRole("button", {
			name: "Daily Review",
			exact: true,
		});
		await expect(reviewBtn).toBeVisible();
		await expect(reviewBtn).toHaveAccessibleDescription(/Spaced Repetition/);
		await expect(reviewBtn).toHaveAccessibleDescription(/20 Due/);

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test("keeps character popover inside mobile viewport and restores focus on Escape", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.route(
			"https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/**",
			(route) =>
				route.fulfill({
					status: 200,
					contentType: "application/json",
					body: hanziFixture,
				}),
		);
		await page.goto("/");
		await page
			.getByRole("button", { name: "Graded Reader", exact: true })
			.click();

		const triggers = page.locator('[data-slot="popover-trigger"]');
		const targetTrigger = triggers.nth(5);
		await targetTrigger.click();

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		const box = await dialog.boundingBox();
		expect(box).not.toBeNull();
		if (box) {
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(390);
		}

		await page.keyboard.press("Escape");
		await expect(dialog).not.toBeVisible();
		await expect(targetTrigger).toBeFocused();
	});

	test("supports keyboard arrow navigation on Vocabulary Browser tabs", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.goto("/");
		await page.getByRole("button", { name: "Vocabulary", exact: true }).click();

		const wordListTab = page.getByRole("tab", { name: "Word List" });
		const flashcardsTab = page.getByRole("tab", { name: "Flashcards" });
		await wordListTab.focus();
		await page.keyboard.press("ArrowRight");

		await expect(flashcardsTab).toHaveAttribute("aria-selected", "true");
		await expect(
			page.getByRole("button", { name: "Flip", exact: true }),
		).toBeVisible();

		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
});
