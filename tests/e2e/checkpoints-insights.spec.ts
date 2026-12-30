import { expect, test } from "@playwright/test";
import { interceptAudioCdn } from "./helpers";

test.describe("Course progress and free practice", () => {
	test.beforeEach(async ({ page }) => {
		await interceptAudioCdn(page);
		await page.goto("/");
	});

	test("keeps optional practice separate and opens progress on mobile", async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page
			.getByRole("button", { name: "Graded Reader", exact: true })
			.click();
		await page.getByRole("button", { name: "To a restaurant" }).click();
		await page.getByRole("button", { name: /^Course/ }).click();
		await expect(
			page.getByRole("button", { name: "Start Lesson 1" }),
		).toBeVisible();
		await page.getByRole("button", { name: "Progress", exact: true }).click();
		await expect(
			page.getByRole("heading", { name: "14-Day Study Activity" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Recommended Focus" }),
		).toBeVisible();
		expect(
			await page.evaluate(
				() => document.documentElement.scrollWidth - window.innerWidth,
			),
		).toBeLessThanOrEqual(0);
		await page.getByRole("button", { name: "Back to Study Path" }).click();
		await page.getByRole("button", { name: "Back", exact: true }).click();
		await expect(
			page.getByRole("tablist", { name: "Graded Reader" }),
		).toBeVisible();
	});
});
