<script lang="ts">
	import {
		Collapsible,
		CollapsiblePanel,
		CollapsibleTrigger,
	} from "@ui-sdk/svelte/collapsible";
	import { t } from "#lib/i18n/index.svelte";

	type GuideModule =
		| "lab"
		| "studio"
		| "sentences"
		| "matrix"
		| "reader";

	let { module }: { module: GuideModule } = $props();
	let guide = $derived(t().course.guides[module]);
</script>

<div>
	<Collapsible class="mech-card bg-card">
		<CollapsibleTrigger class="w-full px-4 py-2.5 min-h-9 flex items-center justify-between gap-3 text-left cursor-pointer group">
			<div class="flex items-center gap-2.5 min-w-0">
				<span class="data-pill px-1.5 py-0.5 text-[11px] font-mono font-bold bg-panel text-ink shrink-0">
					?
				</span>
				<span class="font-display text-xs font-bold text-ink shrink-0">
					{t().course.howItWorks}
				</span>
				<span class="hidden sm:inline font-sans text-xs text-ink-muted truncate" title={guide.summary}>
					{guide.summary}
				</span>
			</div>
			<span class="font-mono text-xs text-ink-muted shrink-0 group-data-open:rotate-180 transition-transform" aria-hidden="true">
				▾
			</span>
		</CollapsibleTrigger>

		<CollapsiblePanel class="px-4 pb-3 pt-2.5 border-t border-ink/15 flex flex-col gap-2">
			<p class="font-sans text-xs text-ink-muted">
				{guide.summary}
			</p>
			<ul class="grid grid-cols-1 md:grid-cols-3 gap-2.5 list-none p-0 m-0">
				{#each guide.steps as stepText (stepText)}
					<li class="bg-paper/70 border border-ink/20 p-2.5">
						<span class="font-sans text-xs text-ink leading-snug">
							{stepText}
						</span>
					</li>
				{/each}
			</ul>
		</CollapsiblePanel>
	</Collapsible>
</div>
