<script lang="ts">
	/**
	 * Home Page - AI-Pravnik
	 *
	 * Glavna stran za pravna posvetovanja z dokumentnim kontekstom.
	 */

	import { onMount } from 'svelte';
	import { nanoid } from 'nanoid';
	import { userStore, consultationStore, providerStore } from '../../stores';
	import { frontendChatService } from '../lib/services/chatService';
	import { getDB } from '../../backend/services/db';
	import type { Document, ProviderConfiguration } from '../../shared/types/database';
	import {
		getDocuments,
		deleteDocument,
		addTextDocument,
		addWebDocument,
		getActiveDocuments,
		getDocumentsContext,
		setDocumentActiveStatus
	} from '../../backend/services/documents';
	import ChatInput from '../lib/components/ChatInput.svelte';
	import ChatMessage from '../lib/components/ChatMessage.svelte';
	import DocumentUpload from '../lib/components/DocumentUpload.svelte';
	import DocumentList from '../lib/components/DocumentList.svelte';
	import DocumentSelector from '../lib/components/DocumentSelector.svelte';

	let question = $state('');
	let isSending = $state(false);
	let error = $state<string | null>(null);
	let chatContainer: HTMLDivElement | undefined = $state();

	// Documents
	let documents = $state<Document[]>([]);
	let selectedDocumentUuids = $state<Set<string>>(new Set());
	let showDocumentUpload = $state(false);
	let showDocumentSelector = $state(false);
	let isDocumentsLoading = $state(false);

	onMount(async () => {
		// Initialize stores
		await userStore.initialize();
		consultationStore.setUserUuid(userStore.uuid);

		// Load last consultation
		if (userStore.uuid) {
			await consultationStore.loadLastConsultation();
		}

		// Load documents
		await loadDocuments();

		// Focus input
		setTimeout(() => {
			const input = document.querySelector<HTMLTextAreaElement>('#chat-input');
			input?.focus();
		}, 100);
	});

	async function loadDocuments() {
		isDocumentsLoading = true;
		try {
			documents = await getDocuments(userStore.uuid || undefined);

			// Load active document UUIDs
			const activeDocs = await getActiveDocuments(userStore.uuid || undefined);
			selectedDocumentUuids = new Set(activeDocs.map(d => d.uuid));
		} catch (err) {
			console.error('Napaka pri nalaganju dokumentov:', err);
		} finally {
			isDocumentsLoading = false;
		}
	}

	async function handleSubmit(message: string) {
		if (!message.trim() || isSending) return;

		isSending = true;
		error = null;

		try {
			// Add user message
			consultationStore.addUserMessage(message);

			// Generate AI message placeholder
			const messageId = nanoid();
			consultationStore.addAssistantMessagePlaceholder(
				messageId,
				providerStore.active,
				providerStore.activeConfig.defaultModel
			);

			// Scroll to bottom
			scrollToBottom();

			// Get document context
			const docContext = await getDocumentsContext(userStore.uuid || undefined);

			// Combine message with document context
			let fullMessage = message;
			if (docContext) {
				fullMessage = `[Kontekst iz dokumentov]:\n${docContext}\n\n[Uporabnikovo vprašanje]:\n${message}`;
			}

			// Check if we have a configured provider
			if (!frontendChatService.isReady()) {
				// Demo mode for unconfigured providers
				await frontendChatService.sendDemo(fullMessage, {
					onToken: (token) => {
						const current = consultationStore.streamingContent;
						consultationStore.updateAssistantMessage(messageId, current + token);
						scrollToBottom();
					},
					onComplete: (response) => {
						consultationStore.finalizeAssistantMessage(messageId, response);
						isSending = false;
					},
					onError: (err) => {
						error = err.message;
						consultationStore.setError(err.message);
						isSending = false;
					}
				});
				return;
			}

			// Real AI response with streaming
			await frontendChatService.sendStream(
				fullMessage,
				{
					onToken: (token) => {
						const current = consultationStore.streamingContent;
						consultationStore.updateAssistantMessage(messageId, current + token);
						scrollToBottom();
					},
					onComplete: (response) => {
						consultationStore.finalizeAssistantMessage(messageId, response);
						isSending = false;

						// Save to database
						consultationStore.saveToDatabase();
					},
					onError: (err) => {
						error = err.message;
						consultationStore.setError(err.message);
						isSending = false;
					}
				}
			);
		} catch (err) {
			console.error('Chat error:', err);
			error = err instanceof Error ? err.message : 'Napaka pri pošiljanju';
		} finally {
			isSending = false;
		}
	}

	async function handleDocumentUpload(doc: { name: string; content: string; type: string; source: string }) {
		try {
			if (doc.source === 'web') {
				// Web document is handled separately
				await addTextDocument(doc.name, doc.content, userStore.uuid || undefined);
			} else {
				await addTextDocument(doc.name, doc.content, userStore.uuid || undefined);
			}

			await loadDocuments();
			showDocumentUpload = false;
		} catch (err) {
			console.error('Napaka pri shranjevanju dokumenta:', err);
			error = 'Napaka pri shranjevanju dokumenta';
		}
	}

	async function handleDocumentDelete(doc: Document) {
		try {
			await deleteDocument(doc.uuid);
			selectedDocumentUuids.delete(doc.uuid);
			selectedDocumentUuids = new Set(selectedDocumentUuids); // Trigger reactivity
			await loadDocuments();
		} catch (err) {
			console.error('Napaka pri brisanju dokumenta:', err);
			error = 'Napaka pri brisanju dokumenta';
		}
	}

	async function handleDocumentToggle(uuid: string) {
		if (selectedDocumentUuids.has(uuid)) {
			selectedDocumentUuids.delete(uuid);
			await setDocumentActiveStatus(uuid, false);
		} else {
			selectedDocumentUuids.add(uuid);
			await setDocumentActiveStatus(uuid, true);
		}
		selectedDocumentUuids = new Set(selectedDocumentUuids); // Trigger reactivity
	}

	function scrollToBottom() {
		if (chatContainer) {
			chatContainer.scrollTop = chatContainer.scrollHeight;
		}
	}

	function startNewConsultation() {
		consultationStore.startNew();
		error = null;
	}

	$effect(() => {
		scrollToBottom();
	});
</script>

<svelte:head>
	<meta name="description" content="AI-Pravnik - Postavite pravno vprašanje in prejmite odgovor temelječ na zakonodaji vaše države." />
</svelte:head>

<div class="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col">
	<!-- Header -->
	<header class="py-3 text-center border-b border-gray-200 dark:border-gray-700">
		<h1 class="text-2xl md:text-3xl font-bold mb-1">Virtualni Pravni Svetovalec</h1>
		<div class="flex items-center justify-center gap-3 text-sm text-gray-600 dark:text-gray-400">
			<span>Država: {userStore.country}</span>
			<span>|</span>
			<span>Provider: {providerStore.active}</span>
			{#if selectedDocumentUuids.size > 0}
				<span>|</span>
				<span class="text-sky-500">{selectedDocumentUuids.size} dokumentov v kontekstu</span>
			{/if}
		</div>
		<div class="flex items-center justify-center gap-3 mt-2">
			{#if consultationStore.activeId}
				<button
					type="button"
					onclick={startNewConsultation}
					class="text-sm text-sky-500 hover:underline"
				>
					Novo posvetovanje
				</button>
			{/if}
		</div>
	</header>

	<!-- Active Documents Bar -->
	{#if selectedDocumentUuids.size > 0}
		<div class="px-4 py-2 bg-sky-50 dark:bg-sky-900/20 border-b border-sky-200 dark:border-sky-800">
			<div class="flex items-center gap-2 overflow-x-auto">
				<span class="text-xs text-sky-600 dark:text-sky-400 font-medium whitespace-nowrap">Kontekst:</span>
				{#each documents.filter(d => selectedDocumentUuids.has(d.uuid)) as doc (doc.uuid)}
					<span class="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-sky-100 dark:bg-sky-900/40 text-sky-700 dark:text-sky-300 text-xs whitespace-nowrap">
						<span>{doc.type === 'web' ? '🌐' : '📄'}</span>
						<span class="max-w-[100px] truncate">{doc.name}</span>
						<button
							type="button"
							onclick={() => handleDocumentToggle(doc.uuid)}
							class="hover:text-red-500 transition-colors"
						>
							<svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
							</svg>
						</button>
					</span>
				{/each}
				<button
					type="button"
					onclick={() => showDocumentSelector = true}
					class="text-xs text-sky-500 hover:underline whitespace-nowrap"
				>
					Upravljaj
				</button>
			</div>
		</div>
	{/if}

	<!-- Error -->
	{#if error}
		<div class="mx-4 my-2 p-3 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 text-sm flex items-center justify-between">
			<span>Error: {error}</span>
			<button
				type="button"
				onclick={() => { error = null; }}
				class="hover:text-red-700 dark:hover:text-red-300"
			>
				<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
				</svg>
			</button>
		</div>
	{/if}

	<!-- Chat Messages -->
	<div
		bind:this={chatContainer}
		class="flex-1 overflow-y-auto px-4 py-4 space-y-4"
	>
		{#if !consultationStore.hasMessages && !isSending}
			<!-- Welcome message -->
			<div class="h-full flex flex-col items-center justify-center text-center py-8">
				<span class="text-6xl mb-4">⚖️</span>
				<h2 class="text-xl font-bold mb-2">Pozdravljeni!</h2>
				<p class="text-gray-600 dark:text-gray-400 max-w-md">
					Postavite pravno vprašanje in AI vam bo odgovoril na podlagi zakonodaje 
					{userStore.country === 'SI' ? 'Slovenije' : 'izbrane države'}.
				</p>
				{#if !userStore.settings.api_keys[providerStore.active]}
					<div class="mt-4 p-4 rounded-lg bg-yellow-50 dark:bg-yellow-900/20 text-sm text-yellow-700 dark:text-yellow-300">
						⚠️ Za polno funkcionalnost prosim nastavite API ključ v 
						<a href="/nastavitve" class="underline font-medium">nastavitvah</a>.
					</div>
				{/if}

				<!-- Quick actions -->
				<div class="mt-6 grid grid-cols-2 gap-3 max-w-lg">
					<button
						type="button"
						onclick={() => showDocumentUpload = true}
						class="p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
					>
						<span class="text-2xl block mb-1">📎</span>
						<span class="text-sm">Dodaj dokument</span>
					</button>
					<button
						type="button"
						onclick={() => showDocumentSelector = true}
						class="p-3 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
					>
						<span class="text-2xl block mb-1">📚</span>
						<span class="text-sm">Upravljaj dokumente</span>
					</button>
				</div>
			</div>
		{:else}
			<!-- Chat history -->
			{#each consultationStore.messages as msg, i (msg.id)}
				<ChatMessage message={msg} isLast={i === consultationStore.messages.length - 1} />
			{/each}

			{#if consultationStore.isStreaming}
				<!-- Streaming indicator -->
				<div class="flex items-center gap-2 text-gray-400 dark:text-gray-500 text-sm">
					<div class="flex gap-1">
						<span class="typing-dot w-2 h-2 bg-sky-500 rounded-full"></span>
						<span class="typing-dot w-2 h-2 bg-sky-500 rounded-full"></span>
						<span class="typing-dot w-2 h-2 bg-sky-500 rounded-full"></span>
					</div>
					<span>AI razmišlja...</span>
				</div>
			{/if}
		{/if}
	</div>

	<!-- Chat Input -->
	<div class="border-t border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
		<!-- Document action buttons -->
		<div class="px-4 pt-2 flex gap-2">
			<button
				type="button"
				onclick={() => showDocumentUpload = true}
				class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
				title="Dodaj dokument"
			>
				<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
				</svg>
				Dodaj dokument
			</button>
			<button
				type="button"
				onclick={() => showDocumentSelector = true}
				class="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
				title="Izberi dokumente za kontekst"
			>
				<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
				</svg>
				Kontekst ({selectedDocumentUuids.size})
			</button>
		</div>

		<div class="px-4 py-3">
			<ChatInput
				placeholder="Kako dolgo je odpovedni rok v Sloveniji?"
				disabled={!userStore.initialized}
				loading={isSending}
				maxLength={2000}
				showVoice={true}
				onsubmit={handleSubmit}
			/>
		</div>
		<p class="text-xs text-center text-gray-400 dark:text-gray-500 pb-2">
			⚠️ Ta AI svetovalec ni nadomestilo za profesionalno pravno pomoč.
		</p>
	</div>
</div>

<!-- Document Upload Modal -->
{#if showDocumentUpload}
	<DocumentUpload
		onupload={handleDocumentUpload}
		onclose={() => showDocumentUpload = false}
	/>
{/if}

<!-- Document Selector Modal -->
{#if showDocumentSelector}
	<div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="dialog" aria-modal="true">
		<div class="bg-white dark:bg-gray-800 rounded-2xl shadow-xl max-w-lg w-full max-h-[90vh] overflow-hidden">
			<!-- Header -->
			<div class="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
				<h2 class="text-xl font-bold">Dokumenti</h2>
				<button
					type="button"
					onclick={() => showDocumentSelector = false}
					class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
					aria-label="Zapri"
				>
					<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
						<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
					</svg>
				</button>
			</div>

			<!-- Content -->
			<div class="p-4 max-h-[70vh] overflow-y-auto">
				<!-- Document selector -->
				<DocumentSelector
					{documents}
					selectedUuids={selectedDocumentUuids}
					ontoggle={handleDocumentToggle}
				/>

				<!-- Divider -->
				<div class="my-4 border-t border-gray-200 dark:border-gray-700"></div>

				<!-- Document list -->
				<DocumentList
					{documents}
					ondelete={handleDocumentDelete}
				/>
			</div>

			<!-- Footer -->
			<div class="p-4 border-t border-gray-200 dark:border-gray-700 flex gap-2">
				<button
					type="button"
					onclick={() => { showDocumentSelector = false; showDocumentUpload = true; }}
					class="flex-1 px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-600 text-white font-medium transition-colors text-sm"
				>
					Dodaj dokument
				</button>
				<button
					type="button"
					onclick={() => showDocumentSelector = false}
					class="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors text-sm"
				>
					Zapri
				</button>
			</div>
		</div>
	</div>
{/if}

<style>
	.typing-dot {
		animation: typing-dot 1.4s infinite;
	}

	.typing-dot:nth-child(2) {
		animation-delay: 0.2s;
	}

	.typing-dot:nth-child(3) {
		animation-delay: 0.4s;
	}

	@keyframes typing-dot {
		0%,
		60%,
		100% {
			opacity: 0.3;
		}
		30% {
			opacity: 1;
		}
	}
</style>