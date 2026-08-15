import { get, set } from "idb-keyval";
import { randomId, debounce } from "@excalidraw/common";
import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";
import type { StudyDocument, StudySubject } from "../types/studydraw";
import { getStoredGoogleUser } from "../auth/googleAuth";
import { saveDocumentToGoogleDrive } from "./googleDriveSync";

const STORAGE_KEY_DOCS = "studydraw_documents_index";
const STORAGE_KEY_ACTIVE_DOC = "studydraw_active_doc_id";
const STORAGE_KEY_TAGS = "studydraw_custom_tags";

export const DEFAULT_STUDY_TAGS: string[] = [
  "General",
  "Math",
  "Physics",
  "Chemistry",
  "Computer Science",
  "Biology",
  "Literature",
  "History",
];

type StoreListener = (docs: StudyDocument[], activeDoc: StudyDocument | null) => void;

class StudyDrawStore {
  private documents: StudyDocument[] = [];
  private tags: string[] = [...DEFAULT_STUDY_TAGS];
  private activeDocId: string | null = null;
  private listeners: Set<StoreListener> = new Set();
  private isInitialized = false;
  private autoSyncDebounced: (doc: StudyDocument) => void;

  constructor() {
    this.autoSyncDebounced = debounce((doc: StudyDocument) => {
      this.syncDocumentToDrive(doc.id);
    }, 2000);
  }

  public subscribe(listener: StoreListener): () => void {
    this.listeners.add(listener);
    if (this.isInitialized) {
      listener(this.documents, this.getActiveDocument());
    }
    return () => this.listeners.delete(listener);
  }

  private notify() {
    const active = this.getActiveDocument();
    this.listeners.forEach((l) => l(this.documents, active));
  }

  public async init(): Promise<StudyDocument> {
    if (this.isInitialized && this.documents.length > 0) {
      return this.getActiveDocument()!;
    }

    try {
      const savedDocs = await get<StudyDocument[]>(STORAGE_KEY_DOCS);
      const savedActiveId = localStorage.getItem(STORAGE_KEY_ACTIVE_DOC);
      const savedTags = await get<string[]>(STORAGE_KEY_TAGS);

      if (savedTags && Array.isArray(savedTags) && savedTags.length > 0) {
        this.tags = Array.from(new Set([...DEFAULT_STUDY_TAGS, ...savedTags]));
      }

      if (savedDocs && savedDocs.length > 0) {
        this.documents = savedDocs;
        this.activeDocId =
          savedActiveId && this.documents.some((d) => d.id === savedActiveId)
            ? savedActiveId
            : this.documents[0].id;
      } else {
        // Create initial default study document
        const initialDoc: StudyDocument = {
          id: randomId(),
          title: "My First Study Notebook",
          subject: "General",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          elements: [],
          appState: {},
          files: {},
          syncStatus: "pending",
        };
        this.documents = [initialDoc];
        this.activeDocId = initialDoc.id;
        await this.persist();
      }
    } catch (err) {
      console.error("Failed to initialize StudyDraw store from IndexedDB:", err);
      if (this.documents.length === 0) {
        const fallback: StudyDocument = {
          id: randomId(),
          title: "Quick Notes",
          subject: "General",
          createdAt: Date.now(),
          updatedAt: Date.now(),
          elements: [],
          appState: {},
          files: {},
          syncStatus: "offline",
        };
        this.documents = [fallback];
        this.activeDocId = fallback.id;
      }
    }

    this.isInitialized = true;
    this.notify();
    return this.getActiveDocument()!;
  }

  private async persist() {
    try {
      await set(STORAGE_KEY_DOCS, this.documents);
      await set(STORAGE_KEY_TAGS, this.tags);
      if (this.activeDocId) {
        localStorage.setItem(STORAGE_KEY_ACTIVE_DOC, this.activeDocId);
      }
    } catch (e) {
      console.error("Failed to persist StudyDraw documents to storage:", e);
    }
  }

  public getTags(): string[] {
    return [...this.tags];
  }

  public async addCustomTag(newTag: string): Promise<string[]> {
    const trimmed = newTag.trim();
    if (trimmed && !this.tags.includes(trimmed)) {
      this.tags.push(trimmed);
      await this.persist();
      this.notify();
    }
    return [...this.tags];
  }

  public async removeCustomTag(tagToRemove: string): Promise<string[]> {
    if (DEFAULT_STUDY_TAGS.includes(tagToRemove)) return [...this.tags];
    this.tags = this.tags.filter((t) => t !== tagToRemove);
    await this.persist();
    this.notify();
    return [...this.tags];
  }

  public getDocuments(): StudyDocument[] {
    return [...this.documents];
  }

  public getActiveDocument(): StudyDocument | null {
    return this.documents.find((d) => d.id === this.activeDocId) || this.documents[0] || null;
  }

  public async setActiveDocument(id: string): Promise<StudyDocument | null> {
    const target = this.documents.find((d) => d.id === id);
    if (!target) return null;

    this.activeDocId = id;
    localStorage.setItem(STORAGE_KEY_ACTIVE_DOC, id);
    this.notify();
    return target;
  }

  public async createDocument(
    title: string = "Untitled Study Note",
    subject: StudySubject = "General"
  ): Promise<StudyDocument> {
    const newDoc: StudyDocument = {
      id: randomId(),
      title,
      subject,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      elements: [],
      appState: {},
      files: {},
      syncStatus: "pending",
    };

    this.documents.unshift(newDoc);
    this.activeDocId = newDoc.id;
    await this.persist();
    this.notify();

    // Trigger auto-sync if connected
    this.autoSyncDebounced(newDoc);
    return newDoc;
  }

  public async duplicateDocument(id: string): Promise<StudyDocument | null> {
    const original = this.documents.find((d) => d.id === id);
    if (!original) return null;

    const duplicated: StudyDocument = {
      ...original,
      id: randomId(),
      title: `${original.title} (Copy)`,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      gdriveFileId: undefined,
      gdriveWebViewLink: undefined,
      gdriveLastSyncedAt: undefined,
      syncStatus: "pending",
    };

    const index = this.documents.findIndex((d) => d.id === id);
    this.documents.splice(index + 1, 0, duplicated);
    this.activeDocId = duplicated.id;
    await this.persist();
    this.notify();

    this.autoSyncDebounced(duplicated);
    return duplicated;
  }

  public async updateCurrentDocument(
    elements: readonly any[],
    appState: Partial<AppState>,
    files: BinaryFiles
  ) {
    const doc = this.getActiveDocument();
    if (!doc) return;

    doc.elements = elements;
    doc.appState = {
      viewBackgroundColor: appState.viewBackgroundColor,
      gridSize: appState.gridSize,
    };
    doc.files = files;
    doc.updatedAt = Date.now();
    doc.syncStatus = "pending";

    await this.persist();
    this.notify();

    // Auto-save debounced to Google Drive
    this.autoSyncDebounced(doc);
  }

  public async renameDocument(id: string, newTitle: string) {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc || !newTitle.trim()) return;

    doc.title = newTitle.trim();
    doc.updatedAt = Date.now();
    doc.syncStatus = "pending";
    await this.persist();
    this.notify();

    this.autoSyncDebounced(doc);
  }

  public async updateSubject(id: string, subject: StudySubject) {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return;

    doc.subject = subject;
    doc.updatedAt = Date.now();
    doc.syncStatus = "pending";
    await this.persist();
    this.notify();

    this.autoSyncDebounced(doc);
  }

  public async removeSyncFromDocument(id: string) {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return;

    doc.gdriveFileId = undefined;
    doc.gdriveWebViewLink = undefined;
    doc.gdriveLastSyncedAt = undefined;
    doc.syncStatus = "offline";
    doc.syncError = undefined;
    doc.updatedAt = Date.now();

    await this.persist();
    this.notify();
  }

  public async clearDocumentElements(id: string) {
    const doc = this.documents.find((d) => d.id === id);
    if (!doc) return;

    doc.elements = [];
    doc.files = {};
    doc.updatedAt = Date.now();
    doc.syncStatus = "pending";

    await this.persist();
    this.notify();
    this.autoSyncDebounced(doc);
  }

  public async deleteDocument(id: string) {
    if (this.documents.length <= 1) {
      // Don't delete the last document, reset it instead
      const onlyDoc = this.documents[0];
      onlyDoc.title = "Untitled Study Note";
      onlyDoc.elements = [];
      onlyDoc.files = {};
      onlyDoc.gdriveFileId = undefined;
      onlyDoc.gdriveWebViewLink = undefined;
      onlyDoc.syncStatus = "offline";
      onlyDoc.updatedAt = Date.now();
      await this.persist();
      this.notify();
      return;
    }

    this.documents = this.documents.filter((d) => d.id !== id);
    if (this.activeDocId === id) {
      this.activeDocId = this.documents[0]?.id || null;
    }
    await this.persist();
    this.notify();
  }

  public async syncDocumentToDrive(docId: string): Promise<boolean> {
    const user = getStoredGoogleUser();
    const doc = this.documents.find((d) => d.id === docId);
    if (!doc) return false;

    if (!user || !user.accessToken) {
      doc.syncStatus = "offline";
      this.notify();
      return false;
    }

    try {
      doc.syncStatus = "syncing";
      this.notify();

      const result = await saveDocumentToGoogleDrive(doc);
      doc.gdriveFileId = result.fileId;
      doc.gdriveWebViewLink = result.webViewLink;
      doc.gdriveLastSyncedAt = result.syncedAt;
      doc.syncStatus = "synced";
      doc.syncError = undefined;

      await this.persist();
      this.notify();
      return true;
    } catch (err: any) {
      console.warn("Google Drive sync failed:", err);
      doc.syncStatus = "error";
      doc.syncError = err.message || "Failed to sync to Google Drive";
      await this.persist();
      this.notify();
      return false;
    }
  }

  public async syncAllPendingToDrive() {
    const user = getStoredGoogleUser();
    if (!user?.accessToken) return;

    for (const doc of this.documents) {
      await this.syncDocumentToDrive(doc.id);
    }
  }
}

export const studyDrawStore = new StudyDrawStore();
