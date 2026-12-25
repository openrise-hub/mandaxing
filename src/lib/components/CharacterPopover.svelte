<script lang="ts">
	import {
		Popover,
		PopoverClose,
		PopoverContent,
		PopoverDescription,
		PopoverTitle,
	} from "@ui-sdk/svelte/popover";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { appView } from "#lib/state/app-view.svelte";
	import {
		type CharacterWordLookup,
		gradedReader,
	} from "#lib/state/graded-reader.svelte";
	import { studio } from "#lib/state/hanzi-studio.svelte";

	interface Props {
		lookup: CharacterWordLookup | null;
		standalone?: boolean | undefined;
		onClose?: (() => void) | undefined;
	}

	let { lookup, standalone = false, onClose }: Props = $props();

	function practiceCharacter(): void {
		if (!lookup) return;
		const target = { ...lookup };
		onClose?.();
		gradedReader.closePopover();
		void studio.selectCharacter(target.character, target);
		appView.set("studio");
	}
</script>

{#snippet content()}
	<PopoverContent
		side="bottom"
		align="start"
		sideOffset={8}
		collisionPadding={12}
		class="mech-card z-50 p-4 w-64 max-w-[calc(100vw-1.5rem)] bg-card shadow-[4px_4px_0px_#1E1B18] flex flex-col gap-3 overscroll-contain origin-(--transform-origin) transition-[opacity,transform] duration-150 ease-out data-starting-style:opacity-0 data-starting-style:scale-96 data-ending-style:opacity-0 data-ending-style:scale-96 motion-reduce:transition-none"
	>
		{#if lookup}
			<div class="flex items-start justify-between border-b border-ink/15 pb-2 gap-2">
				<PopoverTitle class="flex items-baseline gap-2 m-0 font-normal">
					<span class="font-hanzi text-4xl font-bold text-ink leading-none">
						{lookup.character}
					</span>
					<span class="font-mono text-base font-bold text-tone-2-strong">
						{lookup.pinyin}
					</span>
				</PopoverTitle>
				<PopoverClose
					class="min-h-7 min-w-7 inline-flex items-center justify-center text-sm font-mono text-ink-muted hover:text-ink cursor-pointer leading-none"
					aria-label={t().common.clear}
				>
					×
				</PopoverClose>
			</div>

			<PopoverDescription class="font-sans text-xs text-ink-muted leading-relaxed m-0">
				{i18n.current === "es" ? lookup.es : lookup.en}
			</PopoverDescription>

			<div class="pt-1 border-t border-ink/15">
				<button
					type="button"
					onclick={practiceCharacter}
					class="mech-btn w-full py-1.5 font-display text-xs font-bold text-center bg-panel hover:bg-card cursor-pointer transition-colors"
				>
					{t().reader.traceInStudio} →
				</button>
			</div>
		{/if}
	</PopoverContent>
{/snippet}

{#if standalone}
	<Popover defaultOpen modal="trap-focus">
		{@render content()}
	</Popover>
{:else}
	{@render content()}
{/if}
