/**
 * Documents Service Tests - AI-Pravnik
 */

import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { fakeIndexedDB, IDBKeyRange } from "fake-indexeddb";
import Dexie from "dexie";

// Mock IndexedDB
Dexie.dependencies.indexedDB = fakeIndexedDB;
Dexie.dependencies.IDBKeyRange = IDBKeyRange;

// Import after mocking
import {
  uploadDocument,
  addTextDocument,
  getDocuments,
  deleteDocument,
  searchDocuments,
  getActiveDocuments,
  setDocumentActiveStatus,
  getDocumentsContext,
} from "./documents";
import { getDB } from "./db";

// Mock File
class MockFile {
  name: string;
  size: number;
  type: string;
  private content: string;

  constructor(name: string, content: string, type: string = "text/plain") {
    this.name = name;
    this.content = content;
    this.size = new Blob([content]).size;
    this.type = type;
  }

  async text(): Promise<string> {
    return this.content;
  }
}

describe("Documents Service", () => {
  beforeEach(async () => {
    // Reset database
    const db = await getDB();
    await db.dokumenti.clear();
  });

  afterEach(async () => {
    const db = await getDB();
    await db.dokumenti.clear();
  });

  describe("addTextDocument", () => {
    it("should add a text document", async () => {
      const doc = await addTextDocument(
        "Test Document",
        "This is test content for the document.",
        "user-123",
      );

      expect(doc.name).toBe("Test Document");
      expect(doc.type).toBe("txt");
      expect(doc.source).toBe("text");
      expect(doc.content).toBe("This is test content for the document.");
      expect(doc.uporabnik_id).toBe("user-123");
      expect(doc.isActive).toBe(true);
    });

    it("should persist document to database", async () => {
      await addTextDocument("Persisted Doc", "Content here", "user-456");

      const docs = await getDocuments("user-456");
      expect(docs.length).toBe(1);
      expect(docs[0].name).toBe("Persisted Doc");
    });
  });

  describe("getDocuments", () => {
    it("should return empty array when no documents", async () => {
      const docs = await getDocuments();
      expect(docs).toEqual([]);
    });

    it("should return all documents", async () => {
      await addTextDocument("Doc 1", "Content 1");
      await addTextDocument("Doc 2", "Content 2");
      await addTextDocument("Doc 3", "Content 3");

      const docs = await getDocuments();
      expect(docs.length).toBe(3);
    });

    it("should filter by user", async () => {
      await addTextDocument("User A Doc", "Content", "user-a");
      await addTextDocument("User B Doc", "Content", "user-b");

      const userADocs = await getDocuments("user-a");
      expect(userADocs.length).toBe(1);
      expect(userADocs[0].name).toBe("User A Doc");
    });
  });

  describe("deleteDocument", () => {
    it("should delete document by uuid", async () => {
      const doc = await addTextDocument("To Delete", "Content");

      await deleteDocument(doc.uuid);

      const docs = await getDocuments();
      expect(docs.length).toBe(0);
    });

    it("should handle non-existent document", async () => {
      // Should not throw
      await deleteDocument("non-existent-uuid");

      const docs = await getDocuments();
      expect(docs).toEqual([]);
    });
  });

  describe("setDocumentActiveStatus", () => {
    it("should update active status", async () => {
      const doc = await addTextDocument("Status Test", "Content");
      expect(doc.isActive).toBe(true);

      await setDocumentActiveStatus(doc.uuid, false);

      const docs = await getDocuments();
      expect(docs[0].isActive).toBe(false);

      await setDocumentActiveStatus(doc.uuid, true);

      const updatedDocs = await getDocuments();
      expect(updatedDocs[0].isActive).toBe(true);
    });
  });

  describe("searchDocuments", () => {
    beforeEach(async () => {
      await addTextDocument(
        "Legal Contract",
        "This is a legal contract for employment.",
      );
      await addTextDocument(
        "Invoice",
        "Invoice number 12345 for services rendered.",
      );
      await addTextDocument("Manual", "User manual for the software product.");
    });

    it("should find documents by name", async () => {
      const results = await searchDocuments("Legal");
      expect(results.length).toBe(1);
      expect(results[0].name).toBe("Legal Contract");
    });

    it("should find documents by content", async () => {
      const results = await searchDocuments("invoice");
      expect(results.length).toBe(1);
      expect(results[0].name).toBe("Invoice");
    });

    it("should return empty when no match", async () => {
      const results = await searchDocuments("nonexistent");
      expect(results).toEqual([]);
    });

    it("should return all when empty query", async () => {
      const results = await searchDocuments("");
      expect(results.length).toBe(3);
    });
  });

  describe("getActiveDocuments", () => {
    it("should return only active documents", async () => {
      const doc1 = await addTextDocument("Active", "Content");
      const doc2 = await addTextDocument("Inactive", "Content");

      await setDocumentActiveStatus(doc2.uuid, false);

      const active = await getActiveDocuments();
      expect(active.length).toBe(1);
      expect(active[0].uuid).toBe(doc1.uuid);
    });
  });

  describe("getDocumentsContext", () => {
    it("should return empty string when no documents", async () => {
      const context = await getDocumentsContext();
      expect(context).toBe("");
    });

    it("should format active documents as context", async () => {
      await addTextDocument("Doc 1", "First document content");
      await addTextDocument("Doc 2", "Second document content");

      const context = await getDocumentsContext();

      expect(context).toContain("Doc 1");
      expect(context).toContain("First document content");
      expect(context).toContain("Doc 2");
      expect(context).toContain("Second document content");
    });

    it("should not include inactive documents", async () => {
      const doc1 = await addTextDocument("Include", "Include content");
      const doc2 = await addTextDocument("Exclude", "Exclude content");

      await setDocumentActiveStatus(doc2.uuid, false);

      const context = await getDocumentsContext();

      expect(context).toContain("Include");
      expect(context).toContain("Include content");
      expect(context).not.toContain("Exclude");
    });
  });
});
