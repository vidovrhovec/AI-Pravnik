<script lang="ts">
	/**
	 * LawCard Component - AI-Pravnik
	 *
	 * Prikaz zakonskega akta (zakon, člen, itd.).
	 */

	import { formatDate } from '../utils/format';
	import type { Zakon, KategorijaZakona } from '../../shared/types/database';

	interface Props {
		/** Zakon */
		zakon: Zakon;

		/** Klikabilen? */
		clickable?: boolean;

		/** Prikazan povzetek namesto celotne vsebine */
		summary?: boolean;

		/** Callback ob kliku */
		onclick?: () => void;
	}

	let { zakon, clickable = false, summary = true, onclick }: Props = $props();

	/** Kategorija zakona v slovenščini */
	const categoryLabels: Record<KategorijaZakona, string> = {
		delovno_pravo: 'Delovno pravo',
		davcno_pravo: 'Davčno pravo',
		druzbeno_pravo: 'Družbeno pravo',
		kazenski_pravo: 'Kazensko pravo',
		gradbeno_pravo: 'Gradbeno pravo',
		civilno_pravo: 'Civilno pravo',
		upravno_pravo: 'Upravno pravo',
		javno_pravo: 'Javno pravo',
		potrosnisko_pravo: 'Potrošniko pravo',
		intelektualna_lastnina: 'Intelektualna lastnina',
		mednarodno_pravo: 'Mednarodno pravo',
		drugo: 'Drugo'
	};

	const categoryLabel = $derived(categoryLabels[zakon.kategorija] || zakon.kategorija);
	const formattedDate = $derived(formatDate(zakon.datum_veljave));
</script>

<article
	class="law-card p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 {clickable
		? 'cursor-pointer hover:ring-2 hover:ring-sky-500 transition-all'
		: ''}"
	role="article"
	onclick={clickable ? onclick : undefined}
	onkeydown={clickable ? (e) => e.key === 'Enter' && onclick?.() : undefined}
	tabindex={clickable ? 0 : -1}
>
	<!-- Header -->
	<header class="flex items-start justify-between gap-4 mb-3">
		<div>
			<!-- Kratica -->
			<h3 class="text-lg font-bold text-gray-900 dark:text-gray-100">
				{zakon.kratica}
			</h3>
			<!-- Naslov -->
			<p class="text-sm text-gray-600 dark:text-gray-400">
				{zakon.polno_ime}
			</p>
		</div>

		<!-- Kategorija badge -->
		<span
			class="flex-shrink-0 text-xs px-2 py-1 rounded-full bg-sky-100 dark:bg-sky-900/30 text-sky-700 dark:text-sky-300"
		>
			{categoryLabel}
		</span>
	</header>

	<!-- Povzetek / Vsebina -->
	{#if summary}
		<p class="text-sm text-gray-700 dark:text-gray-300 line-clamp-3">
			{zakon.povzetek || zakon.vsebina.slice(0, 200) + '...'}
		</p>
	{:else}
		<div class="prose dark:prose-invert prose-sm max-w-none">
			{zakon.vsebina}
		</div>
	{/if}

	<!-- Footer -->
	<footer class="mt-3 pt-3 border-t border-gray-100 dark:border-gray-700 flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
		<span class="flex items-center gap-1">
			<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
				/>
			</svg>
			Velja od: {formattedDate}
		</span>

		<span class="flex items-center gap-1">
			<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
				<path
					stroke-linecap="round"
					stroke-linejoin="round"
					stroke-width="2"
					d="M12 6.253v13m0-13C10.832 5.477 9.286 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.714 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.714 5 16.5 5c1.783 0 3.332.477 4.5 1.253v13C19.832 18.477 18.287 18 16.5 18c-1.783 0-3.332.477-4.5 1.253"
				/>
			</svg>
			{zakon.cleni.length} členov
		</span>
	</footer>
</article>

<style>
	.line-clamp-3 {
		display: -webkit-box;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
	}
</style>