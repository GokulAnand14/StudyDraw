import React, { useState } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import { exportToBlob } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { studyDrawStore } from "../../data/studydrawStore";
import {
  ExportShareIcon,
  ImageIcon,
  FilePdfIcon,
  CloudDriveIcon,
} from "../icons/studydrawIcons";

export const StudentExportDialog: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  excalidrawAPI: ExcalidrawImperativeAPI | null;
}> = ({ isOpen, onClose, excalidrawAPI }) => {
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const activeDoc = studyDrawStore.getActiveDocument();

  if (!isOpen) return null;

  const handleExportPNG = async () => {
    if (!excalidrawAPI) return;
    try {
      setIsExporting(true);
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();

      const blob = await exportToBlob({
        elements,
        appState: {
          ...appState,
          exportWithDarkMode: appState.theme === "dark",
          exportBackground: true,
          exportScale: 2,
        },
        files,
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${activeDoc?.title || "studydraw_export"}.png`;
      a.click();
      URL.revokeObjectURL(url);
      setIsExporting(false);
      onClose();
    } catch (e) {
      console.error("PNG export error:", e);
      setIsExporting(false);
    }
  };

  const handleExportPDF = async () => {
    if (!excalidrawAPI) return;
    try {
      setIsExporting(true);
      const elements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();

      const blob = await exportToBlob({
        elements,
        appState: {
          ...appState,
          exportWithDarkMode: false,
          exportBackground: true,
          exportScale: 2,
        },
        files,
      });

      const imgUrl = URL.createObjectURL(blob);
      const printWindow = window.open("", "_blank");
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>${activeDoc?.title || "StudyDraw Note"} - PDF Export</title>
              <style>
                @page { size: landscape; margin: 10mm; }
                body { margin: 0; display: flex; flex-direction: column; align-items: center; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
                .header { width: 100%; display: flex; justify-content: space-between; border-bottom: 1.5px solid #1971c2; padding-bottom: 8px; margin-bottom: 16px; }
                .title { font-size: 16px; font-weight: 600; color: #1971c2; }
                .meta { font-size: 12px; color: #666; }
                img { max-width: 100%; height: auto; object-fit: contain; }
              </style>
            </head>
            <body>
              <div class="header">
                <span class="title">StudyDraw — ${activeDoc?.title || "Untitled"}</span>
                <span class="meta">Subject: ${activeDoc?.subject || "General"} • ${new Date().toLocaleDateString()}</span>
              </div>
              <img src="${imgUrl}" onload="window.print();" />
            </body>
          </html>
        `);
        printWindow.document.close();
      }
      setIsExporting(false);
      onClose();
    } catch (e) {
      console.error("PDF export error:", e);
      setIsExporting(false);
    }
  };

  const handleCopyDriveLink = () => {
    if (activeDoc?.gdriveWebViewLink) {
      navigator.clipboard.writeText(activeDoc.gdriveWebViewLink);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  return (
    <Dialog
      className="studydraw-export-modal"
      title={
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <ExportShareIcon size={20} color="#1971c2" />
          <span>Export & Share Study Note</span>
        </div>
      }
      onCloseRequest={onClose}
      size="regular"
    >
      <div style={{ padding: "0.5rem 0", display: "flex", flexDirection: "column", gap: "1.2rem", fontFamily: "var(--ui-font)" }}>
        {/* Export Options */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.85rem" }}>
          {/* High Res PNG Card */}
          <div
            onClick={handleExportPNG}
            style={{
              padding: "1rem",
              borderRadius: "8px",
              border: "1px solid var(--default-border-color, #ced4da)",
              backgroundColor: "var(--island-bg-color, #f8f9fa)",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: "0.4rem",
              transition: "border-color 0.15s ease, background 0.15s ease",
            }}
          >
            <div style={{ color: "var(--color-primary, #1971c2)" }}>
              <ImageIcon size={24} />
            </div>
            <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary-color)" }}>High-Res PNG</div>
            <div style={{ fontSize: "0.78rem", color: "var(--icon-fill-color, #868e96)" }}>
              2x resolution image for digital notebooks & revisions.
            </div>
            <button
              type="button"
              disabled={isExporting}
              style={{
                marginTop: "auto",
                padding: "0.4rem",
                borderRadius: "5px",
                border: "none",
                backgroundColor: "var(--color-primary, #1971c2)",
                color: "#fff",
                fontWeight: 500,
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              Save PNG
            </button>
          </div>

          {/* Printable PDF Card */}
          <div
            onClick={handleExportPDF}
            style={{
              padding: "1rem",
              borderRadius: "8px",
              border: "1px solid var(--default-border-color, #ced4da)",
              backgroundColor: "var(--island-bg-color, #f8f9fa)",
              cursor: "pointer",
              display: "flex",
              flexDirection: "column",
              gap: "0.4rem",
              transition: "border-color 0.15s ease, background 0.15s ease",
            }}
          >
            <div style={{ color: "#2b8a3e" }}>
              <FilePdfIcon size={24} />
            </div>
            <div style={{ fontWeight: 600, fontSize: "0.88rem", color: "var(--text-primary-color)" }}>Printable Study PDF</div>
            <div style={{ fontSize: "0.78rem", color: "var(--icon-fill-color, #868e96)" }}>
              Formatted with title, subject headers & date.
            </div>
            <button
              type="button"
              disabled={isExporting}
              style={{
                marginTop: "auto",
                padding: "0.4rem",
                borderRadius: "5px",
                border: "none",
                backgroundColor: "#2b8a3e",
                color: "#fff",
                fontWeight: 500,
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              Export PDF
            </button>
          </div>
        </div>

        {/* Google Drive Link */}
        {activeDoc?.gdriveWebViewLink && (
          <div
            style={{
              padding: "0.75rem 1rem",
              borderRadius: "8px",
              backgroundColor: "var(--color-primary-light, #e7f5ff)",
              border: "1px solid var(--color-primary-light-darker, #d0ebff)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <CloudDriveIcon size={18} color="#1971c2" />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.83rem", color: "var(--color-primary-darker, #1864ab)" }}>
                  Google Drive Link
                </div>
                <div style={{ fontSize: "0.74rem", color: "var(--icon-fill-color, #666)" }}>
                  Auto-synced to your cloud folder.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyDriveLink}
              style={{
                padding: "0.35rem 0.8rem",
                borderRadius: "5px",
                border: "none",
                backgroundColor: "var(--color-primary, #1971c2)",
                color: "#fff",
                fontWeight: 500,
                fontSize: "0.8rem",
                cursor: "pointer",
              }}
            >
              {copiedLink ? "✓ Copied" : "Copy Link"}
            </button>
          </div>
        )}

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
