<script lang="ts">
	import { onMount } from 'svelte';
	import { userStore, providerStore, PROVIDER_CONFIGS } from '../../stores/index.js';
	import type { ProviderType, PresetPrompt } from '../../shared/types/index.js';
	import { DEFAULT_PRESET_PROMPTS } from '../../shared/types/index.js';

	let isSaving = $state(false);
	let isLoadingModels = $state(false);
	let isTestingApi = $state(false);
	let message = $state<{ type: 'success' | 'error'; text: string } | null>(null);
	let activeTab = $state<ProviderType>('groq');

	// Provider settings
	let endpoints = $state<Record<ProviderType, string>>({
		groq: '',
		openrouter: '',
		ollama: 'http://localhost:11434',
		openai: ''
	});
	
	let apiKeys = $state<Record<ProviderType, string>>({
		groq: '',
		openrouter: '',
		ollama: '',
		openai: ''
	});
	
	let selectedModels = $state<Record<ProviderType, string>>({
		groq: 'llama-3.1-8b-instant',
		openrouter: 'meta-llama/llama-3.1-8b-instruct',
		ollama: 'llama3.1',
		openai: 'gpt-4o-mini'
	});
	
	let models = $state<Record<ProviderType, string[]>>({
		groq: [],
		openrouter: [],
		ollama: [],
		openai: []
	});
	
	let systemPrompts = $state<Record<ProviderType, string>>({
		groq: 'Si pravni svetovalec z izkušnjami v slovenskem pravu. Odgovarjaj jasno in jedrnato.',
		openrouter: 'Si pravni svetovalec z izkušnjami v slovenskem pravu. Odgovarjaj jasno in jedrnato.',
		ollama: 'Si pravni svetovalec z izkušnjami v slovenskem pravu. Odgovarjaj jasno in jedrnato.',
		openai: 'Si pravni svetovalec z izkušnjami v slovenskem pravu. Odgovarjaj jasno in jedrnato.'
	});

	let darkMode = $state(false);
	let showApiKey = $state<Record<ProviderType, boolean>>({
		groq: false,
		openrouter: false,
		ollama: false,
		openai: false
	});

	const presetPrompts: PresetPrompt[] = DEFAULT_PRESET_PROMPTS;

	onMount(async () => {
		darkMode = userStore.settings.temna_tema;
		await loadProviderSettings();
	});

	async function loadProviderSettings() {
		try {
			for (const provider of Object.keys(PROVIDER_CONFIGS) as ProviderType[]) {
				const config = PROVIDER_CONFIGS[provider];
				endpoints[provider] = config.baseUrl;
				selectedModels[provider] = config.defaultModel;
				
				const key = userStore.settings.api_keys[provider];
				if (key) {
					apiKeys[provider] = '••••••••••••';
				}
			}
		} catch (err) {
			console.error('Napaka pri nalaganju nastavitev:', err);
		}
	}

	function handleTabChange(tab: ProviderType) {
		activeTab = tab;
	}

	async function testApiKey(provider: ProviderType) {
		isTestingApi = true;
		message = null;
		try {
			const endpoint = endpoints[provider] || PROVIDER_CONFIGS[provider].baseUrl;
			const key = apiKeys[provider];
			
			if (!key || key.startsWith('•••')) {
				message = { type: 'error', text: 'Vnesite API ključ.' };
				return;
			}

			const response = await fetch(`${endpoint}/models`, {
				headers: { 'Authorization': `Bearer ${key}` }
			});

			if (response.ok) {
				message = { type: 'success', text: 'API ključ je veljaven!' };
				providerStore.setStatus(provider, 'online');
			} else {
				message = { type: 'error', text: 'API ključ ni veljaven.' };
				providerStore.setStatus(provider, 'offline');
			}
		} catch (err) {
			message = { type: 'error', text: `Napaka pri preverbi: ${err}` };
		} finally {
			isTestingApi = false;
		}
	}

	async function refreshModels(provider: ProviderType) {
		isLoadingModels = true;
		message = null;
		try {
			const endpoint = endpoints[provider] || PROVIDER_CONFIGS[provider].baseUrl;
			const key = apiKeys[provider];
			
			if (provider !== 'ollama' && (!key || key.startsWith('•••'))) {
				message = { type: 'error', text: 'Vnesite API ključ najprej.' };
				return;
			}

			const response = await fetch(`${endpoint}/models`, {
				headers: provider === 'ollama' ? {} : { 'Authorization': `Bearer ${key}` }
			});

			if (response.ok) {
				const data = await response.json();
				models[provider] = data.data?.map((m: any) => m.id) || data.models?.map((m: any) => m.name) || [];
				message = { type: 'success', text: `Naloženih ${models[provider].length} modelov.` };
			} else {
				message = { type: 'error', text: 'Napaka pri nalaganju modelov.' };
			}
		} catch (err) {
			message = { type: 'error', text: `Napaka: ${err}` };
		} finally {
			isLoadingModels = false;
		}
	}

	function applyPresetPrompt(presetId: string) {
		const preset = presetPrompts.find(p => p.id === presetId);
		if (preset) {
			systemPrompts[activeTab] = preset.prompt;
		}
	}

	function toggleApiKeyVisibility(provider: ProviderType) {
		showApiKey[provider] = !showApiKey[provider];
	}

	async function saveSettings() {
		isSaving = true;
		message = null;
		try {
			await userStore.setTheme(darkMode);
			await userStore.setProvider(activeTab);
			
			for (const provider of Object.keys(apiKeys) as ProviderType[]) {
				const key = apiKeys[provider];
				if (key && !key.startsWith('•••')) {
					await userStore.setApiKey(provider, key);
				}
			}

			message = { type: 'success', text: 'Nastavitve shranjene!' };
		} catch (err) {
			console.error('Napaka pri shranjevanju:', err);
			message = { type: 'error', text: 'Napaka pri shranjevanju nastavitev.' };
		} finally {
			isSaving = false;
		}
	}

	function getCurrentConfig() {
		return PROVIDER_CONFIGS[activeTab];
	}

	function getCurrentSettings() {
		return {
			endpoint: endpoints[activeTab],
			apiKey: apiKeys[activeTab],
			selectedModel: selectedModels[activeTab],
			models: models[activeTab],
			systemPrompt: systemPrompts[activeTab]
		};
	}
</script>

<svelte:head>
	<title>Nastavitve - AI-Pravnik</title>
</svelte:head>

<div class="max-w-2xl mx-auto">
	<header class="py-8">
		<h1 class="text-3xl font-bold mb-2">Nastavitve</h1>
		<p class="text-gray-600 dark:text-gray-400">Prilagodite AI-Pravnik vašim potrebam.</p>
	</header>

	{#if message}
		<div class="mb-4 p-4 rounded-lg {message.type === 'success' ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400' : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'}">
			{message.text}
			<button onclick={() => message = null} class="ml-2 underline">Zapri</button>
		</div>
	{/if}

	<form onsubmit={(e) => { e.preventDefault(); saveSettings(); }} class="space-y-8">
		<!-- Provider Section -->
		<section class="p-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
			<h2 class="text-xl font-bold mb-4">AI Ponudnik</h2>

			<!-- Provider Tabs -->
			<div class="flex gap-2 mb-6 overflow-x-auto pb-2">
				{#each Object.entries(PROVIDER_CONFIGS) as [type, config] (type)}
					<button
						type="button"
						onclick={() => handleTabChange(type as ProviderType)}
						class="px-4 py-2 rounded-lg font-medium transition-all whitespace-nowrap {activeTab === type ? 'bg-sky-500 text-white' : 'bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600'}"
					>
						<div class="flex items-center gap-2">
							<span class="w-2 h-2 rounded-full {providerStore.status[type as ProviderType] === 'online' ? 'bg-green-400' : providerStore.status[type as ProviderType] === 'offline' ? 'bg-red-400' : 'bg-gray-400'}"></span>
							<span>{config.name}</span>
						</div>
					</button>
				{/each}
			</div>

			<!-- Active Provider Settings -->
			<div class="space-y-4">
				<!-- API Endpoint -->
				<div>
					<label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
						API Endpoint
					</label>
					<input
						type="url"
						bind:value={endpoints[activeTab]}
						placeholder={getCurrentConfig().baseUrl}
						class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500"
					/>
					<p class="mt-1 text-xs text-gray-500">Privzeto: {getCurrentConfig().baseUrl}</p>
				</div>

				<!-- API Key -->
				{#if activeTab !== 'ollama'}
					<div>
						<label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
							API Ključ
						</label>
						<div class="flex gap-2">
							<input
								type={showApiKey[activeTab] ? 'text' : 'password'}
								bind:value={apiKeys[activeTab]}
								placeholder="sk-..."
								class="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500"
							/>
							<button
								type="button"
								onclick={() => toggleApiKeyVisibility(activeTab)}
								class="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
							>
								{#if showApiKey[activeTab]}
									<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242" />
									</svg>
								{:else}
									<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
									</svg>
								{/if}
							</button>
							<button
								type="button"
								onclick={() => testApiKey(activeTab)}
								disabled={isTestingApi}
								class="px-4 py-2 rounded-lg bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors disabled:opacity-50"
							>
								{#if isTestingApi}
									<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
									</svg>
								{:else}
									Test
								{/if}
							</button>
						</div>
					</div>
				{:else}
					<div class="p-3 rounded-lg bg-gray-50 dark:bg-gray-900 text-sm text-gray-600 dark:text-gray-400">
						Ollama teče lokalno na <code class="bg-gray-200 dark:bg-gray-800 px-1 rounded">{endpoints[activeTab]}</code> in ne potrebuje API ključa.
					</div>
				{/if}

				<!-- Model Selection -->
				<div>
					<label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
						Model
					</label>
					<div class="flex gap-2">
						<select
							bind:value={selectedModels[activeTab]}
							class="flex-1 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500"
						>
							<option value={getCurrentConfig().defaultModel}>{getCurrentConfig().defaultModel} (privzeti)</option>
							{#each getCurrentSettings().models as model}
								<option value={model}>{model}</option>
							{/each}
						</select>
						<button
							type="button"
							onclick={() => refreshModels(activeTab)}
							disabled={isLoadingModels}
							class="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors disabled:opacity-50"
						>
							{#if isLoadingModels}
								<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
									<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
								</svg>
							{:else}
								<span class="flex items-center gap-1">
									<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
										<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
									</svg>
									Osveži
								</span>
							{/if}
						</button>
					</div>
					{#if getCurrentSettings().models.length > 0}
						<p class="mt-1 text-xs text-gray-500">Na voljo: {getCurrentSettings().models.length} modelov</p>
					{/if}
				</div>

				<!-- System Prompt -->
				<div>
					<label class="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
						Sistemski Prompt
					</label>
					<textarea
						bind:value={systemPrompts[activeTab]}
						rows="6"
						placeholder="Si pravni svetovalec..."
						class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 focus:ring-2 focus:ring-sky-500 resize-none font-mono text-sm"
					></textarea>

					<!-- Preset Prompts -->
					<div class="mt-2">
						<select
							onchange={(e) => applyPresetPrompt((e.target as HTMLSelectElement).value)}
							class="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-sm"
						>
							<option value="">Izberi preset...</option>
							{#each presetPrompts as preset (preset.id)}
								<option value={preset.id}>{preset.name} - {preset.description}</option>
							{/each}
						</select>
					</div>
				</div>
			</div>
		</section>

		<!-- Country Selection -->
		<section class="p-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
			<h2 class="text-xl font-bold mb-4">Država</h2>
			<p class="text-sm text-gray-500 dark:text-gray-400 mb-4">
				Določite državo, katere zakonodaja bo uporabljena za odgovore.
			</p>
			<select
				value={userStore.country}
				onchange={(e) => userStore.setCountry((e.target as HTMLSelectElement).value)}
				class="w-full px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800"
			>
				<option value="SI">Slovenija</option>
				<option value="DE">Nemčija</option>
				<option value="GB">Združeno kraljestvo</option>
				<option value="AT">Avstrija</option>
				<option value="HR">Hrvaška</option>
			</select>
		</section>

		<!-- Theme -->
		<section class="p-6 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800">
			<h2 class="text-xl font-bold mb-4">Videz</h2>
			<div class="flex items-center justify-between">
				<div>
					<p class="font-medium">Temna tema</p>
					<p class="text-sm text-gray-500 dark:text-gray-400">Preklopite med svetlo in temno temo.</p>
				</div>
				<button
					type="button"
					onclick={() => darkMode = !darkMode}
					class="relative w-14 h-7 rounded-full transition-colors {darkMode ? 'bg-sky-500' : 'bg-gray-300 dark:bg-gray-600'}"
					role="switch"
					aria-checked={darkMode}
				>
					<span class="absolute top-0.5 left-0.5 w-6 h-6 rounded-full bg-white transition-transform {darkMode ? 'translate-x-7' : ''}"></span>
				</button>
			</div>
		</section>

		<!-- Save Button -->
		<div class="flex justify-end gap-4">
			<button
				type="submit"
				disabled={isSaving}
				class="px-6 py-3 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:bg-gray-300 dark:disabled:bg-gray-700 disabled:cursor-not-allowed text-white font-medium transition-colors"
			>
				{#if isSaving}
					<span class="flex items-center gap-2">
						<svg class="w-5 h-5 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
						</svg>
						Shranjujem...
					</span>
				{:else}
					Shrani nastavitve
				{/if}
			</button>
		</div>
	</form>

	<!-- Danger Zone -->
	<section class="mt-8 p-6 rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
		<h2 class="text-xl font-bold mb-4 text-red-600 dark:text-red-400">Nevarno območje</h2>
		<p class="text-sm text-red-600 dark:text-red-400 mb-4">Naslednje akcije so nepovratne. Bodite previdni.</p>
		<div class="flex gap-4">
			<button
				type="button"
				onclick={() => { if (confirm('Ali ste prepričani, da želite izbrisati vso zgodovino posvetovanj?')) { /* TODO */ } }}
				class="px-4 py-2 rounded-lg border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
			>
				Izbriši zgodovino
			</button>
			<button
				type="button"
				onclick={() => { if (confirm('Ali ste prepričani, da želite izbrisati vse podatke?')) { /* TODO */ } }}
				class="px-4 py-2 rounded-lg border border-red-300 dark:border-red-700 text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-900/30 transition-colors"
			>
				Izbriši vse podatke
			</button>
		</div>
	</section>
</div>