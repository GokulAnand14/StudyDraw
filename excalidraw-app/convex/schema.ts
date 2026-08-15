export interface ConvexDocumentSchema {
  id: string;
  userId?: string;
  title: string;
  subject: string;
  elements: string; // JSON stringified elements
  appState: string; // JSON stringified appState
  files: string; // JSON stringified files
  gdriveFileId?: string;
  gdriveWebViewLink?: string;
  createdAt: number;
  updatedAt: number;
}

export interface ConvexSyncLog {
  id: string;
  documentId: string;
  userId?: string;
  syncedAt: number;
  status: "success" | "failure";
  error?: string;
}
