import { expect, test } from "@playwright/test";
import { interceptAudioCdn } from "./helpers";

test.describe("Unit checkpoints, insights, and automatic step progress", () => {
	test.beforeEach(async ({ page }) => {
		await interceptAudioCdn(page);
		await page.goto("/");
	});

	test("completes a Unit Checkpoint, records score, and renders Progress & Insights cleanly", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "All 16 Units" }).click();
		await page.getByRole("button", { name: "Take Unit Checkpoint" }).click();

		await expect(
			page.getByRole("heading", { name: /Unit Checkpoint:/ }),
		).toBeVisible();

		for (let i = 0; i < 8; i++) {
			await expect(page.getByText(`Question ${i + 1} / 8`)).toBeVisible();
			const grid = page.locator("article .grid button");
			await grid.first().click();
			if (i < 7) {
				await page.getByRole("button", { name: "Next", exact: true }).click();
			} else {
				await page.getByRole("button", { name: "Finish Checkpoint" }).click();
			}
		}

		await expect(page.getByText(/\/ 8$/)).toBeVisible();
		await page.getByRole("button", { name: "Back to Unit" }).last().click();
		await expect(page.getByText(/Checkpoint \d\/8/)).toBeVisible();

		await page.getByRole("tab", { name: "Progress & Insights" }).click();
		await expect(
			page.getByRole("heading", { name: "14-Day Study Activity" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Recommended Focus" }),
		).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test("automatically marks Reader step complete when answering story comprehension questions", async ({
		page,
	}) => {
		await page.getByRole("button", { name: "All 16 Units" }).click();
		await page
			.getByRole("button", { name: /Practice/i })
			.nth(4)
			.click();

		await page.getByRole("button", { name: "Anna" }).click();
		await page.getByRole("button", { name: "A student" }).click();
		await expect(page.getByText("Done ✓")).toBeVisible();

		await page.getByRole("button", { name: /Course Path/i }).click();
		await expect(page.getByText("1 / 96 steps")).toBeVisible();
	});
});
