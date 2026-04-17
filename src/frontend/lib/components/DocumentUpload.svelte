<script lang="ts">
	/**
	 * DocumentUpload Component - AI-Pravnik
	 *
	 * Komponenta za nalaganje dokumentov: drag & drop, file input, URL, text.
	 */

	import { nanoid } from 'nanoid';
	import { onMount } from 'svelte';

	export let onupload: (doc: { name: string; content: string; type: string; source: string }) => Promise<void>;
	export let onclose: () => void = () => {};

	let isLoading = $state(false);
	let error = $state<string | null>(null);
	let activeTab = $state<'file' | 'url' | 'text'>('file');
	let dragOver = $state(false);
	
	// File tab
	let fileInput: HTMLInputElement | undefined = $state();
	
	// URL tab
	let urlInput = $state('');
	
	// Text tab
	let textName = $state('');
	let textContent = $state('');

	// File types
	const acceptedTypes = '.pdf,.txt,.md,.markdown,.docx';
	const maxFileSize = 10 * 1024 * 1024; // 10MB

	function handleDragOver(e: DragEvent) {
		e.preventDefault();
		e.stopPropagation();
		dragOver = true;
	}

	function handleDragLeave(e: DragEvent) {
		e.preventDefault();
		e.stopPropagation();
		dragOver = false;
	}

	async function handleDrop(e: DragEvent) {
		e.preventDefault();
		e.stopPropagation();
		dragOver = false;

		const files = e.dataTransfer?.files;
		if (files && files.length > 0) {
			await processFile(files[0]);
		}
	}

	async function handleFileSelect(e: Event) {
		const target = e.target as HTMLInputElement;
		const files = target.files;
		if (files && files.length > 0) {
			await processFile(files[0]);
		}
	}

	async function processFile(file: File) {
		// Validate size
		if (file.size > maxFileSize) {
			error = `Datoteka je prevelika. Maksimalna velikost: ${maxFileSize / 1024 / 1024}MB`;
			return;
		}

		// Validate type
		const ext = file.name.split('.').pop()?.toLowerCase();
		if (!['pdf', 'txt', 'md', 'markdown', 'docx'].includes(ext || '')) {
			error = `Nepodprt format: .${ext}. Podprti formati: PDF, TXT, Markdown, DOCX`;
			return;
		}

		isLoading = true;
		error = null;

		try {
			let content: string;
			let type: string;

			if (ext === 'pdf') {
				// PDF - preprosto branje (potrebuje pdf.js za polno podporo)
				console.warn('PDF parsing needs pdf.js library');
				content = await file.text();
				type = 'pdf';
			} else if (ext === 'docx') {
				// DOCX - potrebuje mammoth.js
				console.warn('DOCX parsing needs mammoth.js library');
				content = await file.text();
				type = 'docx';
			} else {
				// TXT ali Markdown
				content = await file.text();
				type = ext === 'md' || ext === 'markdown' ? 'markdown' : 'txt';
			}

			await onupload({
				name: file.name,
				content,
				type,
				source: 'upload'
			});

			// Reset
			if (fileInput) {
				fileInput.value = '';
			}
		} catch (err) {
			console.error('Napaka pri branju datoteke:', err);
			error = err instanceof Error ? err.message : 'Napaka pri branju datoteke';
		} finally {
			isLoading = false;
		}
	}

	async function handleUrlSubmit() {
		if (!urlInput.trim()) {
			error = 'Vnesite URL spletne strani';
			return;
		}

		isLoading = true;
		error = null;

		try {
			// Normaliziraj URL
			let url = urlInput.trim();
			if (!url.startsWith('http://') && !url.startsWith('https://')) {
				url = 'https://' + url;
			}

			// Fetch in parse
			const response = await fetch(url, {
				headers: {
					'User-Agent': 'AI-Pravnik/1.0'
				}
			});

			if (!response.ok) {
				throw new Error(`Strežnik odgovoril s statusom ${response.status}`);
			}

			const html = await response.text();

			// Preprosto HTML stripanje
			let content = html
				.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
				.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
				.replace(/<!--[\s\S]*?-->/g, '')
				.replace(/<br\s*\/?>/gi, '\n')
				.replace(/<\/p>/gi, '\n')
				.replace(/<\/div>/gi, '\n')
				.replace(/<[^>]+>/g, '')
				.replace(/&nbsp;/g, ' ')
				.replace(/&amp;/g, '&')
				.replace(/[ \t]+/g, ' ')
				.replace(/\n{3,}/g, '\n\n')
				.trim();

			// Izvleči naslov
			const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
			const name = titleMatch ? titleMatch[1].trim() : url;

			await onupload({
				name,
				content,
				type: 'web',
				source: 'web'
			});

			urlInput = '';
		} catch (err) {
			console.error('Napaka pri pridobivanju URL-ja:', err);
			error = err instanceof Error ? err.message : 'Napaka pri pridobivanju spletne strani';
		} finally {
			isLoading = false;
		}
	}

	async function handleTextSubmit() {
		if (!textName.trim()) {
			error = 'Vnesite ime dokumenta';
			return;
		}

		if (!textContent.trim()) {
			error = 'Vnesite vsebino dokumenta';
			return;
		}

		isLoading = true;
		error = null;

		try {
			await onupload({
				name: textName.trim(),
				content: textContent.trim(),
				type: 'txt',
				source: 'text'
			});

			textName = '';
			textContent = '';
		} catch (err) {
			console.error('Napaka pri shranjevanju:', err);
			error = err instanceof Error ? err.message : 'Napaka pri shranjevanju';
		} finally {
			isLoading = false;
		}
	}
</script>

<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
	<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-hidden">
		<!-- Header -->
		<div class="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
			<h2 class="text-xl font-bold">Dodaj dokument</h2>
			<button
				type="button"
				onclick={onclose}
				class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
				aria-label="Zapri"
			>
				<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		</div>

		<!-- Tabs -->
		<div class="flex border-b border-gray-200 dark:border-gray-700">
			<button
				type="button"
				onclick={() => activeTab = 'file'}
				class="flex-1 px-4 py-3 text-sm font-medium transition-colors {activeTab === 'file' ? 'border-b-2 border-sky-500 text-sky-600 dark:text-sky-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}"
			>
				<span class="flex items-center justify-center gap-2">
					<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
					</svg>
					Datoteka
				</span>
			</button>
			<button
				type="button"
				onclick={() => activeTab = 'url'}
				class="flex-1 px-4 py-3 text-sm font-medium transition-colors {activeTab === 'url' ? 'border-b-2 border-sky-500 text-sky-600 dark:text-sky-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}"
			>
				<span class="flex items-center justify-center gap-2">
					<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
					</svg>
					Spletna stran
				</span>
			</button>
			<button
				type="button"
				onclick={() => activeTab = 'text'}
				class="flex-1 px-4 py-3 text-sm font-medium transition-colors {activeTab === 'text' ? 'border-b-2 border-sky-500 text-sky-600 dark:text-sky-400' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'}"
			>
				<span class="flex items-center justify-center gap-2">
					<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
					</svg>
					Besedilo
				</span>
			</button>
		</div>

		<!-- Content -->
		<div class="p-4 max-h-[60vh] overflow-y-auto">
			<!-- Error -->
			{#if error}
				<div class="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm">
					{error}
				</div>
			{/if}

			<!-- File Tab -->
			{#if activeTab === 'file'}
				<div
					class="border-2 border-dashed rounded-xl p-8 text-center transition-colors {dragOver ? 'border-sky-500 bg-sky-50 dark:bg-sky-900/20' : 'border-gray-300 dark:border-gray-600'}"
					ondragover={handleDragOver}
					ondragleave={handleDragLeave}
					ondrop={handleDrop}
				>
					<svg class="w-12 h-12 mx-auto text-gray-400 dark:text-gray-500 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
					</svg>
					<p class="text-gray-600 dark:text-gray-400 mb-2">
						Povlecite in spustite datoteko, ali
					</p>
					<label class="cursor-pointer inline-block px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-medium transition-colors">
						Izberi datoteko
						<input
							type="file"
							accept={acceptedTypes}
							onchange={handleFileSelect}
							bind:this={fileInput}
							class="hidden"
						/>
					</label>
					<p class="mt-4 text-xs text-gray-500 dark:text-gray-400">
						Podprti formati: PDF, TXT, Markdown, DOCX<br>
						Maksimalna velikost: 10MB
					</p>
				</div>
			{/if}

			<!-- URL Tab -->
			{#if activeTab === 'url'}
				<div class="space-y-4">
					<div>
						<label for="doc-url" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							URL spletne strani
						</label>
						<input
							type="url"
							id="doc-url"
							bind:value={urlInput}
							placeholder="https://example.com/clanek"
							class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500 focus:border-transparent"
						/>
					</div>
					<button
						type="button"
						onclick={handleUrlSubmit}
						disabled={isLoading || !urlInput.trim()}
						class="w-full px-4 py-3 rounded-lg bg-sky-500 hover:bg-sky-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium transition-colors"
					>
						{#if isLoading}
							<span class="flex items-center justify-center gap-2">
								<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
								</svg>
								Nalagam...
							</span>
						{:else}
							Pridobi vsebino
						{/if}
					</button>
				</div>
			{/if}

			<!-- Text Tab -->
			{#if activeTab === 'text'}
				<div class="space-y-4">
					<div>
						<label for="doc-name" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							Ime dokumenta
						</label>
						<input
							type="text"
							id="doc-name"
							bind:value={textName}
							placeholder="Moje pogodbe"
							class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500 focus:border-transparent"
						/>
					</div>
					<div>
						<label for="doc-content" class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							Vsebina
						</label>
						<textarea
							id="doc-content"
							bind:value={textContent}
							placeholder="Prilepite vsebino dokumenta tukaj..."
							rows="10"
							class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500 focus:border-transparent resize-none"
						></textarea>
					</div>
					<button
						type="button"
						onclick={handleTextSubmit}
						disabled={isLoading || !textName.trim() || !textContent.trim()}
						class="w-full px-4 py-3 rounded-lg bg-sky-500 hover:bg-sky-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium transition-colors"
					>
						{#if isLoading}
							<span class="flex items-center justify-center gap-2">
								<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
								</svg>
								Shranjujem...
							</span>
						{:else}
							Shrani dokument
						{/if}
					</button>
				</div>
			{/if}
		</div>
	</div>
</div>