/**
 * Service Worker - AI-Pravnik
 *
 * PWA Service Worker za offline funkcionalnost.
 */

/// <reference lib="webworker" />

declare const self: ServiceWorkerGlobalScope;

const CACHE_NAME = 'ai-pravnik-v1';
const STATIC_ASSETS = [
	'/',
	'/posvetovanja',
	'/zakoni',
	'/nastavitve',
	'/manifest.json',
	'/favicon.png'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
	console.log('[SW] Installing service worker...');

	event.waitUntil(
		caches.open(CACHE_NAME).then((cache) => {
			console.log('[SW] Caching static assets');
			return cache.addAll(STATIC_ASSETS);
		})
	);

	self.skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event) => {
	console.log('[SW] Activating service worker...');

	event.waitUntil(
		caches.keys().then((cacheNames) => {
			return Promise.all(
				cacheNames
					.filter((name) => name !== CACHE_NAME)
					.map((name) => {
						console.log('[SW] Deleting old cache:', name);
						return caches.delete(name);
					})
			);
		})
	);

	self.clients.claim();
});

// Fetch event - cache-first for static, network-first for API
self.addEventListener('fetch', (event) => {
	const { request } = event;
	const url = new URL(request.url);

	// Skip non-GET requests
	if (request.method !== 'GET') {
		return;
	}

	// Skip cross-origin requests
	if (url.origin !== self.location.origin) {
		return;
	}

	// API requests: Network-first
	if (url.pathname.startsWith('/api/') || 
		url.hostname.includes('groq.com') ||
		url.hostname.includes('openrouter.ai') ||
		url.hostname.includes('openai.com') ||
		url.hostname.includes('localhost:11434')) {
		event.respondWith(networkFirst(request));
		return;
	}

	// Static assets: Cache-first
	event.respondWith(cacheFirst(request));
});

/**
 * Cache-first strategy
 */
async function cacheFirst(request: Request): Promise<Response> {
	const cache = await caches.open(CACHE_NAME);
	const cachedResponse = await cache.match(request);

	if (cachedResponse) {
		console.log('[SW] Cache hit:', request.url);
		return cachedResponse;
	}

	console.log('[SW] Cache miss, fetching:', request.url);
	try {
		const networkResponse = await fetch(request);

		// Cache successful responses
		if (networkResponse.ok && networkResponse.status === 200) {
			cache.put(request, networkResponse.clone());
		}

		return networkResponse;
	} catch (error) {
		console.error('[SW] Fetch failed:', error);

		// Return offline page for navigation requests
		if (request.mode === 'navigate') {
			return cache.match('/') as Promise<Response>;
		}

		throw error;
	}
}

/**
 * Network-first strategy
 */
async function networkFirst(request: Request): Promise<Response> {
	try {
		const networkResponse = await fetch(request);

		// Cache successful responses
		if (networkResponse.ok && networkResponse.status === 200) {
			const cache = await caches.open(CACHE_NAME);
			cache.put(request, networkResponse.clone());
		}

		return networkResponse;
	} catch (error) {
		console.log('[SW] Network failed, trying cache:', request.url);

		const cache = await caches.open(CACHE_NAME);
		const cachedResponse = await cache.match(request);

		if (cachedResponse) {
			return cachedResponse;
		}

		throw error;
	}
}

// Background sync for pending consultations
self.addEventListener('sync', (event) => {
	console.log('[SW] Background sync:', (event as unknown as { tag: string }).tag);
});

// Push notifications
self.addEventListener('push', (event) => {
	const data = event?.data?.json();

	console.log('[SW] Push received:', data);

	const options: NotificationOptions = {
		body: data?.body || 'Novo obvestilo od AI-Pravnika',
		icon: '/icons/icon-192.png',
		badge: '/icons/icon-maskable.png',
		vibrate: [200, 100, 200],
		tag: data?.tag || 'default',
		actions: data?.actions || []
	};

	event.waitUntil(
		self.registration.showNotification(data?.title || 'AI-Pravnik', options)
	);
});

// Notification click handler
self.addEventListener('notificationclick', (event) => {
	console.log('[SW] Notification clicked:', event.notification.tag);

	event.notification.close();

	// Open the app
	event.waitUntil(
		self.clients.matchAll({ type: 'window' }).then((clients) => {
			// Focus existing window or open new
			for (const client of clients) {
				if ('focus' in client) {
					return (client as WindowClient).focus();
				}
			}
			return self.clients.openWindow('/');
		})
	);
});

// Message handler
self.addEventListener('message', (event) => {
	console.log('[SW] Message received:', event.data);

	if (event.data?.type === 'SKIP_WAITING') {
		self.skipWaiting();
	}
});

export {};