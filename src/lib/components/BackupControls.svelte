<script lang="ts">
	import {
		AlertDialog,
		AlertDialogBackdrop,
		AlertDialogClose,
		AlertDialogContent,
		AlertDialogDescription,
		AlertDialogTitle,
	} from "@ui-sdk/svelte/alert-dialog";
	import {
		exportDatabaseToJson,
		importDatabaseFromJson,
		MAX_BACKUP_BYTES,
	} from "#lib/db/backup";
	import { i18n, t } from "#lib/i18n/index.svelte";
	import { course } from "#lib/state/course.svelte";
	import { review } from "#lib/state/daily-review.svelte";
	import { studio } from "#lib/state/hanzi-studio.svelte";
	import { wordMatrix } from "#lib/state/word-matrix.svelte";

	type BackupStatus = "idle" | "success" | "error" | "exportError";

	let status = $state<BackupStatus>("idle");
	let confirmOpen = $state(false);
	let pendingJson = $state<string | null>(null);
	let pendingFileName = $state<string | null>(null);
	let fileInput = $state<HTMLInputElement | null>(null);
	let importButton = $state<HTMLButtonElement | null>(null);

	async function exportBackup(): Promise<void> {
		try {
			const json = await exportDatabaseToJson();
			const blob = new Blob([json], { type: "application/json" });
			const url = URL.createObjectURL(blob);
			const anchor = document.createElement("a");
			anchor.href = url;
			anchor.download = `mandaxing-backup-${new Date().toISOString().slice(0, 10)}.json`;
			anchor.click();
			URL.revokeObjectURL(url);
			status = "idle";
		} catch {
			status = "exportError";
		}
	}

	async function stageImportFile(event: Event): Promise<void> {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		if (!file) return;
		try {
			if (file.size > MAX_BACKUP_BYTES) {
				status = "error";
				return;
			}
			pendingJson = await file.text();
			pendingFileName = file.name;
			status = "idle";
			confirmOpen = true;
		} catch {
			status = "error";
		} finally {
			input.value = "";
		}
	}

	async function confirmImport(): Promise<void> {
		const payload = pendingJson;
		pendingJson = null;
		pendingFileName = null;
		if (!payload) return;
		try {
			await importDatabaseFromJson(payload);
			await Promise.all([
				i18n.init(),
				review.rehydrate(),
				wordMatrix.loadStability(),
				studio.refreshMastery(),
				course.rehydrate(),
			]);
			status = "success";
		} catch {
			status = "error";
		}
	}
</script>

<section class="mech-card flex flex-col gap-3 p-4">
	<h2 class="font-display text-sm font-bold uppercase tracking-wide">
		{t().backup.title}
	</h2>
	<div class="flex flex-wrap items-center gap-2">
		<button
			type="button"
			class="mech-btn px-3 py-1.5 text-sm cursor-pointer"
			onclick={() => void exportBackup()}
		>
			{t().backup.exportAction}
		</button>
		<button
			bind:this={importButton}
			type="button"
			class="mech-btn px-3 py-1.5 text-sm cursor-pointer"
			onclick={() => fileInput?.click()}
		>
			{t().backup.importAction}
		</button>
		<input
			bind:this={fileInput}
			type="file"
			accept="application/json,.json"
			tabindex="-1"
			aria-hidden="true"
			class="sr-only"
			onchange={(event) => void stageImportFile(event)}
		/>
		<div role="status" aria-live="polite">
			{#if status === "success"}
				<span class="data-pill bg-success px-2 py-1 text-xs text-card font-bold">
					{t().backup.importSuccess}
				</span>
			{:else if status === "error"}
				<span class="data-pill bg-alert px-2 py-1 text-xs text-card font-bold">
					{t().backup.importError}
				</span>
			{:else if status === "exportError"}
				<span class="data-pill bg-alert px-2 py-1 text-xs text-card font-bold">
					{t().backup.exportError}
				</span>
			{/if}
		</div>
	</div>

	<AlertDialog
		bind:open={confirmOpen}
		onOpenChange={(next, details) => {
			if (!next && details.returnValue !== "confirm") {
				pendingJson = null;
				pendingFileName = null;
			}
		}}
	>
		<AlertDialogBackdrop
			class="fixed inset-0 bg-ink/50 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0 motion-reduce:transition-none"
		/>
		<AlertDialogContent
			finalFocus={() => importButton}
			class="mech-card fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[calc(100vw-2rem)] max-w-md bg-card p-5 flex flex-col gap-4 shadow-[6px_6px_0_0_var(--color-ink)] overscroll-contain transition-[opacity,transform] duration-200 ease-out data-starting-style:opacity-0 data-starting-style:scale-96 data-ending-style:opacity-0 data-ending-style:scale-96 motion-reduce:transition-none"
		>
			<div class="flex flex-col gap-2">
				<AlertDialogTitle class="font-display text-lg font-black text-ink m-0">
					{t().backup.confirmTitle}
				</AlertDialogTitle>
				<AlertDialogDescription class="font-sans text-sm text-ink-muted leading-relaxed m-0">
					{t().backup.confirmDescription}
				</AlertDialogDescription>
				{#if pendingFileName}
					<p class="data-pill px-2 py-1 text-xs font-mono text-ink truncate m-0">
						{pendingFileName}
					</p>
				{/if}
			</div>

			<div class="flex flex-wrap justify-end gap-2 pt-2 border-t border-ink/15">
				<AlertDialogClose class="mech-btn px-3 py-1.5 text-sm font-display font-bold cursor-pointer">
					{t().backup.cancelAction}
				</AlertDialogClose>
				<AlertDialogClose
					value="confirm"
					action={confirmImport}
					class="mech-btn bg-alert text-card px-3 py-1.5 text-sm font-display font-bold cursor-pointer"
				>
					{t().backup.confirmAction}
				</AlertDialogClose>
			</div>
		</AlertDialogContent>
	</AlertDialog>
</section>
