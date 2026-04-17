/**
 * Consultation Store - AI-Pravnik
 *
 * Upravljanje aktivnega posvetovanja (chat zgodovina, sporočila).
 * Uporablja Svelte 5 runes ($state) za reaktivnost.
 */

import { browser } from "$app/environment";
import { getDB } from "../../backend/services/db";
import { nanoid } from "nanoid";
import type {
  Sporočilo,
  Posvetovanje,
  Referenca,
  TipSporocila,
  ProviderType,
} from "../../shared/types/database";

// ============================================
// TYPES
// ============================================

export interface ConsultationMessage {
  /** ID sporočila */
  id: string;

  /** Tip sporočila */
  role: "user" | "assistant" | "system";

  /** Vsebina sporočila */
  content: string;

  /** Timestamp */
  timestamp: Date;

  /** Ali se sporočilo trenutno strema (loading) */
  isStreaming?: boolean;

  /** Referenca na zakone (če je AI sporočilo) */
  references?: LawReference[];

  /** Metadata */
  model?: string;
  provider?: string;
  tokens?: number;
}

export interface LawReference {
  /** ID zakona */
  zakonId: string;

  /** Naslov zakona */
  title: string;

  /** Številka člena */
  clen?: string;

  /** Relevantnost (0-1) */
  relevance: number;

  /** Kontekst */
  context?: string;
}

export interface ConsultationState {
  /** ID aktivnega posvetovanja */
  activeId: string | null;

  /** Naslov posvetovanja */
  title: string | null;

  /** Sporočila v pogovoru */
  messages: ConsultationMessage[];

  /** Ali se trenutno pošilja sporočilo */
  isSending: boolean;

  /** Ali se response strema */
  isStreaming: boolean;

  /** Trenutno streaming besedilo */
  streamingContent: string;

  /** Error state */
  error: string | null;

  /** Država za to posvetovanje */
  country: string;

  /** Provider za to posvetovanje */
  provider: ProviderType | null;
}

// ============================================
// INITIAL STATE
// ============================================

const initialState: ConsultationState = {
  activeId: null,
  title: null,
  messages: [],
  isSending: false,
  isStreaming: false,
  streamingContent: "",
  error: null,
  country: "SI",
  provider: null,
};

// ============================================
// CONSULTATION STORE CLASS
// ============================================

class ConsultationStore {
  /** Notranje stanje */
  private state = $state<ConsultationState>({ ...initialState });

  /** Subscriberji */
  private listeners: Set<() => void> = new Set();

  /** UUID uporabnika (za povezovanje) */
  private userUuid: string | null = null;

  // ============================================
  // GETTERS
  // ============================================

  get activeId(): string | null {
    return this.state.activeId;
  }

  get title(): string | null {
    return this.state.title;
  }

  get messages(): ConsultationMessage[] {
    return this.state.messages;
  }

  get isSending(): boolean {
    return this.state.isSending;
  }

  get isStreaming(): boolean {
    return this.state.isStreaming;
  }

  get streamingContent(): string {
    return this.state.streamingContent;
  }

  get error(): string | null {
    return this.state.error;
  }

  get country(): string {
    return this.state.country;
  }

  get provider(): ProviderType | null {
    return this.state.provider;
  }

  /** Ali ima posvetovanje kakšno sporočilo */
  get hasMessages(): boolean {
    return this.state.messages.length > 0;
  }

  // ============================================
  // INITIALIZATION
  // ============================================

  /**
   * Nastavi UUID uporabnika
   */
  setUserUuid(uuid: string | null): void {
    this.userUuid = uuid;
  }

  /**
   * Nastavi državo za posvetovanje
   */
  setCountry(country: string): void {
    this.state.country = country;
    this.notifyListeners();
  }

  /**
   * Nastavi provider za posvetovanje
   */
  setProvider(provider: ProviderType): void {
    this.state.provider = provider;
    this.notifyListeners();
  }

  // ============================================
  // MESSAGE MANAGEMENT
  // ============================================

  /**
   * Začni novo posvetovanje
   */
  startNew(): void {
    this.state.activeId = null;
    this.state.title = null;
    this.state.messages = [];
    this.state.error = null;
    this.state.streamingContent = "";
    this.notifyListeners();
  }

  /**
   * Dodaj sporočilo uporabnika
   */
  addUserMessage(content: string): string {
    const id = nanoid();
    const message: ConsultationMessage = {
      id,
      role: "user",
      content,
      timestamp: new Date(),
    };

    this.state.messages = [...this.state.messages, message];
    this.notifyListeners();

    return id;
  }

  /**
   * Dodaj sporočilo AI (začetno - prazno)
   */
  addAssistantMessagePlaceholder(
    id: string,
    provider: string,
    model: string,
  ): void {
    const message: ConsultationMessage = {
      id,
      role: "assistant",
      content: "",
      timestamp: new Date(),
      isStreaming: true,
      provider,
      model,
    };

    this.state.messages = [...this.state.messages, message];
    this.state.isStreaming = true;
    this.notifyListeners();
  }

  /**
   * Posodobi AI sporočilo med streamingom
   */
  updateAssistantMessage(id: string, content: string): void {
    this.state.streamingContent = content;
    this.state.messages = this.state.messages.map((msg) =>
      msg.id === id ? { ...msg, content } : msg,
    );
    this.notifyListeners();
  }

  /**
   * Dokončaj AI sporočilo
   */
  finalizeAssistantMessage(
    id: string,
    content: string,
    references?: LawReference[],
    tokens?: number,
  ): void {
    this.state.messages = this.state.messages.map((msg) =>
      msg.id === id
        ? { ...msg, content, references, tokens, isStreaming: false }
        : msg,
    );
    this.state.isStreaming = false;
    this.state.streamingContent = "";
    this.notifyListeners();
  }

  /**
   * Nastavi error
   */
  setError(error: string | null): void {
    this.state.error = error;
    this.state.isSending = false;
    this.state.isStreaming = false;
    this.notifyListeners();
  }

  /**
   * Nastavi sending state
   */
  setSending(isSending: boolean): void {
    this.state.isSending = isSending;
    this.notifyListeners();
  }

  // ============================================
  // DATABASE OPERATIONS
  // ============================================

  /**
   * Shrani posvetovanje v bazo
   */
  async saveToDatabase(): Promise<string | null> {
    if (!browser || !this.userUuid || this.state.messages.length === 0) {
      return null;
    }

    const db = await getDB();
    const uuid = this.state.activeId ?? nanoid();

    // Poišči zadnje uporabnikovo in AI sporočilo
    const lastUserMsg = [...this.state.messages]
      .reverse()
      .find((m) => m.role === "user");
    const lastAiMsg = [...this.state.messages]
      .reverse()
      .find((m) => m.role === "assistant");

    if (!lastUserMsg || !lastAiMsg) {
      return null;
    }

    // Map messages to DB format
    const sporocila: Sporočilo[] = this.state.messages.map((msg) => ({
      id: msg.id,
      posvetovanje_id: uuid,
      tip: msg.role as TipSporocila,
      vsebina: msg.content,
      model: msg.model,
      cas: msg.timestamp,
      tokens: msg.tokens
        ? { prompt: 0, completion: msg.tokens, total: msg.tokens }
        : undefined,
    }));

    // Build references
    const reference: Referenca[] = [];
    if (lastAiMsg.references) {
      lastAiMsg.references.forEach((ref, idx) => {
        reference.push({
          id: nanoid(),
          posvetovanje_id: uuid,
          zakon_id: ref.zakonId,
          clen_stevilka: ref.clen,
          relevantnost: ref.relevance,
          kontekst: ref.context,
          dodan: new Date(),
        });
      });
    }

    const posvetovanje: Posvetovanje = {
      uuid,
      uporabnik_id: this.userUuid,
      naslov: this.state.title ?? this.generateTitle(lastUserMsg.content),
      vprasanje: lastUserMsg.content,
      odgovor: lastAiMsg.content,
      drzava: this.state.country,
      jezik: "sl", // TODO: detect from settings
      sporocila,
      reference,
      status: "active",
      model: lastAiMsg.model ?? "unknown",
      provider: this.state.provider ?? "groq",
      tokens_used: lastAiMsg.tokens ?? 0,
      ustvarjen: new Date(),
      posodobljen: new Date(),
      encrypted: false,
    };

    // Save to database
    if (this.state.activeId) {
      // Update existing
      await db.posvetovanja.where("uuid").equals(uuid).modify({
        naslov: posvetovanje.naslov,
        odgovor: posvetovanje.odgovor,
        sporocila: posvetovanje.sporocila,
        reference: posvetovanje.reference,
        tokens_used: posvetovanje.tokens_used,
        posodobljen: new Date(),
      });
    } else {
      // Create new
      await db.posvetovanja.add(posvetovanje);
      this.state.activeId = uuid;
      this.state.title = posvetovanje.naslov;
    }

    this.notifyListeners();
    return uuid;
  }

  /**
   * Naloži posvetovanje iz baze
   */
  async loadFromDatabase(uuid: string): Promise<boolean> {
    if (!browser) return false;

    const db = await getDB();

    const posvetovanje = await db.posvetovanja
      .where("uuid")
      .equals(uuid)
      .first();

    if (!posvetovanje) return false;

    this.state.activeId = posvetovanje.uuid;
    this.state.title = posvetovanje.naslov ?? null;
    this.state.country = posvetovanje.drzava;
    this.state.provider = posvetovanje.provider;

    // Convert DB messages to store format
    this.state.messages = posvetovanje.sporocila.map((msg) => ({
      id: msg.id,
      role: msg.tip as "user" | "assistant" | "system",
      content: msg.vsebina,
      timestamp: new Date(msg.cas),
      model: msg.model,
      tokens: msg.tokens?.total,
    }));

    this.notifyListeners();
    return true;
  }

  /**
   * Pridobi zadnje posvetovanje
   */
  async loadLastConsultation(): Promise<string | null> {
    if (!browser || !this.userUuid) return null;

    const db = await getDB();

    const last = await db.posvetovanja
      .where("uporabnik_id")
      .equals(this.userUuid)
      .reverse()
      .sortBy("posodobljen");

    if (last && last.length > 0) {
      await this.loadFromDatabase(last[0].uuid);
      return last[0].uuid;
    }

    return null;
  }

  // ============================================
  // HELPERS
  // ============================================

  /**
   * Generiraj naslov iz vprašanja
   */
  private generateTitle(question: string): string {
    // Vzemi prvih 5 besed
    const words = question.trim().split(/\s+/).slice(0, 5);
    let title = words.join(" ");
    if (question.length > title.length) {
      title += "...";
    }
    return title;
  }

  /**
   * Subscribiraj na spremembe
   */
  subscribe(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Obvesti subscriberje
   */
  private notifyListeners(): void {
    this.listeners.forEach((callback) => callback());
  }

  /**
   * Reset store
   */
  reset(): void {
    this.state = { ...initialState };
    this.notifyListeners();
  }
}

// ============================================
// SINGLETON EXPORT
// ============================================

export const consultationStore = new ConsultationStore();
