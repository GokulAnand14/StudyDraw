import React, { useState } from "react";
import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import { generateStudyCalendarElements } from "./calendarGenerator";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { CalendarOptions } from "../../types/studydraw";
import { CalendarIcon } from "../icons/studydrawIcons";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const ACCENT_COLORS = [
  { name: "Blue", value: "#1971c2" },
  { name: "Teal", value: "#0c8599" },
  { name: "Purple", value: "#6741d9" },
  { name: "Green", value: "#2f9e44" },
  { name: "Orange", value: "#e8590c" },
  { name: "Charcoal", value: "#212529" },
];

export const InsertCalendarModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  excalidrawAPI: ExcalidrawImperativeAPI | null;
}> = ({ isOpen, onClose, excalidrawAPI }) => {
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(currentDate.getMonth());
  const [startOnMonday, setStartOnMonday] = useState<boolean>(true);
  const [includeTodo, setIncludeTodo] = useState<boolean>(true);
  const [includeNotes, setIncludeNotes] = useState<boolean>(true);
  const [accentColor, setAccentColor] = useState<string>("#1971c2");
  const [customTitle, setCustomTitle] = useState<string>("");

  if (!isOpen) return null;

  const handleInsert = () => {
    if (!excalidrawAPI) {
      onClose();
      return;
    }

    const appState = excalidrawAPI.getAppState();
    const originX = Math.round(appState.scrollX ? -appState.scrollX + 80 : 100);
    const originY = Math.round(appState.scrollY ? -appState.scrollY + 80 : 100);

    const options: CalendarOptions = {
      year: selectedYear,
      month: selectedMonth,
      startOnMonday,
      includeTodoSection: includeTodo,
      includeNotesSection: includeNotes,
      accentColor,
      title: customTitle.trim() || undefined,
    };

    const newCalendarElements = generateStudyCalendarElements(options, originX, originY);
    const currentElements = excalidrawAPI.getSceneElements();

    excalidrawAPI.updateScene({
      elements: [...currentElements, ...newCalendarElements],
    });

    onClose();
  };

  const years = [
    selectedYear - 1,
    selectedYear,
    selectedYear + 1,
    selectedYear + 2,
  ];

  return (
    <Dialog
      className="studydraw-calendar-modal"
      title={
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
          <CalendarIcon size={20} color="#1971c2" />
          <span>Study Planner Calendar</span>
        </div>
      }
      onCloseRequest={onClose}
      size="regular"
    >
      <div style={{ padding: "0.5rem 0", display: "flex", flexDirection: "column", gap: "1.25rem", fontFamily: "var(--ui-font)" }}>
        <p style={{ margin: 0, color: "var(--icon-fill-color, #666)", fontSize: "0.88rem", lineHeight: 1.5 }}>
          Generates a hand-drawn monthly planner canvas layout complete with exam checkpoints and note sections.
        </p>

        {/* Month & Year Selection */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: "0.35rem", fontSize: "0.85rem", color: "var(--text-primary-color, inherit)" }}>
              Month
            </label>
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "0.45rem 0.65rem",
                borderRadius: "6px",
                border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.25)))",
                fontSize: "0.88rem",
                backgroundColor: "var(--input-bg-color, var(--island-bg-color, #fff))",
                color: "inherit",
                outline: "none",
              }}
            >
              {MONTHS.map((name, idx) => (
                <option key={idx} value={idx}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: "block", fontWeight: 600, marginBottom: "0.35rem", fontSize: "0.85rem", color: "var(--text-primary-color, inherit)" }}>
              Year
            </label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              style={{
                width: "100%",
                padding: "0.45rem 0.65rem",
                borderRadius: "6px",
                border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.25)))",
                fontSize: "0.88rem",
                backgroundColor: "var(--input-bg-color, var(--island-bg-color, #fff))",
                color: "inherit",
                outline: "none",
              }}
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Title Input */}
        <div>
          <label style={{ display: "block", fontWeight: 600, marginBottom: "0.35rem", fontSize: "0.85rem", color: "var(--text-primary-color, inherit)" }}>
            Custom Header Title (Optional)
          </label>
          <input
            type="text"
            placeholder={`${MONTHS[selectedMonth].toUpperCase()} ${selectedYear} • STUDY PLANNER`}
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            style={{
              width: "100%",
              padding: "0.45rem 0.75rem",
              borderRadius: "6px",
              border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.25)))",
              fontSize: "0.88rem",
              boxSizing: "border-box",
              backgroundColor: "var(--input-bg-color, rgba(128, 128, 128, 0.05))",
              color: "inherit",
              outline: "none",
            }}
          />
        </div>

        {/* Color Palette */}
        <div>
          <label style={{ display: "block", fontWeight: 600, marginBottom: "0.4rem", fontSize: "0.85rem", color: "var(--text-primary-color, inherit)" }}>
            Accent Color
          </label>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {ACCENT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setAccentColor(c.value)}
                style={{
                  width: "26px",
                  height: "26px",
                  borderRadius: "50%",
                  backgroundColor: c.value,
                  border: accentColor === c.value ? "2.5px solid var(--text-primary-color, #ffffff)" : "1px solid rgba(128, 128, 128, 0.3)",
                  cursor: "pointer",
                  outline: "none",
                  transform: accentColor === c.value ? "scale(1.15)" : "scale(1)",
                  transition: "transform 0.15s ease",
                }}
                title={c.name}
              />
            ))}
          </div>
        </div>

        {/* Layout Checkboxes */}
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", cursor: "pointer", color: "var(--text-primary-color, inherit)" }}>
            <input
              type="checkbox"
              checked={startOnMonday}
              onChange={(e) => setStartOnMonday(e.target.checked)}
            />
            Start week on Monday
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", cursor: "pointer", color: "var(--text-primary-color, inherit)" }}>
            <input
              type="checkbox"
              checked={includeTodo}
              onChange={(e) => setIncludeTodo(e.target.checked)}
            />
            Include "Exams & Deadlines" checklist section
          </label>
          <label style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontSize: "0.85rem", cursor: "pointer", color: "var(--text-primary-color, inherit)" }}>
            <input
              type="checkbox"
              checked={includeNotes}
              onChange={(e) => setIncludeNotes(e.target.checked)}
            />
            Include "Study Notes & Formulas" lined section
          </label>
        </div>

        {/* Footer Actions */}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "0.5rem" }}>
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "0.45rem 1rem",
              borderRadius: "6px",
              border: "1px solid var(--dialog-border-color, var(--default-border-color, rgba(128, 128, 128, 0.25)))",
              background: "transparent",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 500,
              color: "inherit",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleInsert}
            style={{
              padding: "0.45rem 1.25rem",
              borderRadius: "6px",
              border: "none",
              background: "var(--color-primary, #6965db)",
              color: "#ffffff",
              cursor: "pointer",
              fontSize: "0.85rem",
              fontWeight: 500,
            }}
          >
            Insert Calendar
          </button>
        </div>
      </div>
    </Dialog>
  );
};
