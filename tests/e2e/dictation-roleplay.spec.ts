import { expect, test } from "@playwright/test";
import { interceptAudioCdn } from "./helpers";

test.describe("Dictation mode and interactive dialogue roleplay", () => {
	test("opens Dictation tab, previews numbered pinyin, and switches to Pick Hanzi", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.goto("/");
		await page.getByRole("button", { name: "Vocabulary", exact: true }).click();

		await page.getByRole("tab", { name: "Dictation" }).click();
		await expect(
			page.getByRole("button", { name: "0.75x Slow" }),
		).toBeVisible();

		const input = page.getByRole("textbox", { name: "Type Pinyin" });
		await input.fill("ni3hao3");
		await expect(page.getByText("nǐhǎo")).toBeVisible();

		await page.getByRole("button", { name: "Pick Hanzi" }).click();
		await expect(
			page.getByText("Listen and pick the matching Mandarin word:"),
		).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});

	test("plays through a full two-speaker Dialogue Roleplay scene cleanly", async ({
		page,
	}) => {
		await interceptAudioCdn(page);
		await page.goto("/");
		await page
			.getByRole("button", { name: "Graded Reader", exact: true })
			.click();

		await page.getByRole("tab", { name: "Dialogue Roleplay" }).click();
		await expect(
			page.getByRole("heading", { name: /First Greeting/ }),
		).toBeVisible();

		await page.getByRole("button", { name: /我喝水/ }).click();
		await expect(
			page.getByText(/does not fit the conversation/i),
		).toBeVisible();

		await page.getByRole("button", { name: /你好！我叫李明。/ }).click();
		await expect(page.getByText("你是老师吗？")).toBeVisible();

		await page.getByRole("button", { name: /我不是老师，我是学生。/ }).click();
		await expect(page.getByText("Conversation complete!")).toBeVisible();

		await page.setViewportSize({ width: 390, height: 844 });
		const overflow = await page.evaluate(
			() => document.documentElement.scrollWidth - window.innerWidth,
		);
		expect(overflow).toBeLessThanOrEqual(0);
	});
});
