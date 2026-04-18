/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import { create } from "zustand";
import { type JsxElementPositions } from "@triplex/server";

export interface SceneElementIdentifier {
  column: number;
  line: number;
  parentPath: string;
  path: string;
  astPath?: string;
  name?: string;
}

export interface SceneElementState {
  hidden: boolean;
  locked: boolean;
  selected: boolean;
}

function buildElementKey(element: SceneElementIdentifier): string {
  return `${element.path}:${element.line}:${element.column}:${element.parentPath}`;
}

function buildElementKeyFromParts(
  path: string,
  line: number,
  column: number,
  parentPath: string,
): string {
  return `${path}:${line}:${column}:${parentPath}`;
}

interface SceneElementStore {
  elements: Record<string, SceneElementState>;
  lastSelected: SceneElementIdentifier | null;
  visibleFilter: "all" | "visible" | "hidden";
  searchQuery: string;

  clearElementState(element: SceneElementIdentifier): void;
  clearSelection(): void;
  cleanupStaleElements(currentElements: JsxElementPositions[]): void;
  deselectElement(element: SceneElementIdentifier): void;
  getElementState(element: SceneElementIdentifier): SceneElementState;
  getSelectedElements(): SceneElementIdentifier[];
  hasHiddenElements(): boolean;
  hasLockedElements(): boolean;
  hasSelection(): boolean;
  isElementHidden(element: SceneElementIdentifier): boolean;
  isElementLocked(element: SceneElementIdentifier): boolean;
  isElementSelected(element: SceneElementIdentifier): boolean;
  selectElement(
    element: SceneElementIdentifier,
    mode: "replace" | "add" | "toggle" | "range",
    allElements?: JsxElementPositions[],
  ): void;
  setElementHidden(element: SceneElementIdentifier, hidden: boolean): void;
  setElementLocked(element: SceneElementIdentifier, locked: boolean): void;
  setSearchQuery(query: string): void;
  setVisibleFilter(filter: "all" | "visible" | "hidden"): void;
  toggleElementHidden(element: SceneElementIdentifier): void;
  toggleElementLocked(element: SceneElementIdentifier): void;
  toggleSelection(element: SceneElementIdentifier): void;

  toggleSelectedElementsHidden(): void;
  toggleSelectedElementsLocked(): void;
  hideSelectedElements(): void;
  showSelectedElements(): void;
  lockSelectedElements(): void;
  unlockSelectedElements(): void;
  deleteSelectedElements(
    deleteFn: (element: SceneElementIdentifier) => void,
  ): void;
  duplicateSelectedElements(
    duplicateFn: (element: SceneElementIdentifier) => void,
  ): void;
}

function flattenElements(
  elements: JsxElementPositions[],
): JsxElementPositions[] {
  const result: JsxElementPositions[] = [];
  for (const el of elements) {
    result.push(el);
    if (el.children.length > 0) {
      result.push(...flattenElements(el.children));
    }
  }
  return result;
}

export const useSceneElementState = create<SceneElementStore>((set, get) => ({
  elements: {},
  lastSelected: null,
  visibleFilter: "all",
  searchQuery: "",

  clearElementState(element: SceneElementIdentifier) {
    const key = buildElementKey(element);
    const { elements } = get();
    const nextElements = { ...elements };
    delete nextElements[key];
    set({ elements: nextElements });
  },

  clearSelection() {
    const { elements } = get();
    const nextElements: Record<string, SceneElementState> = {};

    for (const [key, state] of Object.entries(elements)) {
      nextElements[key] = { ...state, selected: false };
    }

    set({ elements: nextElements, lastSelected: null });
  },

  cleanupStaleElements(currentElements: JsxElementPositions[]) {
    const { elements } = get();
    const flatElements = flattenElements(currentElements);
    const currentKeys = new Set(
      flatElements.map((el) =>
        buildElementKeyFromParts(
          el.parentPath,
          el.line,
          el.column,
          el.parentPath,
        ),
      ),
    );

    const nextElements: Record<string, SceneElementState> = {};
    for (const [key, state] of Object.entries(elements)) {
      if (currentKeys.has(key)) {
        nextElements[key] = state;
      }
    }

    set({ elements: nextElements });
  },

  deselectElement(element: SceneElementIdentifier) {
    const key = buildElementKey(element);
    const { elements, lastSelected } = get();
    const nextElements = { ...elements };

    if (nextElements[key]) {
      nextElements[key] = { ...nextElements[key], selected: false };
    }

    const lastSelectedKey = lastSelected
      ? buildElementKey(lastSelected)
      : null;
    const newLastSelected = lastSelectedKey === key ? null : lastSelected;

    set({ elements: nextElements, lastSelected: newLastSelected });
  },

  getElementState(element: SceneElementIdentifier): SceneElementState {
    const key = buildElementKey(element);
    return (
      get().elements[key] || {
        hidden: false,
        locked: false,
        selected: false,
      }
    );
  },

  getSelectedElements(): SceneElementIdentifier[] {
    const { elements } = get();
    const selected: SceneElementIdentifier[] = [];

    for (const [key, state] of Object.entries(elements)) {
      if (state.selected) {
        const [path, line, column, ...parentPathParts] = key.split(":");
        const parentPath = parentPathParts.join(":");
        selected.push({
          column: Number(column),
          line: Number(line),
          parentPath,
          path,
        });
      }
    }

    return selected;
  },

  hasHiddenElements(): boolean {
    const { elements } = get();
    return Object.values(elements).some((state) => state.hidden);
  },

  hasLockedElements(): boolean {
    const { elements } = get();
    return Object.values(elements).some((state) => state.locked);
  },

  hasSelection(): boolean {
    const { elements } = get();
    return Object.values(elements).some((state) => state.selected);
  },

  isElementHidden(element: SceneElementIdentifier): boolean {
    return get().getElementState(element).hidden;
  },

  isElementLocked(element: SceneElementIdentifier): boolean {
    return get().getElementState(element).locked;
  },

  isElementSelected(element: SceneElementIdentifier): boolean {
    return get().getElementState(element).selected;
  },

  selectElement(
    element: SceneElementIdentifier,
    mode: "replace" | "add" | "toggle" | "range",
    allElements?: JsxElementPositions[],
  ) {
    const key = buildElementKey(element);
    const { elements, lastSelected } = get();

    if (mode === "replace") {
      const nextElements: Record<string, SceneElementState> = {};
      for (const [k, state] of Object.entries(elements)) {
        nextElements[k] = { ...state, selected: k === key };
      }
      if (!nextElements[key]) {
        nextElements[key] = { hidden: false, locked: false, selected: true };
      }
      set({ elements: nextElements, lastSelected: element });
    } else if (mode === "add") {
      const nextElements = { ...elements };
      nextElements[key] = {
        ...nextElements[key],
        hidden: nextElements[key]?.hidden || false,
        locked: nextElements[key]?.locked || false,
        selected: true,
      };
      set({ elements: nextElements, lastSelected: element });
    } else if (mode === "toggle") {
      const currentState = elements[key];
      const isCurrentlySelected = currentState?.selected || false;
      const nextElements = { ...elements };
      nextElements[key] = {
        ...nextElements[key],
        hidden: nextElements[key]?.hidden || false,
        locked: nextElements[key]?.locked || false,
        selected: !isCurrentlySelected,
      };
      set({
        elements: nextElements,
        lastSelected: !isCurrentlySelected ? element : lastSelected,
      });
    } else if (mode === "range" && allElements && lastSelected) {
      const flatElements = flattenElements(allElements);
      const lastIndex = flatElements.findIndex(
        (el) =>
          el.line === lastSelected.line &&
          el.column === lastSelected.column &&
          el.parentPath === lastSelected.parentPath,
      );
      const currentIndex = flatElements.findIndex(
        (el) =>
          el.line === element.line &&
          el.column === element.column &&
          el.parentPath === element.parentPath,
      );

      if (lastIndex !== -1 && currentIndex !== -1) {
        const start = Math.min(lastIndex, currentIndex);
        const end = Math.max(lastIndex, currentIndex);

        const nextElements = { ...elements };
        for (let i = start; i <= end; i++) {
          const el = flatElements[i];
          const elKey = buildElementKeyFromParts(
            el.parentPath,
            el.line,
            el.column,
            el.parentPath,
          );
          nextElements[elKey] = {
            ...nextElements[elKey],
            hidden: nextElements[elKey]?.hidden || false,
            locked: nextElements[elKey]?.locked || false,
            selected: true,
          };
        }
        set({ elements: nextElements });
      }
    }
  },

  setElementHidden(element: SceneElementIdentifier, hidden: boolean) {
    const key = buildElementKey(element);
    const { elements } = get();
    const nextElements = { ...elements };
    nextElements[key] = {
      ...nextElements[key],
      hidden,
      locked: nextElements[key]?.locked || false,
      selected: nextElements[key]?.selected || false,
    };
    set({ elements: nextElements });
  },

  setElementLocked(element: SceneElementIdentifier, locked: boolean) {
    const key = buildElementKey(element);
    const { elements } = get();
    const nextElements = { ...elements };
    nextElements[key] = {
      ...nextElements[key],
      hidden: nextElements[key]?.hidden || false,
      locked,
      selected: nextElements[key]?.selected || false,
    };
    set({ elements: nextElements });
  },

  setSearchQuery(query: string) {
    set({ searchQuery: query });
  },

  setVisibleFilter(filter: "all" | "visible" | "hidden") {
    set({ visibleFilter: filter });
  },

  toggleElementHidden(element: SceneElementIdentifier) {
    const currentState = get().getElementState(element);
    get().setElementHidden(element, !currentState.hidden);
  },

  toggleElementLocked(element: SceneElementIdentifier) {
    const currentState = get().getElementState(element);
    get().setElementLocked(element, !currentState.locked);
  },

  toggleSelection(element: SceneElementIdentifier) {
    get().selectElement(element, "toggle");
  },

  toggleSelectedElementsHidden() {
    const { elements } = get();
    const nextElements = { ...elements };
    const selectedElements = get().getSelectedElements();

    if (selectedElements.length === 0) return;

    const firstSelected = selectedElements[0];
    const firstKey = buildElementKey(firstSelected);
    const targetHidden = !elements[firstKey]?.hidden;

    for (const element of selectedElements) {
      const key = buildElementKey(element);
      nextElements[key] = {
        ...nextElements[key],
        hidden: targetHidden,
        locked: nextElements[key]?.locked || false,
        selected: true,
      };
    }

    set({ elements: nextElements });
  },

  toggleSelectedElementsLocked() {
    const { elements } = get();
    const nextElements = { ...elements };
    const selectedElements = get().getSelectedElements();

    if (selectedElements.length === 0) return;

    const firstSelected = selectedElements[0];
    const firstKey = buildElementKey(firstSelected);
    const targetLocked = !elements[firstKey]?.locked;

    for (const element of selectedElements) {
      const key = buildElementKey(element);
      nextElements[key] = {
        ...nextElements[key],
        hidden: nextElements[key]?.hidden || false,
        locked: targetLocked,
        selected: true,
      };
    }

    set({ elements: nextElements });
  },

  hideSelectedElements() {
    const { elements } = get();
    const nextElements = { ...elements };
    const selectedElements = get().getSelectedElements();

    for (const element of selectedElements) {
      const key = buildElementKey(element);
      nextElements[key] = {
        ...nextElements[key],
        hidden: true,
        locked: nextElements[key]?.locked || false,
        selected: true,
      };
    }

    set({ elements: nextElements });
  },

  showSelectedElements() {
    const { elements } = get();
    const nextElements = { ...elements };
    const selectedElements = get().getSelectedElements();

    for (const element of selectedElements) {
      const key = buildElementKey(element);
      nextElements[key] = {
        ...nextElements[key],
        hidden: false,
        locked: nextElements[key]?.locked || false,
        selected: true,
      };
    }

    set({ elements: nextElements });
  },

  lockSelectedElements() {
    const { elements } = get();
    const nextElements = { ...elements };
    const selectedElements = get().getSelectedElements();

    for (const element of selectedElements) {
      const key = buildElementKey(element);
      nextElements[key] = {
        ...nextElements[key],
        hidden: nextElements[key]?.hidden || false,
        locked: true,
        selected: true,
      };
    }

    set({ elements: nextElements });
  },

  unlockSelectedElements() {
    const { elements } = get();
    const nextElements = { ...elements };
    const selectedElements = get().getSelectedElements();

    for (const element of selectedElements) {
      const key = buildElementKey(element);
      nextElements[key] = {
        ...nextElements[key],
        hidden: nextElements[key]?.hidden || false,
        locked: false,
        selected: true,
      };
    }

    set({ elements: nextElements });
  },

  deleteSelectedElements(deleteFn: (element: SceneElementIdentifier) => void) {
    const selectedElements = get().getSelectedElements();
    for (const element of selectedElements) {
      deleteFn(element);
      get().clearElementState(element);
    }
    get().clearSelection();
  },

  duplicateSelectedElements(
    duplicateFn: (element: SceneElementIdentifier) => void,
  ) {
    const selectedElements = get().getSelectedElements();
    for (const element of selectedElements) {
      duplicateFn(element);
    }
  },
}));
