import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";
import type { AppState, BinaryFiles } from "@excalidraw/excalidraw/types";

export type StudySubject = "General" | "Math" | "Physics" | "Chemistry" | "Computer Science" | "Biology" | "Literature" | "History" | "Other";

export interface StudyDocument {
  id: string;
  title: string;
  subject: StudySubject;
  createdAt: number;
  updatedAt: number;
  elements: readonly any[];
  appState: Partial<AppState>;
  files: BinaryFiles;
  gdriveFileId?: string;
  gdriveLastSyncedAt?: number;
  gdriveWebViewLink?: string;
  syncStatus: "synced" | "syncing" | "pending" | "offline" | "error";
  syncError?: string;
}

export interface GoogleUserProfile {
  id: string;
  email: string;
  name: string;
  picture?: string;
  accessToken?: string;
  expiresAt?: number;
}

export interface CalendarOptions {
  year: number;
  month: number; // 0-11
  startOnMonday: boolean;
  includeTodoSection: boolean;
  includeNotesSection: boolean;
  accentColor: string;
  title?: string;
}
