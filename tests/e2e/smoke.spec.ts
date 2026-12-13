import { expect, test } from "@playwright/test";
import { blockAudioCdn, interceptAudioCdn } from "./helpers";

test("loads the lab and switches between all three modes", async ({ page }) => {
	await interceptAudioCdn(page);
	await page.goto("/");
	await page.getByRole("button", { name: "Tones", exact: true }).click();

	await expect(
		page.getByRole("heading", { name: "Pinyin and Tones" }),
	).toBeVisible();

	await page.getByRole("button", { name: "Tone Pairs" }).click();
	await expect(page.getByText("jīntiān")).toBeVisible();

	await page.getByRole("button", { name: "Minimal Pairs" }).click();
	await expect(page.getByText("bā / pā")).toBeVisible();
});

test("persists the language choice across reloads", async ({ page }) => {
	await interceptAudioCdn(page);
	await page.goto("/");
	await page.getByRole("button", { name: "Tones", exact: true }).click();

	await page.getByRole("button", { name: "es", exact: true }).click();
	await expect(
		page.getByRole("heading", { name: "Tonos y Pinyin" }),
	).toBeVisible();
	await expect
		.poll(async () =>
			page.evaluate(
				() =>
					new Promise((resolve) => {
						const req = indexedDB.open("mandaxing");
						req.onerror = () => resolve(null);
						req.onsuccess = () => {
							const db = req.result;
							if (!db.objectStoreNames.contains("preferences")) {
								resolve(null);
								return;
							}
							const tx = db.transaction("preferences", "readonly");
							const getReq = tx.objectStore("preferences").get("locale");
							getReq.onsuccess = () => resolve(getReq.result?.value ?? null);
							getReq.onerror = () => resolve(null);
						};
					}),
			),
		)
		.toBe("es");

	await page.reload();
	await expect(
		page.getByRole("heading", { name: "Tonos y Pinyin" }),
	).toBeVisible();
});

test("disables playback honestly when the CDN has no audio", async ({
	page,
}) => {
	await blockAudioCdn(page);
	await page.goto("/");
	await page.getByRole("button", { name: "Tones", exact: true }).click();
	await page.getByRole("button", { name: /Speak and Match/i }).click();

	const controlListen = page
		.getByRole("button", { name: "Listen", exact: true })
		.first();
	await controlListen.click();
	await expect(page.getByText("Audio unavailable").first()).toBeVisible();
	await expect(controlListen).toBeDisabled();
});
