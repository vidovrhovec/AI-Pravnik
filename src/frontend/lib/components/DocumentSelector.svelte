<script lang="ts">
	/**
	 * DocumentSelector Component - AI-Pravnik
	 *
	 * Checkbox seznam dokumentov za dodajanje v chat context.
	 */

	import { onMount } from 'svelte';
	import type { Document } from '../../shared/types/database';

	export let documents: Document[] = [];
	export let selectedUuids: Set<string> = new Set();
	export let ontoggle: (uuid: string) => void = () => {};
	export let maxDocuments: number = 5;

	let allSelected = $state(false);

	$: activeCount = documents.filter(d => selectedUuids.has(d.uuid)).length;
	$: allSelected = documents.length > 0 && documents.every(d => selectedUuids.has(d.uuid));

	function handleSelectAll() {
		if (allSelected) {
			// Deselect all
			selectedUuids.clear();
			selectedUuids = new Set(); // Trigger reactivity
		} else {
			// Select all (respecting max)
			selectedUuids = new Set(documents.slice(0, maxDocuments).map(d => d.uuid));
		}
	}

	function handleToggle(uuid: string) {
		ontoggle(uuid);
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

	function truncateText(text: string, maxLength: number = 100): string {
		if (text.length <= maxLength) return text;
		return text.slice(0, maxLength) + '...';
	}
</script>

<div class="space-y-2">
	<!-- Header -->
	<div class="flex items-center justify-between mb-2">
		<div class="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
			<span>Izberi dokumente za kontekst</span>
			<span class="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-700 text-xs">
				{activeCount} / {Math.min(maxDocuments, documents.length)}
			</span>
		</div>
		{#if documents.length > 0}
			<button
				type="button"
				onclick={handleSelectAll}
				class="text-xs text-sky-500 hover:underline"
			>
				{allSelected ? 'Odznači vse' : 'Izberi vse'}
			</button>
		{/if}
	</div>

	<!-- Warning if max reached -->
	{#if activeCount >= maxDocuments}
		<div class="p-2 rounded bg-yellow-50 dark:bg-yellow-900/20 text-xs text-yellow-700 dark:text-yellow-300">
			Največ {maxDocuments} dokumentov je lahko aktivnih hkrati.
		</div>
	{/if}

	<!-- Documents list -->
	{#if documents.length === 0}
		<div class="text-center py-4 text-sm text-gray-500 dark:text-gray-400">
			Ni razpoložljivih dokumentov.
		</div>
	{:else}
		<div class="space-y-1 max-h-60 overflow-y-auto">
			{#each documents as doc (doc.uuid)}
				<button
					type="button"
					onclick={() => handleToggle(doc.uuid)}
					disabled={!selectedUuids.has(doc.uuid) && activeCount >= maxDocuments}
					class="w-full flex items-center gap-2 p-2 rounded-lg border transition-colors {selectedUuids.has(doc.uuid) ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20' : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600'} disabled:opacity-50 disabled:cursor-not-allowed text-left"
				>
					<!-- Checkbox -->
					<span class="flex-shrink-0 w-4 h-4 rounded border {selectedUuids.has(doc.uuid) ? 'bg-sky-500 border-sky-500' : 'border-gray-300 dark:border-gray-600'} flex items-center justify-center">
						{#if selectedUuids.has(doc.uuid)}
							<svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7" />
							</svg>
						{/if}
					</span>

					<!-- Icon -->
					<span class="text-lg">{getTypeIcon(doc.type)}</span>

					<!-- Info -->
					<div class="flex-1 min-w-0">
						<p class="text-sm font-medium truncate">{doc.name}</p>
						<p class="text-xs text-gray-500 dark:text-gray-400 truncate">
							{truncateText(doc.content.replace(/\n/g, ' '))}
						</p>
					</div>

					<!-- Type badge -->
					<span class="text-xs uppercase text-gray-400 dark:text-gray-500">
						{doc.type}
					</span>
				</button>
			{/each}
		</div>
	{/if}
</div>