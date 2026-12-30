import { expect, test } from "@playwright/test";
import { blockAudioCdn } from "./helpers";

test("both entry points show one ordered path and prevent skipping ahead", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Study Path", exact: true }).click();
	await expect(page.getByRole("listitem")).toHaveCount(16);
	await expect(page.getByText("Finish Lesson 1 to unlock")).toBeVisible();
	await expect(page.getByRole("button", { name: /^Start Lesson/ })).toHaveCount(
		1,
	);
	await page.goto("/#course/2/6");
	await expect(
		page.getByRole("button", { name: "Start Lesson 1" }),
	).toBeVisible();
	await expect(page.getByText(/Mark done|Checkpoint|All units/i)).toHaveCount(
		0,
	);
});

test("Back returns to the last workspace and the brand goes home", async ({
	page,
}) => {
	await page.goto("/");
	await page.getByRole("button", { name: "Vocabulary", exact: true }).click();
	await page.getByRole("button", { name: /Settings/ }).click();
	await page
		.getByRole("main")
		.getByRole("button", { name: /Back|Home/ })
		.first()
		.click();
	await expect(
		page.getByRole("heading", { name: /Vocabulary Matrix/ }),
	).toBeVisible();
	await page.getByRole("button", { name: "Mandaxing" }).click();
	await expect(
		page.getByRole("button", { name: "Study Path", exact: true }),
	).toBeVisible();
});

test("lessons stay in place and resume after leaving", async ({ page }) => {
	await blockAudioCdn(page);
	await page.goto("/#course");
	await page.getByRole("button", { name: "Start Lesson 1" }).click();
	await expect(page.getByText("1 of 6")).toBeVisible();
	await page.getByRole("button", { name: /Next/ }).click();
	await expect(page.getByText("2 of 6")).toBeVisible();
	await page.getByRole("button", { name: "Back to Study Path" }).click();
	await page.reload();
	await page.getByRole("button", { name: "Resume Lesson 1" }).click();
	await expect(page.getByText("2 of 6")).toBeVisible();
	await page.getByRole("button", { name: "Listen" }).click();
	await expect(page.getByText(/Audio unavailable/)).toBeVisible();
	await page.getByRole("button", { name: "Previous" }).click();
	await expect(page.getByText("1 of 6")).toBeVisible();
});

test("supports keyboard study, translations and browser history", async ({
	page,
}) => {
	await page.setViewportSize({ width: 320, height: 780 });
	await page.goto("/");
	await page.getByRole("button", { name: /^Course/ }).click();
	const start = page.getByRole("button", { name: "Start Lesson 1" });
	await start.focus();
	await page.keyboard.press("Enter");
	await expect(page.getByText("1 of 6")).toBeVisible();
	await page.getByRole("button", { name: "es", exact: true }).click();
	await expect(page.getByText("Conoce los cuatro tonos")).toBeVisible();
	expect(
		await page.evaluate(
			() => document.documentElement.scrollWidth - innerWidth,
		),
	).toBe(0);
	await page.goBack();
	await expect(
		page.getByRole("button", { name: "Empezar lección 1" }),
	).toBeVisible();
	await page.goForward();
	await expect(page.getByText("1 de 6")).toBeVisible();
});
