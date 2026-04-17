<script lang="ts">
	/**
	 * Posvetovanja Page - AI-Pravnik
	 *
	 * Zgodovina posvetovanj.
	 */

	import { onMount } from 'svelte';
	import { getDB } from '../../../backend/services/db';
	import { userStore } from '../stores';
	import { formatDateTime, formatRelativeTime } from '../lib/utils/format';
	import type { Posvetovanje } from '../shared/types/database';

	let posvetovanja = $state<Posvetovanje[]>([]);
	let isLoading = $state(true);
	let error = $state<string | null>(null);

	onMount(async () => {
		await loadPosvetovanja();
	});

	async function loadPosvetovanja() {
		if (!userStore.uuid) return;

		isLoading = true;
		error = null;

		try {
			const db = getDB();
			posvetovanja = await db.posvetovanja
				.where('uporabnik_id')
				.equals(userStore.uuid)
				.reverse()
				.sortBy('posodobljen');
		} catch (err) {
			console.error('Napaka pri nalaganju posvetovanj:', err);
			error = 'Napaka pri nalaganju zgodovine.';
		} finally {
			isLoading = false;
		}
	}

	function viewConsultation(uuid: string) {
		window.location.href = `/posvetovanja/${uuid}`;
	}
</script>

<svelte:head>
	<title>Zgodovina posvetovanj - AI-Pravnik</title>
	<meta name="description" content="Preglejte svoja prejšnja pravna posvetovanja." />
</svelte:head>

<div class="max-w-4xl mx-auto">
	<!-- Header -->
	<header class="py-8">
		<h1 class="text-3xl font-bold mb-2">Zgodovina posvetovanj</h1>
		<p class="text-gray-600 dark:text-gray-400">
			Preglejte vaša prejšnja pravna vprašanja in odgovore.
		</p>
	</header>

	<!-- Error -->
	{#if error}
		<div class="mb-4 p-4 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400">
			{error}
			<button onclick={() => loadPosvetovanja()} class="ml-2 underline">
				Ponovi
			</button>
		</div>
	{/if}

	<!-- Results -->
	<div class="space-y-4">
		{#if isLoading}
			<div class="flex justify-center py-12">
				<div class="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
			</div>
		{:else if posvetovanja.length === 0}
			<div class="text-center py-12">
				<span class="text-4xl">💬</span>
				<p class="mt-4 text-gray-500 dark:text-gray-400">Ni še nobenih posvetovanj.</p>
				<a href="/" class="mt-4 inline-block px-6 py-2 rounded-lg bg-sky-500 text-white hover:bg-sky-600 transition-colors">
					Začni novo posvetovanje
				</a>
			</div>
		{:else}
			{#each posvetovanja as pos (pos.uuid)}
				<article
					class="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:ring-2 hover:ring-sky-500 transition-all cursor-pointer"
					onclick={() => viewConsultation(pos.uuid)}
					onkeydown={(e) => e.key === 'Enter' && viewConsultation(pos.uuid)}
					tabindex="0"
					role="button"
				>
					<div class="flex items-start justify-between gap-4">
						<div class="flex-1">
							<h3 class="text-lg font-bold text-gray-900 dark:text-gray-100">
								{pos.naslov || 'Brez naslova'}
							</h3>
							<p class="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mt-1">
								{pos.vprasanje}
							</p>
						</div>
						<span class="flex-shrink-0 text-xs px-2 py-1 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
							{pos.model}
						</span>
					</div>

					<div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center gap-4 text-xs text-gray-500 dark:text-gray-400">
						<span class="flex items-center gap-1">
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
							</svg>
							{formatRelativeTime(pos.posodobljen)}
						</span>
						<span class="flex items-center gap-1">
							<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
							</svg>
							{pos.tokens_used} tokenov
						</span>
						<span class="flex items-center gap-1">
							<span>🇽🇸</span>
							{pos.drzava}
						</span>
					</div>
				</article>
			{/each}
		{/if}
	</div>
</div>

<style>
	.line-clamp-2 {
		display: -webkit-box;
		-webkit-line-clamp: 2;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>