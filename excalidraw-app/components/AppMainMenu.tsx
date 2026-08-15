import { MainMenu } from "@excalidraw/excalidraw/index";
import React, { useState, useEffect } from "react";
import ReactDOM from "react-dom";
import type { Theme } from "@excalidraw/element/types";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { LanguageList } from "../app-language/LanguageList";
import { studyDrawStore, DEFAULT_STUDY_TAGS } from "../data/studydrawStore";
import type { StudyDocument } from "../types/studydraw";
import {
  NotebookIcon,
  CloudDriveIcon,
  CloudCheckIcon,
  CloudOffIcon,
  ExportShareIcon,
  PlusIcon,
  SearchIcon,
  EditIcon,
  TrashIcon,
  DuplicateIcon,
  TagIcon,
  MoreHorizontalIcon,
} from "./icons/studydrawIcons";
import "./AppMainMenu.scss";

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

export const AppMainMenu: React.FC<{
  onCollabDialogOpen: () => any;
  isCollaborating: boolean;
  isCollabEnabled: boolean;
  theme: Theme | "system";
  refresh: () => void;
  onOpenGoogleDrive?: () => void;
  onOpenExport?: () => void;
  excalidrawAPI?: ExcalidrawImperativeAPI | null;
}> = React.memo((props) => {
  const [activeTab, setActiveTab] = useState<"notebooks" | "actions">("notebooks");
  const [documents, setDocuments] = useState<StudyDocument[]>([]);
  const [availableTags, setAvailableTags] = useState<string[]>([...DEFAULT_STUDY_TAGS]);
  const [activeDoc, setActiveDoc] = useState<StudyDocument | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [selectedTag, setSelectedTag] = useState<string>("All");
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState<string>("");
  const [isAddingTag, setIsAddingTag] = useState<boolean>(false);
  const [newTagName, setNewTagName] = useState<string>("");
  
  // Portaled popup states to prevent clipping inside small list containers
  const [menuPortal, setMenuPortal] = useState<{ docId: string; x: number; y: number } | null>(null);
  const [tagPickerPortal, setTagPickerPortal] = useState<{ docId: string; x: number; y: number } | null>(null);

  const isDark =
    props.theme === "dark" ||
    (props.theme === "system" &&
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const unsubscribe = studyDrawStore.subscribe((docs, active) => {
      setDocuments(docs);
      setActiveDoc(active);
      setAvailableTags(studyDrawStore.getTags());
    });

    studyDrawStore.init().then((doc) => {
      if (doc && props.excalidrawAPI) {
        props.excalidrawAPI.updateScene({
          elements: doc.elements as any,
          appState: doc.appState as any,
        });
      }
      setAvailableTags(studyDrawStore.getTags());
    });

    // Close portaled menus on window resize or escape key
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuPortal(null);
        setTagPickerPortal(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      unsubscribe();
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [props.excalidrawAPI]);

  const handleSelectDoc = async (doc: StudyDocument) => {
    setMenuPortal(null);
    setTagPickerPortal(null);
    if (activeDoc && props.excalidrawAPI) {
      const sceneElements = props.excalidrawAPI.getSceneElements();
      const appState = props.excalidrawAPI.getAppState();
      const files = props.excalidrawAPI.getFiles();
      await studyDrawStore.updateCurrentDocument(sceneElements, appState, files);
    }

    const switchedDoc = await studyDrawStore.setActiveDocument(doc.id);
    if (switchedDoc && props.excalidrawAPI) {
      props.excalidrawAPI.updateScene({
        elements: switchedDoc.elements as any,
        appState: {
          ...switchedDoc.appState,
          isLoading: false,
          openMenu: null,
        } as any,
      });
      if (switchedDoc.files) {
        props.excalidrawAPI.addFiles(Object.values(switchedDoc.files));
      }
    }
  };

  const handleCreateNewNote = async () => {
    setMenuPortal(null);
    setTagPickerPortal(null);
    if (activeDoc && props.excalidrawAPI) {
      const sceneElements = props.excalidrawAPI.getSceneElements();
      const appState = props.excalidrawAPI.getAppState();
      const files = props.excalidrawAPI.getFiles();
      await studyDrawStore.updateCurrentDocument(sceneElements, appState, files);
    }

    const nextNumber = documents.length + 1;
    const defaultTag = selectedTag === "All" ? "General" : selectedTag;
    const newDoc = await studyDrawStore.createDocument(
      `Notebook ${nextNumber}`,
      defaultTag as any
    );

    if (props.excalidrawAPI) {
      props.excalidrawAPI.updateScene({
        elements: [],
        appState: {
          viewBackgroundColor: "#ffffff",
          openMenu: null,
        },
      });
    }
    setActiveDoc(newDoc);
  };

  const handleDuplicateNote = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMenuPortal(null);
    if (activeDoc && props.excalidrawAPI) {
      const sceneElements = props.excalidrawAPI.getSceneElements();
      const appState = props.excalidrawAPI.getAppState();
      const files = props.excalidrawAPI.getFiles();
      await studyDrawStore.updateCurrentDocument(sceneElements, appState, files);
    }
    const cloned = await studyDrawStore.duplicateDocument(id);
    if (cloned && props.excalidrawAPI) {
      props.excalidrawAPI.updateScene({
        elements: cloned.elements as any,
        appState: {
          ...cloned.appState,
          isLoading: false,
          openMenu: null,
        } as any,
      });
      if (cloned.files) {
        props.excalidrawAPI.addFiles(Object.values(cloned.files));
      }
    }
  };

  const handleSyncNoteNow = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMenuPortal(null);
    await studyDrawStore.syncDocumentToDrive(id);
  };

  const handleRemoveSync = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMenuPortal(null);
    if (window.confirm("Remove Google Drive cloud sync for this notebook? (Your local drawings are kept)")) {
      await studyDrawStore.removeSyncFromDocument(id);
    }
  };

  const handleClearWhiteboard = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMenuPortal(null);
    if (window.confirm("Clear all drawings and whiteboard elements in this notebook?")) {
      await studyDrawStore.clearDocumentElements(id);
      if (activeDoc?.id === id && props.excalidrawAPI) {
        props.excalidrawAPI.updateScene({
          elements: [],
        });
      }
    }
  };

  const handleAddCustomTag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newTagName.trim()) {
      const updated = await studyDrawStore.addCustomTag(newTagName.trim());
      setAvailableTags(updated);
      setSelectedTag(newTagName.trim());
      setNewTagName("");
      setIsAddingTag(false);
    }
  };

  const handleDeleteCustomTag = async (tagToRemove: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete tag "${tagToRemove}"?`)) {
      const updated = await studyDrawStore.removeCustomTag(tagToRemove);
      setAvailableTags(updated);
      if (selectedTag === tagToRemove) setSelectedTag("All");
    }
  };

  const handleUpdateNoteTag = async (docId: string, tag: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    await studyDrawStore.updateSubject(docId, tag as any);
    setTagPickerPortal(null);
  };

  const startRenaming = (doc: StudyDocument, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMenuPortal(null);
    setEditingDocId(doc.id);
    setEditTitle(doc.title);
  };

  const saveRenaming = async (id: string) => {
    if (editTitle.trim()) {
      await studyDrawStore.renameDocument(id, editTitle.trim());
    }
    setEditingDocId(null);
  };

  const handleDelete = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setMenuPortal(null);
    if (window.confirm("Permanently delete this notebook?")) {
      await studyDrawStore.deleteDocument(id);
      const remainingActive = studyDrawStore.getActiveDocument();
      if (remainingActive && props.excalidrawAPI) {
        props.excalidrawAPI.updateScene({
          elements: remainingActive.elements as any,
          appState: remainingActive.appState as any,
        });
      }
    }
  };

  const openMenuAtTarget = (docId: string, targetEl: HTMLElement, e: React.MouseEvent) => {
    e.stopPropagation();
    setTagPickerPortal(null);
    const rect = targetEl.getBoundingClientRect();
    const menuHeight = 230;
    const menuWidth = 195;
    const fitsBelow = rect.bottom + menuHeight < window.innerHeight;
    const y = fitsBelow ? rect.bottom + 4 : Math.max(10, rect.top - menuHeight - 4);
    const x = Math.max(10, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - 10));

    if (menuPortal?.docId === docId) {
      setMenuPortal(null);
    } else {
      setMenuPortal({ docId, x, y });
    }
  };

  const openContextMenuAtPos = (docId: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setTagPickerPortal(null);
    const menuHeight = 230;
    const menuWidth = 195;
    const fitsBelow = e.clientY + menuHeight < window.innerHeight;
    const y = fitsBelow ? e.clientY + 4 : Math.max(10, e.clientY - menuHeight - 4);
    const x = Math.max(10, Math.min(e.clientX, window.innerWidth - menuWidth - 10));
    setMenuPortal({ docId, x, y });
  };

  const openTagPickerAtTarget = (docId: string, targetEl: HTMLElement, e: React.MouseEvent) => {
    e.stopPropagation();
    setMenuPortal(null);
    const rect = targetEl.getBoundingClientRect();
    const pickerHeight = 160;
    const fitsBelow = rect.bottom + pickerHeight < window.innerHeight;
    const y = fitsBelow ? rect.bottom + 4 : Math.max(10, rect.top - pickerHeight - 4);
    const x = Math.max(10, Math.min(rect.left, window.innerWidth - 135));

    if (tagPickerPortal?.docId === docId) {
      setTagPickerPortal(null);
    } else {
      setTagPickerPortal({ docId, x, y });
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesQuery = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesTag = selectedTag === "All" || doc.subject === selectedTag;
    return matchesQuery && matchesTag;
  });

  const getDocCountForTag = (tag: string) => {
    if (tag === "All") return documents.length;
    return documents.filter((d) => d.subject === tag).length;
  };

  return (
    <>
      <MainMenu>
        <div
          className="studydraw-command-center"
          onClick={() => {
            setMenuPortal(null);
            setTagPickerPortal(null);
          }}
        >
          {/* Top Header: Clean Full-Width Segmented Tabs */}
          <div className="studydraw-command-center__nav">
            <div className="tab-segmented-control">
              <button
                type="button"
                className={`tab-segment ${activeTab === "notebooks" ? "active" : ""}`}
                onClick={() => setActiveTab("notebooks")}
              >
                <NotebookIcon size={14} />
                <span>Notebooks</span>
              </button>
              <button
                type="button"
                className={`tab-segment ${activeTab === "actions" ? "active" : ""}`}
                onClick={() => setActiveTab("actions")}
              >
                <span>Actions & Menu</span>
              </button>
            </div>
          </div>

          {/* TAB 1: NOTEBOOKS */}
          {activeTab === "notebooks" && (
            <div className="studydraw-notebooks-container">
              {/* Toolbar Row: Search Input + "+ New" Button side-by-side */}
              <div className="studydraw-toolbar-row">
                <div className="studydraw-search-field">
                  <div className="search-icon-wrapper">
                    <SearchIcon size={13} />
                  </div>
                  <input
                    type="text"
                    className="search-text-input"
                    placeholder="Search notebooks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      className="search-clear-btn"
                      onClick={() => setSearchQuery("")}
                    >
                      ✕
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="btn-create-note"
                  onClick={handleCreateNewNote}
                  title="Create new notebook"
                >
                  <PlusIcon size={13} />
                  <span>New</span>
                </button>
              </div>

              {/* Custom Tags & Subjects Row */}
              <div className="studydraw-subject-filter-row">
                <button
                  type="button"
                  className={`subject-chip ${selectedTag === "All" ? "active" : ""}`}
                  onClick={() => setSelectedTag("All")}
                >
                  <span>All</span>
                  <span className="chip-count">{getDocCountForTag("All")}</span>
                </button>

                {availableTags.map((tag) => {
                  const count = getDocCountForTag(tag);
                  const isCustom = !DEFAULT_STUDY_TAGS.includes(tag);
                  return (
                    <div key={tag} className="subject-chip-wrapper">
                      <button
                        type="button"
                        className={`subject-chip ${selectedTag === tag ? "active" : ""}`}
                        onClick={() => setSelectedTag(tag)}
                      >
                        <span>{tag}</span>
                        {count > 0 && <span className="chip-count">{count}</span>}
                      </button>
                      {isCustom && (
                        <button
                          type="button"
                          className="btn-delete-tag"
                          onClick={(e) => handleDeleteCustomTag(tag, e)}
                          title={`Delete custom tag "${tag}"`}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}

                {isAddingTag ? (
                  <form
                    onSubmit={handleAddCustomTag}
                    className="inline-tag-form"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="text"
                      autoFocus
                      placeholder="Tag name..."
                      value={newTagName}
                      onChange={(e) => setNewTagName(e.target.value)}
                      className="inline-tag-input"
                    />
                    <button type="submit" className="btn-tag-submit" title="Add tag">✓</button>
                    <button
                      type="button"
                      className="btn-tag-cancel"
                      onClick={() => setIsAddingTag(false)}
                      title="Cancel"
                    >
                      ✕
                    </button>
                  </form>
                ) : (
                  <button
                    type="button"
                    className="btn-add-tag-chip"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsAddingTag(true);
                    }}
                    title="Add custom subject/tag"
                  >
                    <PlusIcon size={11} />
                    <span>Tag</span>
                  </button>
                )}
              </div>

              {/* Notebook List */}
              <div className="studydraw-notebook-entries-list">
                {filteredDocs.length === 0 ? (
                  <div className="notebook-entries-empty">
                    <NotebookIcon size={26} />
                    <span>No notebooks found in &ldquo;{selectedTag}&rdquo;</span>
                  </div>
                ) : (
                  filteredDocs.map((doc) => {
                    const isActive = activeDoc?.id === doc.id;
                    const isEditing = editingDocId === doc.id;
                    const isMenuOpen = menuPortal?.docId === doc.id;

                    return (
                      <div
                        key={doc.id}
                        className={`notebook-row-item ${isActive ? "active" : ""}`}
                        onClick={() => !isEditing && handleSelectDoc(doc)}
                        onContextMenu={(e) => openContextMenuAtPos(doc.id, e)}
                      >
                        <div className="row-icon-col">
                          <NotebookIcon size={15} />
                        </div>

                        <div className="row-content-col">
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
                              className="inline-title-edit-input"
                            />
                          ) : (
                            <span className="row-title">{doc.title}</span>
                          )}

                          <div className="row-subinfo">
                            {/* Interactive Tag Badge */}
                            <div className="tag-badge-container" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="subject-badge-btn"
                                onClick={(e) => openTagPickerAtTarget(doc.id, e.currentTarget, e)}
                                title="Change subject tag"
                              >
                                <TagIcon size={10} />
                                <span>{doc.subject}</span>
                              </button>
                            </div>

                            <span className="subinfo-bullet">•</span>
                            <span className="subinfo-time">{formatRelativeTime(doc.updatedAt || doc.createdAt)}</span>
                          </div>
                        </div>

                        <div className="row-actions-col">
                          <span
                            className={`sync-indicator-dot ${doc.syncStatus}`}
                            title={`Google Drive: ${doc.syncStatus}`}
                          />
                          {!isEditing && (
                            <div className="action-buttons-group" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                className="btn-row-action"
                                onClick={(e) => handleDuplicateNote(doc.id, e)}
                                title="Duplicate notebook"
                              >
                                <DuplicateIcon size={12} />
                              </button>
                              <button
                                type="button"
                                className="btn-row-action"
                                onClick={(e) => startRenaming(doc, e)}
                                title="Rename notebook"
                              >
                                <EditIcon size={12} />
                              </button>
                              <button
                                type="button"
                                className={`btn-row-action ${isMenuOpen ? "active" : ""}`}
                                onClick={(e) => openMenuAtTarget(doc.id, e.currentTarget, e)}
                                title="More notebook options"
                              >
                                <MoreHorizontalIcon size={13} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* TAB 2: ACTIONS & TOOLS */}
        {activeTab === "actions" && (
          <>
            {props.onOpenGoogleDrive && (
              <MainMenu.Item
                icon={<CloudDriveIcon size={18} />}
                onSelect={props.onOpenGoogleDrive}
                className="highlighted"
              >
                Google Drive Auto-Sync
              </MainMenu.Item>
            )}
            {props.onOpenExport && (
              <MainMenu.Item
                icon={<ExportShareIcon size={18} />}
                onSelect={props.onOpenExport}
              >
                Student Export & PDF
              </MainMenu.Item>
            )}
            <MainMenu.Separator />
            <MainMenu.DefaultItems.LoadScene />
            <MainMenu.DefaultItems.SaveToActiveFile />
            <MainMenu.DefaultItems.Export />
            <MainMenu.DefaultItems.SaveAsImage />
            {props.isCollabEnabled && (
              <MainMenu.DefaultItems.LiveCollaborationTrigger
                isCollaborating={props.isCollaborating}
                onSelect={() => props.onCollabDialogOpen()}
              />
            )}
            <MainMenu.DefaultItems.CommandPalette className="highlighted" />
            <MainMenu.DefaultItems.SearchMenu />
            <MainMenu.DefaultItems.Help />
            <MainMenu.DefaultItems.ClearCanvas />
            <MainMenu.Separator />
            <MainMenu.ItemLink
              icon={<NotebookIcon size={16} />}
              href="https://github.com/excalidraw/excalidraw"
            >
              Cloned from Excalidraw
            </MainMenu.ItemLink>
            <MainMenu.Separator />
            <MainMenu.DefaultItems.Preferences />
            <MainMenu.DefaultItems.ToggleTheme allowSystemTheme theme={props.theme} />
            <MainMenu.ItemCustom>
              <LanguageList style={{ width: "100%" }} />
            </MainMenu.ItemCustom>
            <MainMenu.DefaultItems.ChangeCanvasBackground />
          </>
        )}
      </MainMenu>

      {/* PORTALED CONTEXT MENU: NEVER CLIPPED BY CONTAINER BOUNDARIES */}
      {typeof document !== "undefined" &&
        menuPortal &&
        ReactDOM.createPortal(
          <div className={`excalidraw ${isDark ? "theme--dark" : "theme--light"}`}>
            <div
              className="studydraw-context-backdrop"
              onClick={() => setMenuPortal(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenuPortal(null);
              }}
            />
            <div
              className="notebook-more-menu-popover fixed-portal"
              style={{
                position: "fixed",
                top: menuPortal.y,
                left: menuPortal.x,
                zIndex: 999999,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {(() => {
                const doc = documents.find((d) => d.id === menuPortal.docId);
                if (!doc) return null;
                return (
                  <>
                    <button
                      type="button"
                      className="menu-option-item"
                      onClick={(e) => {
                        setMenuPortal(null);
                        startRenaming(doc, e);
                      }}
                    >
                      <EditIcon size={13} />
                      <span>Rename Notebook</span>
                    </button>
                    <button
                      type="button"
                      className="menu-option-item"
                      onClick={(e) => {
                        setMenuPortal(null);
                        handleDuplicateNote(doc.id, e);
                      }}
                    >
                      <DuplicateIcon size={13} />
                      <span>Duplicate Notebook</span>
                    </button>
                    <button
                      type="button"
                      className="menu-option-item"
                      onClick={(e) => {
                        const targetEl = e.currentTarget as HTMLElement;
                        const rect = targetEl.getBoundingClientRect();
                        const pickerHeight = 160;
                        const fitsBelow = rect.bottom + pickerHeight < window.innerHeight;
                        const y = fitsBelow ? rect.bottom + 4 : Math.max(10, rect.top - pickerHeight - 4);
                        const x = Math.max(10, Math.min(rect.left, window.innerWidth - 135));
                        setMenuPortal(null);
                        setTagPickerPortal({ docId: doc.id, x, y });
                      }}
                    >
                      <TagIcon size={13} />
                      <span>Change Subject Tag</span>
                    </button>
                    {doc.gdriveFileId ? (
                      <button
                        type="button"
                        className="menu-option-item"
                        onClick={(e) => {
                          setMenuPortal(null);
                          handleRemoveSync(doc.id, e);
                        }}
                      >
                        <CloudOffIcon size={13} />
                        <span>Unlink Drive Sync</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="menu-option-item"
                        onClick={(e) => {
                          setMenuPortal(null);
                          handleSyncNoteNow(doc.id, e);
                        }}
                      >
                        <CloudCheckIcon size={13} />
                        <span>Sync to Google Drive</span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="menu-option-item"
                      onClick={(e) => {
                        setMenuPortal(null);
                        handleClearWhiteboard(doc.id, e);
                      }}
                    >
                      <TrashIcon size={13} />
                      <span>Clear Canvas Elements</span>
                    </button>
                    <div className="menu-option-divider" />
                    <button
                      type="button"
                      className="menu-option-item danger"
                      onClick={(e) => {
                        setMenuPortal(null);
                        handleDelete(doc.id, e);
                      }}
                    >
                      <TrashIcon size={13} />
                      <span>Delete Notebook</span>
                    </button>
                  </>
                );
              })()}
            </div>
          </div>,
          document.body
        )}

      {/* PORTALED TAG PICKER: NEVER CLIPPED */}
      {typeof document !== "undefined" &&
        tagPickerPortal &&
        ReactDOM.createPortal(
          <div className={`excalidraw ${isDark ? "theme--dark" : "theme--light"}`}>
            <div
              className="studydraw-context-backdrop"
              onClick={() => setTagPickerPortal(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setTagPickerPortal(null);
              }}
            />
            <div
              className="tag-picker-popover fixed-portal"
              style={{
                position: "fixed",
                top: tagPickerPortal.y,
                left: tagPickerPortal.x,
                zIndex: 999999,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {availableTags.map((t) => {
                const doc = documents.find((d) => d.id === tagPickerPortal.docId);
                return (
                  <div
                    key={t}
                    className={`tag-picker-item ${doc?.subject === t ? "selected" : ""}`}
                    onClick={(e) => {
                      handleUpdateNoteTag(tagPickerPortal.docId, t, e);
                      setTagPickerPortal(null);
                    }}
                  >
                    {t}
                  </div>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
});
