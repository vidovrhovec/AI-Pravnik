/**
 * Encryption Service - AI-Pravnik
 *
 * Enkripcija API ključev z uporabo Web Crypto API.
 * Implementira PBKDF2 za derivacijo ključa + AES-GCM za enkripcijo.
 *
 * @version 1.0.0
 */

// ============================================
// KONSTANTE
// ============================================

/** Algoritem za enkripcijo */
const ENCRYPTION_ALGORITHM = "AES-GCM" as const;

/** Algoritem za derivacijo ključa */
const KEY_DERIVATION_ALGORITHM = "PBKDF2" as const;

/** Število iteracij za PBKDF2 (100k je OWASP priporočilo) */
const PBKDF2_ITERATIONS = 100_000;

/** Dolžina soli v bajtih */
const SALT_LENGTH = 16;

/** Dolžina inicializacijskega vektorja v bajtih */
const IV_LENGTH = 12;

/** Dolžina izpeljanega ključa v bitih */
const KEY_LENGTH = 256;

// ============================================
// TIPI
// ============================================

/**
 * Rezultat enkripcije
 */
export interface EncryptedData {
  /** Enkriptirani podatki (Base64) */
  encrypted: string;

  /** Sol (Base64) */
  salt: string;

  /** Inicializacijski vektor (Base64) */
  iv: string;
}

/**
 * Napaka pri enkripciji
 */
export class EncryptionError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(`Napaka pri enkripciji: ${message}`);
    this.name = "EncryptionError";
  }
}

// ============================================
// HELPER FUNKCIJE
// ============================================

/**
 * Pretvori Uint8Array v Base64 string.
 * Varna implementacija, ki deluje z večjimi polji.
 *
 * @param buffer - Uint8Array za pretvorbo
 * @returns Base64 string
 */
function bufferToBase64(buffer: Uint8Array): string {
  const chunks: string[] = [];
  const chunkSize = 8192;

  for (let i = 0; i < buffer.length; i += chunkSize) {
    const chunk = buffer.subarray(i, i + chunkSize);
    chunks.push(String.fromCharCode(...chunk));
  }

  return btoa(chunks.join(""));
}

/**
 * Pretvori Base64 string v Uint8Array.
 *
 * @param base64 - Base64 string
 * @returns Uint8Array
 */
function base64ToBuffer(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);

  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }

  return bytes;
}

/**
 * Preveri, ali Web Crypto API je na voljo.
 *
 * @returns true, če je Web Crypto API na voljo
 */
export function isWebCryptoAvailable(): boolean {
  return typeof crypto !== "undefined" && typeof crypto.subtle !== "undefined";
}

// ============================================
// GLAVNE FUNKCIJE
// ============================================

/**
 * Enkriptiraj API ključ z geslom.
 *
 * Uporabi PBKDF2 za derivacijo ključa iz gesla
 * in AES-GCM za enkripcijo podatkov.
 *
 * @param apiKey - API ključ za enkripcijo
 * @param password - Geslo za derivacijo ključa
 * @returns Enkriptirani podatki (encrypted, salt, iv)
 * @throws EncryptionError če Web Crypto API ni na voljo ali enkripcija odpove
 */
export async function encryptApiKey(
  apiKey: string,
  password: string,
): Promise<EncryptedData> {
  // Preveri Web Crypto API
  if (!isWebCryptoAvailable()) {
    throw new EncryptionError("Web Crypto API ni na voljo v tem okolju");
  }

  try {
    // 1. Generiraj naključno sol
    const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));

    // 2. Uvoz surovega gesla
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      KEY_DERIVATION_ALGORITHM,
      false,
      ["deriveBits", "deriveKey"],
    );

    // 3. Izpeljaj enkripcijski ključ z PBKDF2
    const key = await crypto.subtle.deriveKey(
      {
        name: KEY_DERIVATION_ALGORITHM,
        salt,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: ENCRYPTION_ALGORITHM, length: KEY_LENGTH },
      false,
      ["encrypt"],
    );

    // 4. Generiraj naključni IV (Initialization Vector)
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

    // 5. Enkriptiraj podatke z AES-GCM
    const encrypted = await crypto.subtle.encrypt(
      { name: ENCRYPTION_ALGORITHM, iv },
      key,
      encoder.encode(apiKey),
    );

    return {
      encrypted: bufferToBase64(new Uint8Array(encrypted)),
      salt: bufferToBase64(salt),
      iv: bufferToBase64(iv),
    };
  } catch (error) {
    throw new EncryptionError("Enkripcija ni uspela", error);
  }
}

/**
 * Dekriptiraj API ključ z geslom.
 *
 * @param encryptedData - Enkriptirani podatki (iz encryptApiKey)
 * @param password - Geslo za derivacijo ključa
 * @returns Dekriptiran API ključ
 * @throws EncryptionError če dekripcija odpove (napačno geslo, okvarjeni podatki)
 */
export async function decryptApiKey(
  encryptedData: EncryptedData,
  password: string,
): Promise<string> {
  // Preveri Web Crypto API
  if (!isWebCryptoAvailable()) {
    throw new EncryptionError("Web Crypto API ni na voljo v tem okolju");
  }

  try {
    const { encrypted, salt, iv } = encryptedData;

    // 1. Pretvori Base64 v Uint8Array
    const saltBuffer = base64ToBuffer(salt);
    const ivBuffer = base64ToBuffer(iv);
    const encryptedBuffer = base64ToBuffer(encrypted);

    // 2. Uvoz surovega gesla
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      encoder.encode(password),
      KEY_DERIVATION_ALGORITHM,
      false,
      ["deriveBits", "deriveKey"],
    );

    // 3. Izpeljaj dekripcijski ključ z PBKDF2
    const key = await crypto.subtle.deriveKey(
      {
        name: KEY_DERIVATION_ALGORITHM,
        salt: saltBuffer,
        iterations: PBKDF2_ITERATIONS,
        hash: "SHA-256",
      },
      keyMaterial,
      { name: ENCRYPTION_ALGORITHM, length: KEY_LENGTH },
      false,
      ["decrypt"],
    );

    // 4. Dekriptiraj podatke z AES-GCM
    const decrypted = await crypto.subtle.decrypt(
      { name: ENCRYPTION_ALGORITHM, iv: ivBuffer },
      key,
      encryptedBuffer,
    );

    return new TextDecoder().decode(decrypted);
  } catch (error) {
    // AES-GCM vrne OperationError, če je geslo napačno
    throw new EncryptionError(
      "Dekripcija ni uspela (verjetno napačno geslo ali okvarjeni podatki)",
      error,
    );
  }
}

// ============================================
// POMOŽNE FUNKCIJE ZA API KLJUČE
// ============================================

/**
 * Shrani enkriptiran API ključ v bazo.
 *
 * @param provider - Ime ponudnika
 * @param apiKey - Navaden API ključ
 * @param password - Geslo za enkripcijo
 * @returns Enkriptirani podatki za shranjevanje
 */
export async function encryptAndStoreApiKey(
  provider: string,
  apiKey: string,
  password: string,
): Promise<string> {
  const encrypted = await encryptApiKey(apiKey, password);

  // Vrne JSON string, primeren za shranjevanje v nastavitve
  return JSON.stringify({
    provider,
    ...encrypted,
    algorithm: ENCRYPTION_ALGORITHM,
    iterations: PBKDF2_ITERATIONS,
    timestamp: new Date().toISOString(),
  });
}

/**
 * Preberi in dekriptiraj API ključ iz shranjenih nastavitev.
 *
 * @param storedValue - JSON string iz nastavitev
 * @param password - Geslo za dekripcijo
 * @returns Dekriptiran API ključ
 */
export async function retrieveAndDecryptApiKey(
  storedValue: string,
  password: string,
): Promise<string> {
  try {
    const data = JSON.parse(storedValue) as EncryptedData & {
      provider: string;
    };

    return await decryptApiKey(
      {
        encrypted: data.encrypted,
        salt: data.salt,
        iv: data.iv,
      },
      password,
    );
  } catch (error) {
    if (error instanceof EncryptionError) {
      throw error;
    }
    throw new EncryptionError("Napaka pri branju shranjenega ključa", error);
  }
}

// ============================================
// HASH FUNKCIJA (za cache ključe)
// ============================================

/**
 * Zračunaj SHA-256 hash besedila.
 * Uporabno za generiranje cache ključev.
 *
 * @param text - Besedilo za hashiranje
 * @returns Hex string hasha
 */
export async function computeHash(text: string): Promise<string> {
  if (!isWebCryptoAvailable()) {
    // Fallback za okolja brez Web Crypto
    let hash = 0;
    for (let i = 0; i < text.length; i++) {
      const char = text.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(16).padStart(8, "0");
  }

  const encoder = new TextEncoder();
  const data = encoder.encode(text);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);

  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}
