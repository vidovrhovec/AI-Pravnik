/**
 * Queries Index - AI-Pravnik
 *
 * Centrizirani izvoz vseh query modulov.
 *
 * @version 1.0.0
 */

// Zakoni queries
export {
  getLawsByCountry,
  getLawByUuid,
  getLawByKratica,
  getZakonWithCleni,
  getClen,
  loadMoreLaws,
  getLawsByCategory,
  searchLaws,
  saveLaw,
  bulkSaveLaws,
  deleteLaw,
  getLawCountByCountry,
} from "./zakoni";

// Posvetovanja queries
export {
  getConsultationById,
  getConsultationByUuid,
  getConsultationHistory,
  getConsultationWithDetails,
  saveConsultation,
  addMessage,
  archiveConsultation,
  deleteConsultation,
  permanentlyDeleteConsultation,
  getConsultationStats,
} from "./posvetovanja";

export type { NewConsultationData, ConsultationStats } from "./posvetovanja";

// Cache queries
export {
  getCachedResponse,
  getCachedApiResponse,
  getCacheByType,
  setCachedResponse,
  setCachedApiResponse,
  setCachedEmbedding,
  getCachedEmbedding,
  evictOldCache,
  clearCache,
  getCacheStats,
  invalidateCacheByPrefix,
  invalidateCountryCache,
} from "./cache";

export type { CacheStats } from "./cache";
