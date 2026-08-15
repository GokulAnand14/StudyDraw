import {
  newElement,
  newTextElement,
  newLinearElement,
} from "@excalidraw/element";
import { randomId } from "@excalidraw/common";
import type { NonDeletedExcalidrawElement } from "@excalidraw/element/types";
import type { CalendarOptions } from "../../types/studydraw";

const MONTH_NAMES = [
  "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
  "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
];

const DAYS_MON = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const DAYS_SUN = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

export const generateStudyCalendarElements = (
  options: CalendarOptions,
  originX: number = 100,
  originY: number = 100
): NonDeletedExcalidrawElement[] => {
  const elements: NonDeletedExcalidrawElement[] = [];
  const groupId = `calendar_group_${randomId()}`;

  const {
    year,
    month,
    startOnMonday,
    includeTodoSection,
    includeNotesSection,
    accentColor = "#1971c2",
    title,
  } = options;

  const monthName = MONTH_NAMES[month] || "STUDY PLANNER";
  const calendarTitle = title || `${monthName} ${year} • STUDY PLANNER`;
  const dayNames = startOnMonday ? DAYS_MON : DAYS_SUN;

  // Layout metrics
  const cellWidth = 140;
  const cellHeight = 90;
  const headerHeight = 40;
  const titleHeight = 70;
  const padding = 20;

  const gridCols = 7;
  const gridWidth = gridCols * cellWidth;

  // Determine days in month and starting offset
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sun
  const totalDays = new Date(year, month + 1, 0).getDate();

  // Offset calculation
  let startOffset = firstDayOfMonth;
  if (startOnMonday) {
    startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  }

  const totalCells = startOffset + totalDays;
  const gridRows = Math.ceil(totalCells / 7);
  const gridHeight = gridRows * cellHeight;

  // Right sidebar metrics (Goals & Notes)
  const sidebarWidth = (includeTodoSection || includeNotesSection) ? 320 : 0;
  const totalWidth = gridWidth + (sidebarWidth > 0 ? sidebarWidth + 30 : 0) + (padding * 2);
  const totalHeight = titleHeight + headerHeight + gridHeight + (padding * 2);

  // 1. Outer Container Box
  const outerBox = newElement({
    type: "rectangle",
    x: originX,
    y: originY,
    width: totalWidth,
    height: totalHeight,
    strokeColor: "#212529",
    backgroundColor: "#f8f9fa",
    fillStyle: "solid",
    strokeWidth: 2,
    roughness: 1,
    roundness: { type: 3 },
    groupIds: [groupId],
  });
  elements.push(outerBox as NonDeletedExcalidrawElement);

  // 2. Title Banner
  const titleText = newTextElement({
    x: originX + padding + 10,
    y: originY + padding + 5,
    text: calendarTitle,
    fontSize: 24,
    fontFamily: 1,
    strokeColor: accentColor,
    groupIds: [groupId],
  });
  elements.push(titleText as NonDeletedExcalidrawElement);

  // Decorative header underline
  const titleLine = newLinearElement({
    type: "line",
    x: originX + padding,
    y: originY + padding + 48,
    width: gridWidth,
    height: 0,
    strokeColor: accentColor,
    strokeWidth: 2,
    roughness: 1,
    points: [[0, 0], [gridWidth, 0]] as any,
    groupIds: [groupId],
  });
  elements.push(titleLine as NonDeletedExcalidrawElement);

  // 3. Day of the Week Headers
  const headerStartY = originY + padding + titleHeight;
  dayNames.forEach((dayName, colIdx) => {
    const colX = originX + padding + (colIdx * cellWidth);
    
    // Day header box
    const isWeekend = startOnMonday ? colIdx >= 5 : (colIdx === 0 || colIdx === 6);
    const dayBox = newElement({
      type: "rectangle",
      x: colX,
      y: headerStartY,
      width: cellWidth,
      height: headerHeight,
      strokeColor: "#495057",
      backgroundColor: isWeekend ? "#e9ecef" : "#dee2e6",
      fillStyle: "solid",
      strokeWidth: 1,
      roughness: 1,
      roundness: { type: 2 },
      groupIds: [groupId],
    });
    elements.push(dayBox as NonDeletedExcalidrawElement);

    // Day header label
    const dayText = newTextElement({
      x: colX + (cellWidth / 2) - 20,
      y: headerStartY + 10,
      text: dayName,
      fontSize: 16,
      fontFamily: 1,
      strokeColor: isWeekend ? "#e03131" : "#1e1e1e",
      textAlign: "center",
      groupIds: [groupId],
    });
    elements.push(dayText as NonDeletedExcalidrawElement);
  });

  // 4. Calendar Grid Cells
  const calendarStartY = headerStartY + headerHeight;
  let currentDay = 1;

  for (let row = 0; row < gridRows; row++) {
    for (let col = 0; col < 7; col++) {
      const cellIndex = (row * 7) + col;
      const cellX = originX + padding + (col * cellWidth);
      const cellY = calendarStartY + (row * cellHeight);

      const isValidDay = cellIndex >= startOffset && currentDay <= totalDays;
      const isWeekend = startOnMonday ? col >= 5 : (col === 0 || col === 6);

      // Cell rectangle
      const cellBox = newElement({
        type: "rectangle",
        x: cellX,
        y: cellY,
        width: cellWidth,
        height: cellHeight,
        strokeColor: "#868e96",
        backgroundColor: isValidDay ? (isWeekend ? "#fff9db" : "#ffffff") : "#f1f3f5",
        fillStyle: "solid",
        strokeWidth: 1,
        roughness: 1,
        roundness: { type: 2 },
        groupIds: [groupId],
      });
      elements.push(cellBox as NonDeletedExcalidrawElement);

      if (isValidDay) {
        // Date number text
        const dateText = newTextElement({
          x: cellX + 8,
          y: cellY + 6,
          text: String(currentDay),
          fontSize: 14,
          fontFamily: 1,
          strokeColor: isWeekend ? "#c92a2a" : "#343a40",
          groupIds: [groupId],
        });
        elements.push(dateText as NonDeletedExcalidrawElement);

        currentDay++;
      }
    }
  }

  // 5. Right Sidebar (Student Goals, Habits, Deadlines)
  if (sidebarWidth > 0) {
    const sidebarX = originX + padding + gridWidth + 20;
    const sidebarY = originY + padding + titleHeight;
    const sidebarHeight = headerHeight + gridHeight;

    // Goals & Deadlines Checklist Section
    if (includeTodoSection) {
      const todoBoxHeight = includeNotesSection ? (sidebarHeight / 2) - 10 : sidebarHeight;
      
      const todoContainer = newElement({
        type: "rectangle",
        x: sidebarX,
        y: sidebarY,
        width: sidebarWidth,
        height: todoBoxHeight,
        strokeColor: "#2b8a3e",
        backgroundColor: "#ebfbee",
        fillStyle: "solid",
        strokeWidth: 1.5,
        roughness: 1,
        roundness: { type: 3 },
        groupIds: [groupId],
      });
      elements.push(todoContainer as NonDeletedExcalidrawElement);

      const todoTitle = newTextElement({
        x: sidebarX + 15,
        y: sidebarY + 12,
        text: "🎯 EXAMS & DEADLINES",
        fontSize: 16,
        fontFamily: 1,
        strokeColor: "#2b8a3e",
        groupIds: [groupId],
      });
      elements.push(todoTitle as NonDeletedExcalidrawElement);

      // Checklist checkboxes and placeholder lines
      const maxItems = Math.min(5, Math.floor((todoBoxHeight - 50) / 32));
      for (let i = 0; i < maxItems; i++) {
        const itemY = sidebarY + 45 + (i * 32);

        // Checkbox box
        const check = newElement({
          type: "rectangle",
          x: sidebarX + 16,
          y: itemY,
          width: 16,
          height: 16,
          strokeColor: "#2b8a3e",
          backgroundColor: "#ffffff",
          fillStyle: "solid",
          strokeWidth: 1.2,
          roughness: 1,
          roundness: { type: 2 },
          groupIds: [groupId],
        });
        elements.push(check as NonDeletedExcalidrawElement);

        // Underline for writing task
        const line = newLinearElement({
          type: "line",
          x: sidebarX + 42,
          y: itemY + 14,
          width: sidebarWidth - 60,
          height: 0,
          strokeColor: "#b2f2bb",
          strokeWidth: 1.2,
          roughness: 1,
          points: [[0, 0], [sidebarWidth - 60, 0]] as any,
          groupIds: [groupId],
        });
        elements.push(line as NonDeletedExcalidrawElement);
      }
    }

    // Study Notes & Formulas Section
    if (includeNotesSection) {
      const notesY = includeTodoSection ? sidebarY + (sidebarHeight / 2) + 10 : sidebarY;
      const notesHeight = includeTodoSection ? (sidebarHeight / 2) - 10 : sidebarHeight;

      const notesContainer = newElement({
        type: "rectangle",
        x: sidebarX,
        y: notesY,
        width: sidebarWidth,
        height: notesHeight,
        strokeColor: "#1971c2",
        backgroundColor: "#e7f5ff",
        fillStyle: "solid",
        strokeWidth: 1.5,
        roughness: 1,
        roundness: { type: 3 },
        groupIds: [groupId],
      });
      elements.push(notesContainer as NonDeletedExcalidrawElement);

      const notesTitle = newTextElement({
        x: sidebarX + 15,
        y: notesY + 12,
        text: "💡 STUDY NOTES & FORMULAS",
        fontSize: 16,
        fontFamily: 1,
        strokeColor: "#1971c2",
        groupIds: [groupId],
      });
      elements.push(notesTitle as NonDeletedExcalidrawElement);

      // Lined paper lines for note taking
      const maxLines = Math.min(6, Math.floor((notesHeight - 50) / 28));
      for (let i = 0; i < maxLines; i++) {
        const lineY = notesY + 45 + (i * 28);
        const line = newLinearElement({
          type: "line",
          x: sidebarX + 16,
          y: lineY,
          width: sidebarWidth - 32,
          height: 0,
          strokeColor: "#a5d8ff",
          strokeWidth: 1.2,
          roughness: 1,
          points: [[0, 0], [sidebarWidth - 32, 0]] as any,
          groupIds: [groupId],
        });
        elements.push(line as NonDeletedExcalidrawElement);
      }
    }
  }

  return elements;
};
