<script lang="ts">
	import '../app.css';
	import { onMount } from 'svelte';
	import { userStore } from '../stores';
	
	// Props for Svelte 5
	let { children } = $props();
	
	// State for mobile drawer
	let drawerOpen = $state(false);
	let isLoading = $state(true);

	onMount(async () => {
		// Initialize user store
		await userStore.initialize();
		isLoading = false;
	});

	// Apply theme on mount
	$effect(() => {
		if (typeof document !== 'undefined') {
			document.documentElement.classList.toggle('dark', userStore.settings.temna_tema);
		}
	});
</script>

<svelte:head>
	<title>AI-Pravnik - Virtualni pravni svetovalec</title>
</svelte:head>

{#if isLoading}
	<div class="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
		<div class="text-center">
			<div class="animate-spin rounded-full h-16 w-16 border-b-2 border-sky-500 mx-auto mb-4"></div>
			<p class="text-gray-500 dark:text-gray-400">Nalaganje AI-Pravnika...</p>
		</div>
	</div>
{:else}
	<div class="min-h-screen bg-gray-50 dark:bg-gray-900">
		<!-- Mobile Drawer -->
		<div class="fixed inset-0 z-50 lg:hidden {drawerOpen ? 'block' : 'hidden'}">
			<!-- Backdrop -->
			<button 
				class="absolute inset-0 bg-black/50"
				onclick={() => drawerOpen = false}
				aria-label="Zapri meni"
			></button>
			
			<!-- Drawer panel -->
			<div class="absolute left-0 top-0 bottom-0 w-64 bg-white dark:bg-gray-800 p-4 shadow-xl">
				<nav class="space-y-2">
					<a href="/" class="block px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onclick={() => drawerOpen = false}>
						Domov
					</a>
					<a href="/posvetovanja" class="block px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onclick={() => drawerOpen = false}>
						Posvetovanja
					</a>
					<a href="/zakoni" class="block px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onclick={() => drawerOpen = false}>
						Zakoni
					</a>
					<a href="/nastavitve" class="block px-3 py-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700" onclick={() => drawerOpen = false}>
						Nastavitve
					</a>
				</nav>
			</div>
		</div>

		<!-- App Bar -->
		<header class="sticky top-0 z-40 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
			<div class="max-w-6xl mx-auto px-4 py-3">
				<div class="flex items-center justify-between">
					<!-- Mobile menu button -->
					<button 
						class="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700"
						onclick={() => drawerOpen = true}
						aria-label="Odpri meni"
					>
						<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
							<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
						</svg>
					</button>

					<!-- Logo -->
					<a href="/" class="flex items-center gap-2">
						<span class="text-2xl">⚖️</span>
						<span class="font-bold text-xl hidden sm:inline">AI-Pravnik</span>
					</a>

					<!-- Desktop Nav -->
					<nav class="hidden lg:flex items-center gap-6">
						<a href="/" class="hover:text-sky-500 transition-colors">Domov</a>
						<a href="/posvetovanja" class="hover:text-sky-500 transition-colors">Posvetovanja</a>
						<a href="/zakoni" class="hover:text-sky-500 transition-colors">Zakoni</a>
					</nav>

					<!-- Right side -->
					<div class="flex items-center gap-2">
						<a href="/nastavitve" class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800" aria-label="Nastavitve">
							<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
								<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
							</svg>
						</a>
					</div>
				</div>
			</div>
		</header>

		<!-- Main Content -->
		<main class="container mx-auto px-4 py-6 pb-20">
			{@render children()}
		</main>

		<!-- Footer -->
		<footer class="fixed bottom-0 left-0 right-0 p-2 text-center text-xs text-gray-400 dark:text-gray-600 bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-t border-gray-200 dark:border-gray-800">
			⚠️ Ta AI svetovalec ni nadomestilo za profesionalno pravno pomoč.
			<span class="hidden sm:inline">Za pomembne zadeve se posvetujte z odvetnikom.</span>
		</footer>
	</div>
{/if}