<script lang="ts">
	/**
	 * CountrySelect Component - AI-Pravnik
	 *
	 * Dropdown za izbiro države.
	 */

	import { userStore } from '../../stores/user';
	import { SUPPORTED_COUNTRIES, getCountryName } from '../utils/detect';

	interface Props {
		/** Trenutno izbrana država */
		value?: string;

		/** Callback ob spremembi */
		onChange?: (country: string) => void;
	}

	let { value = userStore.country, onChange }: Props = $props();

	let selectedValue = $state(value);

	function handleChange(e: Event) {
		const target = e.target as HTMLSelectElement;
		const newValue = target.value;
		selectedValue = newValue;
		userStore.setCountry(newValue);
		onChange?.(newValue);
	}
</script>

<div class="country-select space-y-1">
	<label for="country-select" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
		Država
	</label>

	<select
		id="country-select"
		class="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-sky-500 focus:border-transparent transition-all"
		onchange={handleChange}
	>
		{#each Object.entries(SUPPORTED_COUNTRIES) as [code, country] (code)}
			<option value={code} selected={selectedValue === code}>
				{country.name}
			</option>
		{/each}
	</select>

	<p class="text-xs text-gray-500 dark:text-gray-400">
		Odgovori bodo temeljili na zakonodaji te države.
	</p>
</div>