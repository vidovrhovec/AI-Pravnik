<script lang="ts">
	/**
	 * DocumentList Component - AI-Pravnik
	 *
	 * Prikaz vseh dokumentov z možnostjo brisanja in preview.
	 */

	import { onMount } from 'svelte';
	import type { Document } from '../../shared/types/database';

	export let documents: Document[] = [];
	export let ondelete: (doc: Document) => Promise<void> = async () => {};
	export let onselect: (doc: Document) => void = () => {};
	export let selectedUuids: Set<string> = new Set();

	let isDeleting = $state<string | null>(null);
	let previewDoc = $state<Document | null>(null);

	function formatDate(date: Date | string): string {
		const d = new Date(date);
		return d.toLocaleDateString('sl-SI', {
			day: '2-digit',
			month: '2-digit',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}

	function formatSize(bytes?: number): string {
		if (!bytes) return 'Neznano';
		if (bytes < 1024) return `${bytes} B`;
		if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
		return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
	}

	function getTypeIcon(type: string): string {
		switch (type) {
			case 'pdf': return '📄';
			case 'txt': return '📝';
			case 'markdown': return '📋';
			case 'docx': return '📄';
			case 'web': return '🌐';
			default: return '📄';
		}
	}

	async function handleDelete(doc: Document) {
		if (!confirm(`Ali ste prepričani, da želite izbrisati "${doc.name}"?`)) {
			return;
		}

		isDeleting = doc.uuid;
		try {
			await ondelete(doc);
		} finally {
			isDeleting = null;
		}
	}

	function openPreview(doc: Document) {
		previewDoc = doc;
	}

	function closePreview() {
		previewDoc = null;
	}
</script>

<div class="space-y-2">
	{#if documents.length === 0}
		<div class="text-center py-8 text-gray-500 dark:text-gray-400">
			<svg class="w-12 h-12 mx-auto mb-3 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
			</svg>
			<p>Ni še dodanih dokumentov</p>
			<p class="text-sm mt-1">Kliknite "Dodaj dokument" za začetek</p>
		</div>
	{:else}
		{#each documents as doc (doc.uuid)}
			<div
				class="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-750 transition-colors"
			>
				<!-- Checkbox (for selector mode) -->
				{#if selectedUuids.size > 0 || onselect}
					<button
						type="button"
						onclick={() => onselect(doc)}
						class="flex-shrink-0 w-5 h-5 rounded border {selectedUuids.has(doc.uuid) ? 'bg-sky-500 border-sky-500' : 'border-gray-300 dark:border-gray-600'} transition-colors"
					>
						{#if selectedUuids.has(doc.uuid)}
							<svg class="w-full h-full text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
							</svg>
						{/if}
					</button>
				{/if}

				<!-- Icon -->
				<span class="text-2xl flex-shrink-0">{getTypeIcon(doc.type)}</span>

				<!-- Info -->
				<div class="flex-1 min-w-0">
					<button
						type="button"
						onclick={() => openPreview(doc)}
						class="font-medium truncate hover:text-sky-500 transition-colors text-left w-full"
					>
						{doc.name}
					</button>
					<div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
						<span class="uppercase">{doc.type}</span>
						<span>•</span>
						<span>{formatSize(doc.size)}</span>
						<span>•</span>
						<span>{formatDate(doc.uploadedAt)}</span>
						{#if doc.source === 'web' && doc.url}
							<span>•</span>
							<a
								href={doc.url}
								target="_blank"
								rel="noopener noreferrer"
								class="text-sky-500 hover:underline truncate max-w-[150px]"
							>
								{new URL(doc.url).hostname}
							</a>
						{/if}
					</div>
				</div>

				<!-- Status indicator -->
				{#if doc.isActive}
					<span class="flex-shrink-0 px-2 py-0.5 rounded text-xs bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
						Aktiven
					</span>
				{/if}

				<!-- Delete button -->
				<button
					type="button"
					onclick={() => handleDelete(doc)}
					disabled={isDeleting === doc.uuid}
					class="flex-shrink-0 p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 transition-colors disabled:opacity-50"
					title="Izbriši"
				>
					{#if isDeleting === doc.uuid}
						<svg class="w-4 h-4 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
						</svg>
					{:else}
						<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
						</svg>
					{/if}
				</button>
			</div>
		{/each}
	{/if}
</div>

<!-- Preview Modal -->
{#if previewDoc}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
		<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-hidden">
			<!-- Header -->
			<div class="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
				<div class="flex items-center gap-2">
					<span class="text-xl">{getTypeIcon(previewDoc.type)}</span>
					<h2 class="text-lg font-bold truncate">{previewDoc.name}</h2>
				</div>
				<button
					type="button"
					onclick={closePreview}
					class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
				>
					<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<!-- Content -->
			<div class="p-4 max-h-[70vh] overflow-y-auto">
				<pre class="whitespace-pre-wrap text-sm font-mono bg-gray-50 dark:bg-gray-900 p-4 rounded-lg">{previewDoc.content}</pre>
			</div>

			<!-- Footer -->
			<div class="flex items-center justify-between p-4 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500 dark:text-gray-400">
				<span>Tip: {previewDoc.type} | Velikost: {formatSize(previewDoc.size)}</span>
				{#if previewDoc.url}
					<a
						href={previewDoc.url}
						target="_blank"
						rel="noopener noreferrer"
						class="text-sky-500 hover:underline"
					>
						Odpri vir
					</a>
				{/if}
			</div>
		</div>
	</div>
{/if}