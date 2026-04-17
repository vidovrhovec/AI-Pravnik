<script lang="ts">
	/**
	 * Zakoni Page - AI-Pravnik
	 *
	 * Brskanje po zakonodaji.
	 */

	import { onMount } from 'svelte';
	import { getDB } from '../../../backend/services/db';
	import { userStore } from '../../stores/user';
	import { formatDate } from '../lib/utils/format';
	import type { Zakon, KategorijaZakona } from '../../shared/types/database';

	let zakoni = $state<Zakon[]>([]);
	let isLoading = $state(true);
	let search = $state('');
	let selectedCategory = $state<KategorijaZakona | 'all'>('all');

	const categories: Record<KategorijaZakona, string> = {
		delovno_pravo: 'Delovno pravo',
		davcno_pravo: 'Davčno pravo',
		druzbeno_pravo: 'Družbeno pravo',
		kazenski_pravo: 'Kazensko pravo',
		gradbeno_pravo: 'Gradbeno pravo',
		civilno_pravo: 'Civilno pravo',
		upravno_pravo: 'Upravno pravo',
		javno_pravo: 'Javno pravo',
		potrosnisko_pravo: 'Potrošniško pravo',
		intelektualna_lastnina: 'Intelektualna lastnina',
		mednarodno_pravo: 'Mednarodno pravo',
		drugo: 'Drugo'
	};

	onMount(async () => {
		await loadZakoni();
	});

	async function loadZakoni() {
		isLoading = true;
		try {
			const db = getDB();
			let query = db.zakoni.where('drzava').equals(userStore.country);

			if (selectedCategory !== 'all') {
				query = db.zakoni
					.where(['drzava', 'kategorija'])
					.equals([userStore.country, selectedCategory]);
			}

			zakoni = await query.toArray();
		} catch (error) {
			console.error('Napaka pri nalaganju zakonov:', error);
		} finally {
			isLoading = false;
		}
	}

	$effect(() => {
		if (search) {
			loadZakoni();
		}
	});

	function handleCategoryChange(e: Event) {
		const target = e.target as HTMLSelectElement;
		selectedCategory = target.value as KategorijaZakona | 'all';
		loadZakoni();
	}

	function handleSearchChange(e: Event) {
		const target = e.target as HTMLInputElement;
		search = target.value;
		// TODO: Debounced search
	}
</script>

<svelte:head>
	<title>Zakoni - AI-Pravnik</title>
	<meta name="description" content="Brskajte po slovenski, nemški in britanski zakonodaji." />
</svelte:head>

<div class="max-w-4xl mx-auto">
	<!-- Header -->
	<header class="py-8">
		<h1 class="text-3xl font-bold mb-2">Zakonodaja</h1>
		<p class="text-gray-600 dark:text-gray-400">
			Brskajte po zakonih {userStore.country === 'SI' ? 'Slovenije' : 'izbrane države'}.
		</p>
	</header>

	<!-- Filters -->
	<div class="flex flex-col sm:flex-row gap-4 mb-6">
		<!-- Search -->
		<div class="flex-1">
			<input
				type="text"
				id="search"
				placeholder="Išči po zakonih..."
				value={search}
				oninput={handleSearchChange}
				class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
			/>
		</div>

		<!-- Category filter -->
		<div>
			<select
				id="category"
				value={selectedCategory}
				onchange={handleCategoryChange}
				class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
			>
				<option value="all">Vse kategorije</option>
				{#each Object.entries(categories) as [value, label] (value)}
					<option {value}>{label}</option>
				{/each}
			</select>
		</div>
	</div>

	<!-- Results -->
	<div class="space-y-4">
		{#if isLoading}
			<div class="flex justify-center py-12">
				<div class="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500"></div>
			</div>
		{:else if zakoni.length === 0}
			<div class="text-center py-12 text-gray-500 dark:text-gray-400">
				<span class="text-4xl">📚</span>
				<p class="mt-4">Ni najdenih zakonov.</p>
				<p class="text-sm">Poskusite spremeniti filter ali iskalni niz.</p>
			</div>
		{:else}
			{#each zakoni as zakon (zakon.uuid)}
				<article class="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:ring-2 hover:ring-sky-500 transition-all cursor-pointer">
					<div class="flex items-start justify-between gap-4">
						<div>
							<h3 class="text-lg font-bold text-gray-900 dark:text-gray-100">
								{zakon.kratica}
							</h3>
							<p class="text-sm text-gray-600 dark:text-gray-400">
								{zakon.polno_ime}
							</p>
						</div>
						<span class="flex-shrink-0 text-xs px-2 py-1 rounded-full bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300">
							{categories[zakon.kategorija]}
						</span>
					</div>

					<p class="mt-2 text-sm text-gray-700 dark:text-gray-300 line-clamp-2">
						{zakon.povzetek}
					</p>

					<div class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
						<span>Velja od: {formatDate(zakon.datum_veljave)}</span>
						<span>{zakon.cleni.length} členov</span>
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