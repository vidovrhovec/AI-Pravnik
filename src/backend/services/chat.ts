/**
 * Chat Service
 * 
 * Centralna storitev za upravljanje AI posvetovanj.
 * Povezuje provider adapterje, retry logiko in fallback verigo.
 * 
 * Odgovornosti:
 * - Pošiljanje vprašanj AI providerjem
 * - Upravljanje streaming odgovorov
 * - Buildanje system prompta s pravnim kontekstom
 * - Rate limiting (client-side)
 * - Shranjevanje posvetovanj (delegirano DB service-ju)
 */

import type {
	ChatCompletionRequest,
	ChatCompletionResponse,
	ChatCompletionChunk,
	Message,
	ProviderConfig
} from '$shared/types/api';
import { FallbackProvider, type FallbackOptions } from './fallback';
import { createProvider, createProviders, type SupportedProvider } from './providers/factory';
import type { AIProvider } from './providers/base';
import { ProviderError } from './providers/base';

// ============================================
// TYPES
// ============================================

export interface ChatServiceConfig {
	/** Provider konfiguracije (vrstni red = fallback vrstni red) */
	providers: ProviderConfig[];

	/** Privzeti model za vsakega providerja */
	defaultModels?: Partial<Record<SupportedProvider, string>>;

	/** System prompt (pravni kontekst) */
	systemPrompt?: string;

	/** Fallback options */
	fallbackOptions?: FallbackOptions;

	/** Rate limiting: maksimalno sporočil na minuto */
	rateLimitPerMinute?: number;
}

export interface ChatMessage {
	role: Message['role'];
	content: string;
}

export interface ConsultationRequest {
	/** Uporabnikovo vprašanje */
	question: string;

	/** Država (ISO 2-letter code, npr. "SI") */
	country?: string;

	/** Jezik (ISO 2-letter code, npr. "sl") */
	language?: string;

	/** Dodatni kontekst (npr. zakoni, prejšnje sporočilo) */
	context?: string;

	/** Želeni model (prepiše privzetega) */
	model?: string;

	/** Ali naj uporabi streaming? */
	stream?: boolean;
}

export interface ConsultationResponse {
	/** AI odgovor */
	content: string;

	/** Provider, ki je odgovoril */
	provider: string;

	/** Uporabljeni model */
	model: string;

	/** Porabljeni tokeni */
	usage: {
		prompt_tokens: number;
		completion_tokens: number;
		total_tokens: number;
	};

	/	/** Ali je bilo potrebno fallback? */
	fallbackUsed: boolean;
}

// ============================================
// RATE LIMITER
// ============================================

class ClientRateLimiter {
	private timestamps: number[] = [];
	private readonly limit: number;
	private readonly windowMs: number;

	constructor(limit: number, windowMs: number = 60_000) {
		this.limit = limit;
		this.windowMs = windowMs;
	}

	/**
	 * Ali lahko pošljemo novo sporočilo?
	 */
	get canProceed(): boolean {
		this.cleanup();
		return this.timestamps.length < this.limit;
	}

	/**
	 * Koliko sekund moramo čakati pred naslednjim pošiljanjem?
	 */
	get waitSeconds(): number {
		if (this.canProceed) return 0;
		const oldest = this.timestamps[0];
		if (!oldest) return 0;
		const elapsed = Date.now() - oldest;
		return Math.max(0, Math.ceil((this.windowMs - elapsed) / 1000));
	}

	/**
	 * Zabeleži pošiljanje sporočila
	 */
	record(): void {
		this.timestamps.push(Date.now());
	}

	/**
	 * Počisti stare vnose
	 */
	private cleanup(): void {
		const cutoff = Date.now() - this.windowMs;
		this.timestamps = this.timestamps.filter(ts => ts > cutoff);
	}
}

// ============================================
// DEFAULT SYSTEM PROMPTS
// ============================================

const DEFAULT_SYSTEM_PROMPT = `Si AI pravni svetovalec. Tvoja naloga je odgovarjati na pravna vprašanja uporabnikov na podlagi zakonodaje njihove države.

PRAVILA:
1. Vedno odgovarjaj v jeziku, ki ga uporablja uporabnik.
2. Nanašaj se na konkretne zakone in člene, kadar je mogoče.
3. Jasno povej, da si AI in da tvoji nasveti NISO nadomestilo za odvetnika.
4. Če nisi prepričan, to izrecno povej.
5. Prikaži tudi izvorne člene zakonov, če so na voljo.

OPOZORILO: Ta AI svetovalec ni nadomestilo za profesionalno pravno pomoč. Za pomembne pravne zadeve se posvetujte z odvetnikom.`;

function buildSystemPrompt(country: string, language: string, context?: string): string {
	let prompt = DEFAULT_SYSTEM_PROMPT;

	prompt += `\n\nDržava uporabnika: ${country}`;
	prompt += `\nJezik odgovora: ${language}`;

	if (context) {
		prompt += `\n\nRelevantna zakonodaja in kontekst:\n${context}`;
	}

	return prompt;
}

// ============================================
// DEFAULT MODELS
// ============================================

const DEFAULT_MODELS: Record<SupportedProvider, string> = {
	groq: 'llama-3.1-8b-instant',
	openrouter: 'meta-llama/llama-3.1-8b-instruct',
	openai: 'gpt-4o-mini',
	ollama: 'llama3.1'
};

// ============================================
// CHAT SERVICE
// ============================================

export class ChatService {
	private fallbackProvider: FallbackProvider;
	private rateLimiter: ClientRateLimiter;
	private config: ChatServiceConfig;

	constructor(config: ChatServiceConfig) {
		this.config = config;

		// Ustvari providerje
		const providers = createProviders(config.providers);
		if (providers.length === 0) {
			throw new Error('Noben provider ni na voljo. Preverite nastavitve.');
		}

		// Ustvari fallback verigo
		this.fallbackProvider = new FallbackProvider(providers, {
			retryBeforeFallback: true,
			retryOptions: {
				maxRetries: 2,
				backoffMs: 1000
			},
			...config.fallbackOptions,
			onFallback: (failed, error, next) => {
				console.warn(`[ChatService] Provider "${failed}" odpovedal, preklapljam na "${next}"`);
				config.fallbackOptions?.onFallback?.(failed, error, next);
			}
		});

		// Rate limiter (privzeto 20 sporočil/min)
		this.rateLimiter = new ClientRateLimiter(config.rateLimitPerMinute ?? 20);
	}

	// ============================================
	// CHAT (Non-streaming)
	// ============================================

	async chat(request: ConsultationRequest): Promise<ConsultationResponse> {
		// Preveri rate limit
		if (!this.rateLimiter.canProceed) {
			const waitSec = this.rateLimiter.waitSeconds;
			throw new ProviderError(
				`Rate limit dosežen. Počakajte ${waitSec} sekund pred naslednjim vprašanjem.`,
				'ChatService',
				429,
				true,
				'RATE_LIMITED'
			);
		}

		// Zabeleži pošiljanje
		this.rateLimiter.record();

		// Pripravi sporočila
		const messages = this.buildMessages(request);

		// Določi model
		const defaultModels = { ...DEFAULT_MODELS, ...this.config.defaultModels };
		const model = request.model ?? this.getModelForActiveProvider(defaultModels);

		// Pripravi API zahtevo
		const chatRequest: ChatCompletionRequest = {
			model,
			messages,
			temperature: 0.7,
			max_tokens: 2000
		};

		// Pošlji zahtevo (z fallback)
		const response = await this.fallbackProvider.chat(chatRequest);

		// Obdelaj odgovor
		const content = response.choices[0]?.message.content ?? '';
		if (!content) {
			throw new ProviderError(
				'AI ni vrnil odgovora',
				response.model,
				0,
				true
			);
		}

		return {
			content,
			provider: this.fallbackProvider.activeProvider.name,
			model: response.model,
			usage: response.usage,
			fallbackUsed: response.model !== chatRequest.model
		};
	}

	// ============================================
	// CHAT STREAM (Streaming)
	// ============================================

	async *chatStream(
		request: ConsultationRequest
	): AsyncGenerator<{ type: 'token' | 'done' | 'error'; data: string | ChatCompletionChunk }, void, unknown> {
		// Preveri rate limit
		if (!this.rateLimiter.canProceed) {
			yield {
				type: 'error',
				data: `Rate limit dosežen. Počakajte ${this.rateLimiter.waitSeconds} sekund.`
			};
			return;
		}

		this.rateLimiter.record();

		const messages = this.buildMessages(request);
		const defaultModels = { ...DEFAULT_MODELS, ...this.config.defaultModels };
		const model = request.model ?? this.getModelForActiveProvider(defaultModels);

		const chatRequest: ChatCompletionRequest = {
			model,
			messages,
			temperature: 0.7,
			max_tokens: 2000,
			stream: true
		};

		try {
			const generator = this.fallbackProvider.chatStream(chatRequest);

			for await (const chunk of generator) {
				const delta = chunk.choices[0]?.delta;
				if (delta?.content) {
					yield { type: 'token', data: delta.content };
				}
				yield { type: 'token', data: chunk };
			}

			yield { type: 'done', data: '' };
		} catch (error) {
			const message = error instanceof Error ? error.message : String(error);
			yield { type: 'error', data: message };
		}
	}

	// ============================================
	// CONVENIENCE METHOD: Simple streaming text
	// ============================================

	/**
	 * Stream odgovor kot čist tekst (enostavna uporaba)
	 */
	async *chatStreamText(request: ConsultationRequest): AsyncGenerator<string, void, unknown> {
		const stream = this.chatStream(request);

		for await (const event of stream) {
			if (event.type === 'token' && typeof event.data === 'string') {
				yield event.data;
			} else if (event.type === 'error') {
				throw new Error(String(event.data));
			}
		}
	}

	// ============================================
	// HELPERS
	// ============================================

	/**
	 * Pripravi sporočila za API klic
	 */
	private buildMessages(request: ConsultationRequest): Message[] {
		const country = request.country ?? 'SI';
		const language = request.language ?? 'sl';

		const systemPrompt = this.config.systemPrompt 
			?? buildSystemPrompt(country, language, request.context);

		const messages: Message[] = [
			{ role: 'system', content: systemPrompt },
			{ role: 'user', content: request.question }
		];

		return messages;
	}

	/**
	 * Vrne ustrezen model za aktivnega providerja
	 */
	private getModelForActiveProvider(defaults: Record<SupportedProvider, string>): string {
		const activeName = this.fallbackProvider.activeProvider.name;

		if (activeName.includes('Groq')) return defaults.groq;
		if (activeName.includes('OpenRouter')) return defaults.openrouter;
		if (activeName.includes('OpenAI')) return defaults.openai;
		if (activeName.includes('Ollama')) return defaults.ollama;

		// Fallback: uporabi prvega iz seznama
		return Object.values(defaults)[0] ?? 'llama-3.1-8b-instant';
	}

	// ============================================
	// GETTERS
	// ============================================

	/** Aktivni provider */
	get activeProvider(): AIProvider {
		return this.fallbackProvider.activeProvider;
	}

	/** Vsi providerji v verigi */
	get providers(): readonly AIProvider[] {
		return this.fallbackProvider.allProviders;
	}

	/** Ali je strežnik na voljo? */
	get isAvailable(): boolean {
		return this.fallbackProvider.available;
	}

	/** Koliko requestov lahko še pošljemo? */
	get remainingRequests(): number {
		return Math.max(0, (this.config.rateLimitPerMinute ?? 20) - this.rateLimiter.waitSeconds);
	}
}