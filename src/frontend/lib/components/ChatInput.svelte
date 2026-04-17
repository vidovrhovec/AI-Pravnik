<script lang="ts">
	/**
	 * ChatInput Component - AI-Pravnik
	 *
	 * Input polje za vpis pravnih vprašanj z optional glasovnim vnosom.
	 */

	interface Props {
		/** Placeholder text */
		placeholder?: string;

		/** Ali je input disabled */
		disabled?: boolean;

		/** Ali je v loading stanju */
		loading?: boolean;

		/** Max dolžina vnosa */
		maxLength?: number;

		/** Ali naj pokaže voice input gumb */
		showVoice?: boolean;

		/** Callback ko uporabnik pošlje */
		onsubmit?: (message: string) => void;
	}

	let {
		placeholder = 'Postavite pravno vprašanje...',
		disabled = false,
		loading = false,
		maxLength = 2000,
		showVoice = true,
		onsubmit
	}: Props = $props();

	let value = $state('');
	let isListening = $state(false);

	/**
	 * Pošlji sporočilo
	 */
	function handleSubmit() {
		if (!value.trim() || disabled || loading) return;

		onsubmit?.(value.trim());
		value = '';
	}

	/**
	 * Handle key down (Enter za pošiljanje)
	 */
	function handleKeyDown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			handleSubmit();
		}
	}

	/**
	 * Začni/ustavi glasovni vnos
	 */
	async function toggleVoiceInput() {
		if (!('webkitSpeechRecognition' in window || 'SpeechRecognition' in window)) {
			alert('Vaš brskalnik ne podpira glasovnega vnosa.');
			return;
		}

		const SpeechRecognition = (window as unknown as { SpeechRecognition?: typeof window.SpeechRecognition; webkitSpeechRecognition?: typeof window.SpeechRecognition }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: typeof window.SpeechRecognition }).webkitSpeechRecognition;

		if (!SpeechRecognition) return;

		if (isListening) {
			isListening = false;
			return;
		}

		const recognition = new SpeechRecognition();
		recognition.lang = 'sl-SI';
		recognition.continuous = false;
		recognition.interimResults = true;

		recognition.onresult = (event: SpeechRecognitionEvent) => {
			const results = event.results;
			if (results.length > 0) {
				value = results[0][0].transcript;
			}
		};

		recognition.onend = () => {
			isListening = false;
		};

		recognition.onerror = () => {
			isListening = false;
		};

		isListening = true;
		recognition.start();
	}

	/**
	 * Focus input
	 */
	export function focus() {
		const input = document.querySelector<HTMLInputElement>('#chat-input');
		input?.focus();
	}
</script>

<div class="chat-input-wrapper">
	<form
		onsubmit={(e) => {
			e.preventDefault();
			handleSubmit();
		}}
		class="flex gap-2 items-end"
	>
		<div class="flex-1 relative">
			<textarea
				id="chat-input"
				bind:value
				{placeholder}
				disabled={disabled || loading}
				{maxlength}
				onkeydown={handleKeyDown}
				rows="1"
				class="w-full px-4 py-3 pr-12 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-sky-500 focus:border-transparent resize-none transition-all"
				style="min-height: 48px; max-height: 200px;"
				aria-label="Vprašanje"
			></textarea>

			{#if showVoice}
				<button
					type="button"
					onclick={toggleVoiceInput}
					disabled={disabled || loading}
					class="absolute right-3 bottom-3 p-1 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
					aria-label={isListening ? 'Ustavi glasovni vnos' : 'Začni glasovni vnos'}
					title={isListening ? 'Ustavi' : 'Glasovni vnos'}
				>
					{#if isListening}
						<svg class="w-5 h-5 text-red-500 animate-pulse" fill="currentColor" viewBox="0 0 24 24">
							<path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3z" />
							<path d="M17 11c0 2.76-2.24 5-5 5s-5-2.24-5-5H5c0 3.53 2.61 6.43 6 6.92V21h2v-3.08c3.39-.49 6-3.39 6-6.92h-2z" />
						</svg>
					{:else}
						<svg class="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
						</svg>
					{/if}
				</button>
			{/if}
		</div>

		<button
			type="submit"
			disabled={!value.trim() || disabled || loading}
			class="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium transition-colors flex items-center gap-2"
			aria-label="Pošlji"
		>
			{#if loading}
				<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
				</svg>
				<span class="hidden sm:inline">Pošiljam...</span>
			{:else}
				<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
					<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
				</svg>
				<span class="hidden sm:inline">Pošlji</span>
			{/if}
		</button>
	</form>

	<!-- Character count -->
	<div class="mt-1 text-right text-xs text-gray-400 dark:text-gray-500">
		{value.length}/{maxLength}
	</div>
</div>

<style>
	textarea {
		field-sizing: content;
	}
</style>