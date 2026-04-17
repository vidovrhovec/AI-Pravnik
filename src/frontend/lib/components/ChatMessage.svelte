<script lang="ts">
	/**
	 * ChatMessage Component - AI-Pravnik
	 *
	 * Prikaz posameznega sporočila v chat pogovoru.
	 */

	import { formatRelativeTime } from '../utils/format';
	import type { ConsultationMessage } from '../../stores/consultation';

	interface Props {
		/** Sporočilo */
		message: ConsultationMessage;

		/** Ali je zadnje sporočilo (za focus) */
		isLast?: boolean;
	}

	let { message, isLast = false }: Props = $props();

	/** Ali je sporočilo od uporabnika */
	const isUser = $derived(message.role === 'user');

	/** Ali je sporočilo od AI */
	const isAssistant = $derived(message.role === 'assistant');

	/** Ali se sporočilo še vedno trema */
	const isStreaming = $derived(message.isStreaming);

	/** Formatted timestamp */
	const formattedTime = $derived(formatRelativeTime(message.timestamp));

	/**
	 * Enostavna Markdown v HTML pretvorba
	 */
	function formatMarkdown(text: string): string {
		return text
			// Bold
			.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
			// Italic
			.replace(/\*(.+?)\*/g, '<em>$1</em>')
			// Code blocks
			.replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
			// Inline code
			.replace(/`(.+?)`/g, '<code>$1</code>')
			// Links
			.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')
			// Lists
			.replace(/^- (.+)$/gm, '<li>$1</li>')
			.replace(/(<li>.*<\/li>\n?)+/g, '<ul>$&</ul>')
			// Paragraphs
			.replace(/\n\n/g, '</p><p>')
			.replace(/\n/g, '<br>');
	}
</script>

<div
	class="chat-message flex gap-3 {isUser ? 'flex-row-reverse' : ''} {isLast ? 'mb-0' : 'mb-6'}"
	role="article"
	aria-label="{isUser ? 'Vaše sporočilo' : 'AI odgovor'}"
>
	<!-- Avatar -->
	<div
		class="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-lg {isUser
			? 'bg-sky-500 text-white'
			: 'bg-gray-200 dark:bg-gray-700'}"
	>
		{#if isUser}
			<span aria-hidden="true">👤</span>
		{:else if isStreaming}
			<span class="animate-pulse">⚖️</span>
		{:else}
			<span aria-hidden="true">⚖️</span>
		{/if}
	</div>

	<!-- Content -->
	<div class="flex-1 space-y-2">
		<!-- Header -->
		<div class="flex items-center gap-2 text-sm {isUser ? 'justify-end' : ''}">
			<span class="font-medium {isUser ? 'text-sky-600 dark:text-sky-400' : 'text-gray-600 dark:text-gray-400'}">
				{isUser ? 'Vi' : 'AI Pravnik'}
			</span>
			<span class="text-gray-400 dark:text-gray-500 text-xs">
				{formattedTime}
			</span>
			{#if message.provider}
				<span class="text-xs text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">
					{message.provider}
				</span>
			{/if}
		</div>

		<!-- Message Bubble -->
		<div
			class="chat-bubble {isUser
				? 'bg-sky-500 text-white ml-auto'
				: 'bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100'} rounded-2xl px-4 py-3 max-w-[85%]"
		>
			{#if isStreaming && !message.content}
				<!-- Loading dots -->
				<div class="flex items-center gap-1">
					<span class="typing-dot w-2 h-2 bg-gray-400 rounded-full"></span>
					<span class="typing-dot w-2 h-2 bg-gray-400 rounded-full"></span>
					<span class="typing-dot w-2 h-2 bg-gray-400 rounded-full"></span>
				</div>
			{:else}
				<!-- Content -->
				<div class="prose dark:prose-invert prose-sm max-w-none whitespace-pre-wrap break-words">
					{#if isAssistant}
						{@html formatMarkdown(message.content)}
					{:else}
						{message.content}
					{/if}
				</div>
			{/if}
		</div>

		<!-- References (AI only) -->
		{#if isAssistant && message.references && message.references.length > 0}
			<div class="mt-2 space-y-2">
				<p class="text-xs text-gray-500 dark:text-gray-400 font-medium">
					📚 Reference na zakone:
				</p>
				{#each message.references as ref (ref.zakonId)}
					<a
						href="/zakoni/{ref.zakonId}"
						class="block p-2 rounded-lg border-l-4 border-sky-500 bg-sky-50 dark:bg-sky-900/20 hover:bg-sky-100 dark:hover:bg-sky-900/30 transition-colors"
					>
						<div class="flex items-center justify-between">
							<span class="font-medium text-sm text-gray-900 dark:text-gray-100">
								{ref.title}
							</span>
							{#if ref.clen}
								<span class="text-xs text-gray-500 dark:text-gray-400">
									člen {ref.clen}
								</span>
							{/if}
						</div>
						{#if ref.context}
							<p class="text-xs text-gray-600 dark:text-gray-400 mt-1">
								{ref.context}
							</p>
						{/if}
					</a>
				{/each}
			</div>
		{/if}

		<!-- Token info (AI only) -->
		{#if isAssistant && message.tokens}
			<div class="text-xs text-gray-400 dark:text-gray-500">
				~{message.tokens} tokenov
			</div>
		{/if}
	</div>
</div>

<style>
	.prose :global(p) {
		margin: 0.5rem 0;
	}

	.prose :global(ul),
	.prose :global(ol) {
		margin: 0.5rem 0;
		padding-left: 1.5rem;
	}

	.prose :global(code) {
		background: rgba(0, 0, 0, 0.05);
		padding: 0.125rem 0.25rem;
		border-radius: 0.25rem;
		font-size: 0.875em;
	}

	:global(.dark .prose code) {
		background: rgba(255, 255, 255, 0.1);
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

	.typing-dot {
		animation: typing-dot 1.4s infinite;
	}

	.typing-dot:nth-child(2) {
		animation-delay: 0.2s;
	}

	.typing-dot:nth-child(3) {
		animation-delay: 0.4s;
	}
</style>