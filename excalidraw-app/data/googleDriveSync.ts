import type { StudyDocument } from "../types/studydraw";
import { getStoredGoogleUser } from "../auth/googleAuth";

const DRIVE_API_ROOT = "https://www.googleapis.com/drive/v3";
const UPLOAD_API_ROOT = "https://www.googleapis.com/upload/drive/v3";
const FOLDER_NAME = "StudyDraw";

let cachedFolderId: string | null = null;

const getValidHeaders = (token?: string) => {
  const user = getStoredGoogleUser();
  const accessToken = token || user?.accessToken;
  if (!accessToken) {
    throw new Error("No Google Drive access token found. Please connect your Google Account.");
  }
  return {
    Authorization: `Bearer ${accessToken}`,
  };
};

export const getOrCreateStudyDrawFolder = async (): Promise<string> => {
  if (cachedFolderId) return cachedFolderId;

  const headers = getValidHeaders();
  
  // Search for existing StudyDraw folder
  const query = encodeURIComponent(
    `mimeType = 'application/vnd.google-apps.folder' and name = '${FOLDER_NAME}' and trashed = false`
  );
  const searchRes = await fetch(
    `${DRIVE_API_ROOT}/files?q=${query}&fields=files(id,name)`,
    { headers }
  );

  if (!searchRes.ok) {
    const errorData = await searchRes.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `Failed to search Google Drive folders (${searchRes.status})`
    );
  }

  const searchData = await searchRes.json();
  if (searchData.files && searchData.files.length > 0) {
    cachedFolderId = searchData.files[0].id;
    return cachedFolderId!;
  }

  // Create folder if not found
  const createRes = await fetch(`${DRIVE_API_ROOT}/files`, {
    method: "POST",
    headers: {
      ...headers,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      name: FOLDER_NAME,
      mimeType: "application/vnd.google-apps.folder",
      description: "Auto-saved whiteboards and study notes from StudyDraw",
    }),
  });

  if (!createRes.ok) {
    const errorData = await createRes.json().catch(() => ({}));
    throw new Error(
      errorData.error?.message || `Failed to create '${FOLDER_NAME}' folder in Google Drive`
    );
  }

  const newFolder = await createRes.json();
  cachedFolderId = newFolder.id;
  return cachedFolderId!;
};

export const saveDocumentToGoogleDrive = async (
  doc: StudyDocument
): Promise<{ fileId: string; webViewLink?: string; syncedAt: number }> => {
  const headers = getValidHeaders();
  const folderId = await getOrCreateStudyDrawFolder();

  const fileName = `${doc.title.replace(/[/\\?%*:|"<>]/g, "_")}.excalidraw`;
  const fileContent = JSON.stringify(
    {
      type: "excalidraw",
      version: 2,
      source: "https://studydraw.app",
      elements: doc.elements,
      appState: {
        viewBackgroundColor: doc.appState?.viewBackgroundColor,
        gridSize: doc.appState?.gridSize,
      },
      files: doc.files || {},
      metadata: {
        studydrawId: doc.id,
        subject: doc.subject,
        updatedAt: doc.updatedAt,
      },
    },
    null,
    2
  );

  if (doc.gdriveFileId) {
    // Update existing file content & metadata
    const updateMetadataRes = await fetch(
      `${DRIVE_API_ROOT}/files/${doc.gdriveFileId}?fields=id,name,webViewLink`,
      {
        method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: fileName,
        }),
      }
    );

    // Upload new content
    const updateContentRes = await fetch(
      `${UPLOAD_API_ROOT}/files/${doc.gdriveFileId}?uploadType=media`,
      {
        method: "PATCH",
        headers: {
          ...headers,
          "Content-Type": "application/json",
        },
        body: fileContent,
      }
    );

    if (!updateContentRes.ok) {
      const err = await updateContentRes.json().catch(() => ({}));
      throw new Error(err.error?.message || "Failed to update file in Google Drive");
    }

    const metadata = updateMetadataRes.ok ? await updateMetadataRes.json() : {};
    return {
      fileId: doc.gdriveFileId,
      webViewLink: metadata.webViewLink || doc.gdriveWebViewLink,
      syncedAt: Date.now(),
    };
  }

  // Create new file inside the StudyDraw folder with multipart upload
  const boundary = "-------314159265358979323846";
  const delimiter = `\r\n--${boundary}\r\n`;
  const closeDelimiter = `\r\n--${boundary}--`;

  const metadata = {
    name: fileName,
    mimeType: "application/json",
    parents: [folderId],
    description: `StudyDraw Document [Subject: ${doc.subject}]`,
  };

  const multipartRequestBody =
    delimiter +
    "Content-Type: application/json; charset=UTF-8\r\n\r\n" +
    JSON.stringify(metadata) +
    delimiter +
    "Content-Type: application/json\r\n\r\n" +
    fileContent +
    closeDelimiter;

  const uploadRes = await fetch(
    `${UPLOAD_API_ROOT}/files?uploadType=multipart&fields=id,name,webViewLink`,
    {
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": `multipart/related; boundary=${boundary}`,
      },
      body: multipartRequestBody,
    }
  );

  if (!uploadRes.ok) {
    const err = await uploadRes.json().catch(() => ({}));
    throw new Error(err.error?.message || "Failed to create new file in Google Drive");
  }

  const result = await uploadRes.json();
  return {
    fileId: result.id,
    webViewLink: result.webViewLink,
    syncedAt: Date.now(),
  };
};

export const listGoogleDriveStudyFiles = async (): Promise<
  Array<{ id: string; name: string; modifiedTime: string; webViewLink?: string }>
> => {
  const headers = getValidHeaders();
  const folderId = await getOrCreateStudyDrawFolder();

  const query = encodeURIComponent(
    `'${folderId}' in parents and trashed = false and mimeType != 'application/vnd.google-apps.folder'`
  );

  const res = await fetch(
    `${DRIVE_API_ROOT}/files?q=${query}&fields=files(id,name,modifiedTime,webViewLink)&orderBy=modifiedTime desc`,
    { headers }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || "Failed to list Google Drive files");
  }

  const data = await res.json();
  return data.files || [];
};
