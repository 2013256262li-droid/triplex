/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import { create } from "zustand";

export type DiagnosticSeverity = "error" | "warning" | "info" | "hint";

export interface Diagnostic {
  id: string;
  severity: DiagnosticSeverity;
  title: string;
  subtitle: string;
  message: string;
  source?: string;
  line?: number;
  column?: number;
  stack?: string;
  type?: "default" | "unrecoverable";
}

interface DiagnosticsState {
  diagnostics: Diagnostic[];
  selectedDiagnosticId: string | null;
  isPanelOpen: boolean;
  addDiagnostic: (diagnostic: Omit<Diagnostic, "id">) => void;
  removeDiagnostic: (id: string) => void;
  clearAll: () => void;
  clearBySource: (source: string) => void;
  selectDiagnostic: (id: string | null) => void;
  togglePanel: () => void;
  openPanel: () => void;
  closePanel: () => void;
}

const generateId = () => {
  return `diag_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const useDiagnostics = create<DiagnosticsState>((set) => ({
  diagnostics: [],
  selectedDiagnosticId: null,
  isPanelOpen: false,

  addDiagnostic: (diagnostic) => {
    const newDiagnostic: Diagnostic = {
      ...diagnostic,
      id: generateId(),
    };

    set((state) => {
      const existingIndex = state.diagnostics.findIndex(
        (d) =>
          d.message === diagnostic.message &&
          d.source === diagnostic.source &&
          d.line === diagnostic.line &&
          d.column === diagnostic.column,
      );

      if (existingIndex !== -1) {
        const updated = [...state.diagnostics];
        updated[existingIndex] = newDiagnostic;
        return {
          diagnostics: updated,
          selectedDiagnosticId:
            state.selectedDiagnosticId === state.diagnostics[existingIndex].id
              ? newDiagnostic.id
              : state.selectedDiagnosticId,
          isPanelOpen:
            diagnostic.severity === "error" ? true : state.isPanelOpen,
        };
      }

      return {
        diagnostics: [newDiagnostic, ...state.diagnostics],
        isPanelOpen: diagnostic.severity === "error" ? true : state.isPanelOpen,
      };
    });
  },

  removeDiagnostic: (id) => {
    set((state) => ({
      diagnostics: state.diagnostics.filter((d) => d.id !== id),
      selectedDiagnosticId:
        state.selectedDiagnosticId === id ? null : state.selectedDiagnosticId,
    }));
  },

  clearAll: () => {
    set({
      diagnostics: [],
      selectedDiagnosticId: null,
    });
  },

  clearBySource: (source: string) => {
    set((state) => {
      const remaining = state.diagnostics.filter(
        (d) =>
          d.source !== source ||
          d.type === "unrecoverable",
      );
      const remainingIds = remaining.map((d) => d.id);
      return {
        diagnostics: remaining,
        selectedDiagnosticId:
          state.selectedDiagnosticId &&
          !remainingIds.includes(state.selectedDiagnosticId)
            ? null
            : state.selectedDiagnosticId,
      };
    });
  },

  selectDiagnostic: (id) => {
    set({ selectedDiagnosticId: id });
  },

  togglePanel: () => {
    set((state) => ({ isPanelOpen: !state.isPanelOpen }));
  },

  openPanel: () => {
    set({ isPanelOpen: true });
  },

  closePanel: () => {
    set({ isPanelOpen: false });
  },
}));

export function useDiagnosticsCounts() {
  const diagnostics = useDiagnostics((state) => state.diagnostics);
  return {
    errorCount: diagnostics.filter((d) => d.severity === "error").length,
    warningCount: diagnostics.filter((d) => d.severity === "warning").length,
    infoCount: diagnostics.filter(
      (d) => d.severity === "info" || d.severity === "hint",
    ).length,
    totalCount: diagnostics.length,
  };
}
