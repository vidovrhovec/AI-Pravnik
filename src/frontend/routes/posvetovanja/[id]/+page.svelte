<script lang="ts">
	/**
	 * Single Consultation Page - AI-Pravnik
	 *
	 * Prikaz posameznega posvetovanja.
	 */

	import { page } from '$app/stores';
	import { onMount } from 'svelte';
	import { getDB } from '../../../../backend/services/db';
	import { formatDateTime, formatRelativeTime } from '../../../lib/utils/format';
	import type { PosvetovanjeWithDetails } from '../../../shared/types/database';

	let consultation = $state<PosvetovanjeWithDetails | null>(null);
	let isLoading = $state(true);
	let error = $state<string | null>(null);

	const uuid = $derived($page.params.id);

	onMount(async () => {
		await loadConsultation();
	});

	async function loadConsultation() {
		if (!uuid) return;

		isLoading = true;
		error = null;

		try {
			const db = getDB();
			const pos = await db.posvetovanja
				.where('uuid')
				.equals(uuid)
				.first();

			if (!pos) {
				error = 'Posvetovanje ni bilo najdeno.';
				return;
			}

			// Load related data
			const sporocila = pos.sporocila || await db.sporocila
				.where('posvetovanje_id')
				.equals(uuid)
				.toArray();

			const reference = pos.reference || await db.reference
				.where('posvetovanje_id')
				.equals(uuid)
				.toArray();

			// Load referenced laws
			const zakonIds = reference.map(r => r.zakon_id);
			const zakoni = zakonIds.length > 0 
				? await db.zakoni.where('uuid').anyOf(zakonIds).toArray()
				: [];

			consultation = {
				posvetovanje: pos,
				sporocila,
				reference,
				zakoni
			};
		} catch (err) {
			console.error('Napaka pri nalaganju posvetovanja:', err);
			error = 'Napaka pri nalaganju posvetovanja.';
		} finally {
			isLoading = false;
		}
	}
</script>

<svelte:head>
	<title>{consultation?.posvetovanje.naslov || 'Posvetovanje'} - AI-Pravnik</title>
</svelte:head>

<div class="max-w-4xl mx-auto">
	<!-- Header -->
	<header class="py-8">
		<a href="/posvetovanja" class="text-sm text-sky-500 hover:underline mb-4 inline-block">
			← Nazaj na zgodovino
		</a>
		<h1 class="text-3xl font-bold mt-2">
			{consultation?.posvetovanje.naslov || 'Brez naslova'}
		</h1>
		<p class="text-sm text-gray-500 dark:text-gray-400 mt-2">
			{#if consultation}
				{formatDateTime(consultation.posvetovanje.ustvarjen)} |
				{consultation.posvetovanje.model} |
				{consultation.posvetovanje.tokens_used} tokenov
			{/if}
		</p>
	</header>

	<!-- Error -->
	{#if error}
		<div class="text-center py-12">
			<span class="text-4xl">⚠️</span>
			<p class="mt-4 text-gray-500 dark:text-gray-400">{error}</p>
			<a href="/posvetovanja" class="mt-4 inline-block px-6 py-2 rounded-lg bg-sky-500 text-white hover:bg-sky-600 transition-colors">
				Nazaj na zgodovino
			</a>
		</div>
	{/if}

	<!-- Loading -->
	{#if isLoading}
		<div class="flex justify-center py-12">
			<div class="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
		</div>
	{/if}

	<!-- Content -->
	{#if consultation && !error}
		<!-- Messages -->
		<div class="space-y-6 mb-8">
			{#each consultation.sporocila as msg (msg.id)}
				<article class="p-4 rounded-xl {msg.tip === 'user' ? 'bg-sky-50 dark:bg-sky-900/20 ml-8' : 'bg-gray-100 dark:bg-gray-800 mr-8'}">
					<div class="flex items-center gap-2 mb-2">
						<span class="font-medium">{msg.tip === 'user' ? 'Vi' : 'AI'}</span>
						<span class="text-xs text-gray-500 dark:text-gray-400">
							{formatRelativeTime(msg.cas)}
						</span>
					</div>
					<p class="whitespace-pre-wrap">{msg.vsebina}</p>
				</article>
			{/each}
		</div>

		<!-- Referenced Laws -->
		{#if consultation.zakoni.length > 0}
			<section class="border-t border-gray-200 dark:border-gray-700 pt-8">
				<h2 class="text-xl font-bold mb-4">Reference na zakone</h2>
				<div class="space-y-3">
					{#each consultation.zakoni as zakon (zakon.uuid)}
						<a
							href="/zakoni/{zakon.uuid}"
							class="block p-4 rounded-lg border border-gray-200 dark:border-gray-700 hover:ring-2 hover:ring-sky-500 transition-all"
						>
							<span class="font-bold">{zakon.kratica}</span>
							<span class="text-sm text-gray-500 dark:text-gray-400 ml-2">
								{zakon.polno_ime}
							</span>
						</a>
					{/each}
				</div>
			</section>
		{/if}

		<!-- Continue conversation -->
		<div class="mt-8 text-center">
			<a
				href="/?continue={uuid}"
				class="inline-block px-6 py-3 rounded-xl bg-sky-500 text-white font-medium hover:bg-sky-600 transition-colors"
			>
				Nadaljuj pogovor
			</a>
		</div>
	{/if}
</div>