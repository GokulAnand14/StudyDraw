import { Footer } from "@excalidraw/excalidraw/index";
import React, { useState, useEffect } from "react";
import { studyDrawStore } from "../data/studydrawStore";
import { getStoredGoogleUser } from "../auth/googleAuth";
import type { StudyDocument } from "../types/studydraw";
import { CloudDriveIcon, CloudCheckIcon } from "./icons/studydrawIcons";

export const AppFooter = React.memo(
  ({
    onChange,
    onOpenGoogleDrive,
  }: {
    onChange: () => void;
    onOpenGoogleDrive?: () => void;
  }) => {
    const [activeDoc, setActiveDoc] = useState<StudyDocument | null>(studyDrawStore.getActiveDocument());
    const [isLoggedIn, setIsLoggedIn] = useState<boolean>(!!getStoredGoogleUser()?.accessToken);

    useEffect(() => {
      const unsub = studyDrawStore.subscribe((_, active) => {
        setActiveDoc(active);
        setIsLoggedIn(!!getStoredGoogleUser()?.accessToken);
      });
      return () => unsub();
    }, []);

    const statusText = !isLoggedIn
      ? "Drive: Offline"
      : activeDoc?.syncStatus === "synced"
      ? "Drive: Saved"
      : activeDoc?.syncStatus === "syncing"
      ? "Drive: Syncing..."
      : activeDoc?.syncStatus === "error"
      ? "Drive: Error"
      : "Drive: Pending";

    const statusColor = !isLoggedIn
      ? "var(--icon-fill-color, #868e96)"
      : activeDoc?.syncStatus === "synced"
      ? "#2b8a3e"
      : activeDoc?.syncStatus === "syncing"
      ? "var(--color-primary, #1971c2)"
      : activeDoc?.syncStatus === "error"
      ? "#e03131"
      : "#f59f00";

    return (
      <Footer>
        <div
          style={{
            display: "flex",
            gap: "0.6rem",
            alignItems: "center",
            fontSize: "0.75rem",
            fontFamily: "var(--ui-font)",
          }}
        >
          {onOpenGoogleDrive && (
            <button
              type="button"
              onClick={onOpenGoogleDrive}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.3rem",
                padding: "2px 7px",
                borderRadius: "12px",
                border: "1px solid var(--default-border-color, #ced4da)",
                backgroundColor: "var(--island-bg-color, #fff)",
                color: statusColor,
                fontWeight: 500,
                cursor: "pointer",
                fontSize: "0.73rem",
                transition: "border-color 0.15s ease",
              }}
              title="Click to manage Google Drive Auto-Sync"
            >
              {activeDoc?.syncStatus === "synced" ? (
                <CloudCheckIcon size={13} color={statusColor} />
              ) : (
                <CloudDriveIcon size={13} color={statusColor} />
              )}
              <span>{statusText}</span>
            </button>
          )}

          <a
            href="https://github.com/excalidraw/excalidraw"
            target="_blank"
            rel="noreferrer"
            style={{
              color: "var(--icon-fill-color, #868e96)",
              textDecoration: "none",
              fontSize: "0.73rem",
            }}
          >
            Cloned from Excalidraw
          </a>
        </div>
      </Footer>
    );
  },
);
