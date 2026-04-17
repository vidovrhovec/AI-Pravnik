<script lang="ts">
	/**
	 * ProviderSelect Component - AI-Pravnik
	 *
	 * Dropdown za izbiro AI providerja.
	 */

	import { providerStore, PROVIDER_CONFIGS, type ProviderType } from '../../stores/provider';

	interface Props {
		/** Trenutno izbran provider */
		value?: ProviderType;

		/** Callback ob spremembi */
		onchange?: (provider: ProviderType) => void;
	}

	let { value = providerStore.active, onchange }: Props = $props();

	let selectedValue = $state(value);

	function handleChange(e: Event) {
		const target = e.target as HTMLSelectElement;
		const newValue = target.value as ProviderType;
		selectedValue = newValue;
		providerStore.setActive(newValue);
		onchange?.(newValue);
	}
</script>

<div class="provider-select space-y-1">
	<label for="provider-select" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
		AI ponudnik
	</label>

	<select
		id="provider-select"
		class="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
		onchange={handleChange}
	>
		{#each Object.entries(PROVIDER_CONFIGS) as [type, config] (type)}
			<option value={type} selected={selectedValue === type}>
				{config.name} {config.free ? '(Brezplačno)' : '(Plačljivo)'}
			</option>
		{/each}
	</select>

	<!-- Status indicator -->
	<div class="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400 mt-1">
		<span class="w-2 h-2 rounded-full {providerStore.status[selectedValue ?? 'groq'] === 'online' ? 'bg-green-500' : providerStore.status[selectedValue ?? 'groq'] === 'offline' ? 'bg-red-500' : 'bg-gray-400'}"></span>
		<span>
			{#if providerStore.status[selectedValue ?? 'groq'] === 'online'}
				Na voljo
			{:else if providerStore.status[selectedValue ?? 'groq'] === 'offline'}
				Ni na voljo
			{:else}
				Neznano
			{/if}
		</span>
		{#if !providerStore.hasApiKey[selectedValue ?? 'groq'] && selectedValue !== 'ollama'}
			<span class="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-2 py-0.5 rounded">
				Brez API ključa
			</span>
		{/if}
	</div>
</div>