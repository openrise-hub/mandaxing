<script lang="ts">
	import { Toggle, ToggleGroup } from "@ui-sdk/svelte/toggle";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import type { Locale } from "#lib/i18n/types";

	const options: Locale[] = ["en", "es"];

	function handleChange(values: string[]): void {
		const next = values[0];
		if (next === "en" || next === "es") {
			void i18n.setLocale(next);
		}
	}
</script>

<ToggleGroup
	deselectable={false}
	value={[i18n.locale]}
	onValueChange={handleChange}
	aria-label={t().common.language}
	class="border-[1.5px] border-ink bg-panel p-[2px] m-0 inline-flex items-center select-none shadow-[2px_2px_0_0_var(--color-ink)]"
>
	{#each options as option (option)}
		<Toggle
			value={option}
			class="px-2 py-1 sm:px-2.5 font-mono text-xs uppercase cursor-pointer transition-colors border border-transparent bg-transparent font-medium text-ink-muted hover:text-ink data-pressed:bg-card data-pressed:font-bold data-pressed:text-ink data-pressed:border-ink data-pressed:shadow-[1px_1px_0_0_var(--color-ink)]"
		>
			{option}
		</Toggle>
	{/each}
</ToggleGroup>
