import React, { useState, useEffect } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import {
  getStoredGoogleUser,
  signInWithGoogleDrive,
  signOutGoogle,
} from "../../auth/googleAuth";
import { studyDrawStore } from "../../data/studydrawStore";
import { listGoogleDriveStudyFiles } from "../../data/googleDriveSync";
import type { GoogleUserProfile, StudyDocument } from "../../types/studydraw";
import { CloudDriveIcon, CloudCheckIcon } from "../icons/studydrawIcons";

export const GoogleDriveModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
}> = ({ isOpen, onClose }) => {
  const [user, setUser] = useState<GoogleUserProfile | null>(getStoredGoogleUser());
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [driveFiles, setDriveFiles] = useState<Array<{ id: string; name: string; modifiedTime: string; webViewLink?: string }>>([]);
  const [documents, setDocuments] = useState<StudyDocument[]>(studyDrawStore.getDocuments());
  const [isSyncingAll, setIsSyncingAll] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setUser(getStoredGoogleUser());
      setDocuments(studyDrawStore.getDocuments());
      setError(null);
      if (getStoredGoogleUser()?.accessToken) {
        loadDriveFiles();
      }
    }
  }, [isOpen]);

  const loadDriveFiles = async () => {
    try {
      setIsLoading(true);
      const files = await listGoogleDriveStudyFiles();
      setDriveFiles(files);
      setIsLoading(false);
    } catch (e: any) {
      console.error(e);
      setIsLoading(false);
    }
  };

  const handleConnect = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const loggedUser = await signInWithGoogleDrive();
      setUser(loggedUser);
      setIsLoading(false);
      await studyDrawStore.syncAllPendingToDrive();
      await loadDriveFiles();
    } catch (err: any) {
      setIsLoading(false);
      setError(err.message || "Failed to connect Google Drive.");
    }
  };

  const handleDisconnect = () => {
    signOutGoogle();
    setUser(null);
    setDriveFiles([]);
  };

  const handleForceSyncAll = async () => {
    setIsSyncingAll(true);
    await studyDrawStore.syncAllPendingToDrive();
    setDocuments(studyDrawStore.getDocuments());
    await loadDriveFiles();
    setIsSyncingAll(false);
  };

  if (!isOpen) return null;

  return (
    <Dialog
      className="studydraw-gdrive-modal"
      title={
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <CloudDriveIcon size={20} color="#1971c2" />
          <span>Google Drive Auto-Sync</span>
        </div>
      }
      onCloseRequest={onClose}
      size="regular"
    >
      <div style={{ padding: "0.5rem 0", display: "flex", flexDirection: "column", gap: "1.25rem", fontFamily: "var(--ui-font)" }}>
        {error && (
          <div
            style={{
              padding: "0.65rem 0.85rem",
              borderRadius: "6px",
              backgroundColor: "rgba(224, 49, 49, 0.08)",
              border: "1px solid rgba(224, 49, 49, 0.25)",
              color: "#e03131",
              fontSize: "0.83rem",
            }}
          >
            {error}
          </div>
        )}

        {/* Account Status Card */}
        <div
          style={{
            padding: "0.85rem 1rem",
            borderRadius: "8px",
            border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.2)))",
            backgroundColor: "var(--input-bg-color, var(--island-bg-color, rgba(128, 128, 128, 0.05)))",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
              {user.picture ? (
                <img
                  src={user.picture}
                  alt={user.name}
                  style={{ width: "36px", height: "36px", borderRadius: "50%" }}
                />
              ) : (
                <div
                  style={{
                    width: "36px",
                    height: "36px",
                    borderRadius: "50%",
                    backgroundColor: "var(--color-primary, #1971c2)",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontWeight: 600,
                    fontSize: "0.85rem",
                  }}
                >
                  {user.name.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary-color, inherit)" }}>{user.name}</div>
                <div style={{ fontSize: "0.78rem", color: "var(--icon-fill-color, #868e96)" }}>{user.email}</div>
                <div style={{ fontSize: "0.75rem", color: "#2b8a3e", marginTop: "2px", display: "flex", alignItems: "center", gap: "4px" }}>
                  <CloudCheckIcon size={14} color="#2b8a3e" />
                  <span>Auto-saving to StudyDraw/ folder</span>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary-color, inherit)" }}>Google Drive Backup</div>
              <div style={{ fontSize: "0.78rem", color: "var(--icon-fill-color, #868e96)", marginTop: "2px" }}>
                Auto-syncs all whiteboards and study notes to prevent data loss.
              </div>
            </div>
          )}

          <div>
            {user ? (
              <button
                type="button"
                onClick={handleDisconnect}
                style={{
                  padding: "0.4rem 0.8rem",
                  borderRadius: "6px",
                  border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.25)))",
                  backgroundColor: "transparent",
                  color: "var(--color-danger, #e03131)",
                  cursor: "pointer",
                  fontSize: "0.8rem",
                  fontWeight: 500,
                }}
              >
                Disconnect
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                disabled={isLoading}
                style={{
                  padding: "0.45rem 0.95rem",
                  borderRadius: "6px",
                  border: "none",
                  backgroundColor: "var(--color-primary, #6965db)",
                  color: "#ffffff",
                  cursor: "pointer",
                  fontSize: "0.83rem",
                  fontWeight: 500,
                  display: "flex",
                  alignItems: "center",
                  gap: "0.4rem",
                }}
              >
                <CloudDriveIcon size={16} color="#fff" />
                <span>{isLoading ? "Connecting..." : "Connect Drive"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Local Documents & Sync State */}
        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.5rem" }}>
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--text-primary-color, inherit)" }}>Study Notebooks</span>
            {user && (
              <button
                type="button"
                onClick={handleForceSyncAll}
                disabled={isSyncingAll}
                style={{
                  background: "none",
                  border: "none",
                  color: "var(--color-primary, #6965db)",
                  cursor: "pointer",
                  fontSize: "0.78rem",
                  fontWeight: 500,
                  padding: 0,
                }}
              >
                {isSyncingAll ? "Syncing now..." : "Force Sync All"}
              </button>
            )}
          </div>

          <div
            style={{
              maxHeight: "170px",
              overflowY: "auto",
              border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.2)))",
              borderRadius: "6px",
            }}
          >
            {documents.map((doc) => (
              <div
                key={doc.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0.5rem 0.75rem",
                  borderBottom: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.15)))",
                  fontSize: "0.82rem",
                }}
              >
                <div>
                  <span style={{ fontWeight: 500, color: "var(--text-primary-color, inherit)" }}>{doc.title}</span>
                  <span
                    style={{
                      marginLeft: "0.5rem",
                      fontSize: "0.72rem",
                      padding: "1px 5px",
                      borderRadius: "4px",
                      backgroundColor: "var(--button-hover-bg, rgba(128, 128, 128, 0.12))",
                      color: "var(--color-primary, inherit)",
                    }}
                  >
                    {doc.subject}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span
                    style={{
                      fontSize: "0.75rem",
                      color:
                        doc.syncStatus === "synced"
                          ? "#2b8a3e"
                          : doc.syncStatus === "syncing"
                          ? "#1971c2"
                          : doc.syncStatus === "error"
                          ? "#c92a2a"
                          : "var(--icon-fill-color, #868e96)",
                    }}
                  >
                    {doc.syncStatus === "synced"
                      ? "✓ Synced"
                      : doc.syncStatus === "syncing"
                      ? "Syncing..."
                      : doc.syncStatus === "error"
                      ? "Error"
                      : "Local"}
                  </span>
                  {doc.gdriveWebViewLink && (
                    <a
                      href={doc.gdriveWebViewLink}
                      target="_blank"
                      rel="noreferrer"
                      style={{ color: "var(--color-primary, #1971c2)", fontSize: "0.75rem", textDecoration: "none" }}
                    >
                      Open ↗
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "0.45rem 1.1rem",
              borderRadius: "6px",
              border: "1px solid var(--default-border-color, #ced4da)",
              background: "transparent",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "inherit",
            }}
          >
            Done
          </button>
        </div>
      </div>
    </Dialog>
  );
};
