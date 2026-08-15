import React, { useState, useEffect, useRef } from "react";
import { studyDrawStore } from "../../data/studydrawStore";
import type { StudyDocument, StudySubject } from "../../types/studydraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { loadFromBlob } from "@excalidraw/excalidraw";
import { LanguageList } from "../../app-language/LanguageList";
import {
  NotebookIcon,
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  CalendarIcon,
  CloudDriveIcon,
  ExportShareIcon,
  ImageIcon,
} from "../icons/studydrawIcons";
import "./StudyWorkspaceSidebar.scss";

const SUBJECTS: Array<StudySubject | "All"> = [
  "All",
  "General",
  "Math",
  "Physics",
  "Chemistry",
  "Computer Science",
  "Biology",
  "Literature",
  "History",
];

const formatRelativeTime = (timestamp: number) => {
  const seconds = Math.floor((Date.now() - timestamp) / 1000);
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export const StudyWorkspaceSidebar: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onOpenCalendar?: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenExport?: () => void;
  onCollabDialogOpen?: () => void;
  theme?: string;
  onThemeChange?: (theme: "light" | "dark" | "system") => void;
  excalidrawAPI: ExcalidrawImperativeAPI | null;
}> = ({
  isOpen,
  onClose,
  onOpenCalendar,
  onOpenGoogleDrive,
  onOpenExport,
  onCollabDialogOpen,
  theme = "light",
  onThemeChange,
  excalidrawAPI,
}) => {
  const [activeTab, setActiveTab] = useState<"notebooks" | "menu">("notebooks");
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [activeDoc, setActiveDoc] = useState<StudyDocument | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<StudySubject | "All">("All");
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Sync documents from store
  useEffect(() => {
    const unsubscribe = studyDrawStore.subscribe((docs, active) => {
      setDocuments(docs);
      setActiveDoc(active);
    });

    studyDrawStore.init().then((doc) => {
      if (doc && excalidrawAPI) {
        excalidrawAPI.updateScene({
          elements: doc.elements as any,
          appState: doc.appState as any,
        });
      }
    });

    return () => unsubscribe();
  }, [excalidrawAPI]);

  // Click outside to close sidebar (e.g. clicking on canvas)
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target) return;

      // Ignore clicks inside sidebar
      if (sidebarRef.current && sidebarRef.current.contains(target)) {
        return;
      }

      // Ignore clicks on trigger toggle buttons
      const triggerBtn = document.getElementById("studydraw-command-center-trigger");
      if (triggerBtn && triggerBtn.contains(target)) {
        return;
      }

      // Ignore clicks inside modals/dialogs
      if (
        target.closest(".studydraw-calendar-modal") ||
        target.closest(".studydraw-gdrive-modal") ||
        target.closest(".studydraw-export-modal") ||
        target.closest(".Modal") ||
        target.closest(".Dialog")
      ) {
        return;
      }

      onClose();
    };

    window.addEventListener("pointerdown", handlePointerDown, true);
    return () => {
      window.removeEventListener("pointerdown", handlePointerDown, true);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSelectDoc = async (doc: StudyDocument) => {
    if (activeDoc && excalidrawAPI) {
      const sceneElements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();
      await studyDrawStore.updateCurrentDocument(sceneElements, appState, files);
    }

    const switchedDoc = await studyDrawStore.setActiveDocument(doc.id);
    if (switchedDoc && excalidrawAPI) {
      excalidrawAPI.updateScene({
        elements: switchedDoc.elements as any,
        appState: {
          ...switchedDoc.appState,
          isLoading: false,
        } as any,
      });
      if (switchedDoc.files) {
        excalidrawAPI.addFiles(Object.values(switchedDoc.files));
      }
    }
  };

  const handleCreateNewNote = async () => {
    if (activeDoc && excalidrawAPI) {
      const sceneElements = excalidrawAPI.getSceneElements();
      const appState = excalidrawAPI.getAppState();
      const files = excalidrawAPI.getFiles();
      await studyDrawStore.updateCurrentDocument(sceneElements, appState, files);
    }

    const nextNumber = documents.length + 1;
    const defaultSubject = selectedSubject === "All" ? "General" : selectedSubject;
    const newDoc = await studyDrawStore.createDocument(
      `Notebook ${nextNumber}`,
      defaultSubject
    );

    if (excalidrawAPI) {
      excalidrawAPI.updateScene({
        elements: [],
        appState: {
          viewBackgroundColor: "#ffffff",
        },
      });
    }
    setActiveDoc(newDoc);
  };

  const startRenaming = (doc: StudyDocument, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingDocId(doc.id);
    setEditTitle(doc.title);
  };

  const saveRenaming = async (id: string) => {
    if (editTitle.trim()) {
      await studyDrawStore.renameDocument(id, editTitle.trim());
    }
    setEditingDocId(null);
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm("Delete this notebook?")) {
      await studyDrawStore.deleteDocument(id);
      const remainingActive = studyDrawStore.getActiveDocument();
      if (remainingActive && excalidrawAPI) {
        excalidrawAPI.updateScene({
          elements: remainingActive.elements as any,
          appState: remainingActive.appState as any,
        });
      }
    }
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !excalidrawAPI) return;

    try {
      const data = await loadFromBlob(file, null, null);
      if (data.elements) {
        excalidrawAPI.updateScene({
          elements: data.elements,
          appState: data.appState as any,
        });
        if (data.files) {
          excalidrawAPI.addFiles(Object.values(data.files));
        }
      }
      onClose();
    } catch (err) {
      console.error("Failed to load scene from file:", err);
    }
  };

  const handleResetCanvas = () => {
    if (window.confirm("Clear all elements on the canvas?")) {
      if (excalidrawAPI) {
        excalidrawAPI.updateScene({
          elements: [],
        });
      }
      onClose();
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesQuery = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSubject = selectedSubject === "All" || doc.subject === selectedSubject;
    return matchesQuery && matchesSubject;
  });

  return (
    <div className="studydraw-sidebar-overlay">
      <div className="studydraw-workspace-sidebar" ref={sidebarRef}>
        {/* Hidden File Picker Input */}
        <input
          type="file"
          ref={fileInputRef}
          accept=".excalidraw,.json,.png,.svg"
          style={{ display: "none" }}
          onChange={handleFileImport}
        />

        {/* Command Center Header with Primary Tabs */}
        <div className="studydraw-workspace-sidebar__header">
          <div className="studydraw-workspace-sidebar__header-top">
            <div className="nav-tabs">
              <button
                type="button"
                className={`tab-btn ${activeTab === "notebooks" ? "active" : ""}`}
                onClick={() => setActiveTab("notebooks")}
              >
                <NotebookIcon size={13} />
                <span>Notebooks</span>
              </button>
              <button
                type="button"
                className={`tab-btn ${activeTab === "menu" ? "active" : ""}`}
                onClick={() => setActiveTab("menu")}
              >
                <span>Actions & Menu</span>
              </button>
            </div>

            <div className="header-actions">
              {activeTab === "notebooks" && (
                <button
                  type="button"
                  className="btn-new"
                  onClick={handleCreateNewNote}
                  title="New notebook"
                >
                  <PlusIcon size={12} color="#fff" />
                  <span>New</span>
                </button>
              )}

              <button
                type="button"
                className="btn-close"
                onClick={onClose}
                title="Close Command Center"
              >
                ✕
              </button>
            </div>
          </div>

          {activeTab === "notebooks" && (
            <div className="search-box">
              <div className="search-icon">
                <SearchIcon size={12} />
              </div>
              <input
                type="text"
                className="search-input"
                placeholder="Search notebooks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="btn-clear-search"
                  onClick={() => setSearchQuery("")}
                >
                  ✕
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tab 1: Notebooks Manager */}
        {activeTab === "notebooks" && (
          <>
            <div className="studydraw-workspace-sidebar__subjects">
              {SUBJECTS.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  className={`subject-pill ${selectedSubject === subj ? "active" : ""}`}
                  onClick={() => setSelectedSubject(subj)}
                >
                  {subj}
                </button>
              ))}
            </div>

            <div className="studydraw-workspace-sidebar__list">
              {filteredDocs.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <NotebookIcon size={26} />
                  </div>
                  <span>No notebooks found</span>
                </div>
              ) : (
                filteredDocs.map((doc) => {
                  const isActive = activeDoc?.id === doc.id;
                  const isEditing = editingDocId === doc.id;

                  return (
                    <div
                      key={doc.id}
                      className={`notebook-card ${isActive ? "active" : ""}`}
                      onClick={() => !isEditing && handleSelectDoc(doc)}
                    >
                      <div className="card-main">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editTitle}
                            autoFocus
                            onChange={(e) => setEditTitle(e.target.value)}
                            onBlur={() => saveRenaming(doc.id)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") saveRenaming(doc.id);
                              if (e.key === "Escape") setEditingDocId(null);
                            }}
                            onClick={(e) => e.stopPropagation()}
                            style={{
                              padding: "2px 5px",
                              fontSize: "0.78rem",
                              borderRadius: "4px",
                              border: "1px solid var(--color-primary, #6965db)",
                              background: "var(--island-bg-color, #fff)",
                              color: "inherit",
                              width: "150px",
                              outline: "none",
                            }}
                          />
                        ) : (
                          <span className="card-title">{doc.title}</span>
                        )}

                        <div className="card-meta">
                          <span className="subject-chip">
                            {doc.subject}
                          </span>
                          <span>•</span>
                          <span>{formatRelativeTime(doc.updatedAt || doc.createdAt)}</span>
                          <span
                            className={`sync-dot ${doc.syncStatus}`}
                            title={`Google Drive: ${doc.syncStatus}`}
                          />
                        </div>
                      </div>

                      <div className="card-actions">
                        {!isEditing && (
                          <>
                            <button
                              type="button"
                              className="btn-card-action"
                              onClick={(e) => startRenaming(doc, e)}
                              title="Rename"
                            >
                              <EditIcon size={12} />
                            </button>
                            <button
                              type="button"
                              className="btn-card-action delete"
                              onClick={(e) => handleDelete(doc.id, e)}
                              title="Delete"
                            >
                              <TrashIcon size={12} />
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}

        {/* Tab 2: Actions & Menu Center */}
        {activeTab === "menu" && (
          <div className="studydraw-workspace-sidebar__tools">
            <div className="tool-category-title">Study Tools</div>

            <button
              type="button"
              className="tool-item"
              onClick={() => {
                onOpenCalendar?.();
                onClose();
              }}
            >
              <div className="tool-icon">
                <CalendarIcon size={16} />
              </div>
              <div className="tool-info">
                <span className="tool-name">Insert Study Planner</span>
                <span className="tool-desc">Monthly planner & exam schedule</span>
              </div>
            </button>

            <button
              type="button"
              className="tool-item"
              onClick={() => {
                onOpenGoogleDrive?.();
                onClose();
              }}
            >
              <div className="tool-icon">
                <CloudDriveIcon size={16} />
              </div>
              <div className="tool-info">
                <span className="tool-name">Google Drive Auto-Sync</span>
                <span className="tool-desc">Auto-saves drawings to cloud</span>
              </div>
            </button>

            <button
              type="button"
              className="tool-item"
              onClick={() => {
                onOpenExport?.();
                onClose();
              }}
            >
              <div className="tool-icon">
                <ExportShareIcon size={16} />
              </div>
              <div className="tool-info">
                <span className="tool-name">Export & PDF</span>
                <span className="tool-desc">High-Res PNG & printable PDF</span>
              </div>
            </button>

            <div className="tool-category-title">Canvas & Files</div>

            <button
              type="button"
              className="tool-item"
              onClick={() => fileInputRef.current?.click()}
            >
              <div className="tool-icon">
                <ImageIcon size={16} />
              </div>
              <div className="tool-info">
                <span className="tool-name">Open File</span>
                <span className="tool-desc">Load .excalidraw or drawing file</span>
              </div>
            </button>

            {onCollabDialogOpen && (
              <button
                type="button"
                className="tool-item"
                onClick={() => {
                  onCollabDialogOpen();
                  onClose();
                }}
              >
                <div className="tool-icon">
                  <span style={{ fontSize: "14px" }}>👥</span>
                </div>
                <div className="tool-info">
                  <span className="tool-name">Live Collaboration</span>
                  <span className="tool-desc">Share whiteboard link with peers</span>
                </div>
              </button>
            )}

            <button
              type="button"
              className="tool-item"
              onClick={handleResetCanvas}
            >
              <div className="tool-icon" style={{ color: "#e03131" }}>
                <TrashIcon size={16} />
              </div>
              <div className="tool-info">
                <span className="tool-name" style={{ color: "#e03131" }}>Reset Canvas</span>
                <span className="tool-desc">Clear current drawing</span>
              </div>
            </button>

            <div className="tool-category-title">Preferences</div>

            <div
              style={{
                padding: "8px 10px",
                borderRadius: "6px",
                border: "1px solid var(--default-border-color, #f0f0f0)",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.76rem", fontWeight: 500 }}>Theme</span>
                <div style={{ display: "flex", gap: "3px" }}>
                  {(["light", "dark", "system"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onThemeChange?.(t)}
                      style={{
                        padding: "2px 6px",
                        fontSize: "0.72rem",
                        borderRadius: "4px",
                        border: "1px solid var(--default-border-color, #e0e0e0)",
                        background: theme === t ? "var(--button-hover-bg, rgba(0,0,0,0.08))" : "transparent",
                        fontWeight: theme === t ? 600 : 400,
                        cursor: "pointer",
                        color: "inherit",
                        textTransform: "capitalize",
                      }}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "0.76rem", fontWeight: 500 }}>Language</span>
                <LanguageList style={{ fontSize: "0.74rem", padding: "2px 4px", borderRadius: "4px" }} />
              </div>
            </div>

            <div style={{ textAlign: "center", padding: "8px 0 2px 0" }}>
              <a
                href="https://github.com/excalidraw/excalidraw"
                target="_blank"
                rel="noreferrer"
                style={{
                  color: "var(--icon-fill-color, #888)",
                  fontSize: "0.7rem",
                  textDecoration: "none",
                }}
              >
                Cloned from Excalidraw
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
