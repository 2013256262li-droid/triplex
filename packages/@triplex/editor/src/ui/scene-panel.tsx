/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import {
  draggable,
  dropTargetForElements,
} from "@atlaskit/pragmatic-drag-and-drop/element/adapter";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CaretDownIcon,
  CaretRightIcon,
  CheckIcon,
  Crosshair1Icon,
  ExclamationTriangleIcon,
  ExitFullScreenIcon,
  ExitIcon,
  EyeClosedIcon,
  EyeOpenIcon,
  LockClosedIcon,
  LockOpen1Icon,
  Pencil2Icon,
  PlusIcon,
  TrashIcon,
} from "@radix-ui/react-icons";
import type { JsxElementPositions } from "@triplex/server";
import { useScreenView, useTelemetry } from "@triplex/ux";
import {
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  useTransition,
  type ChangeEventHandler,
} from "react";
import { ErrorBoundary as ReactErrorBoundary } from "react-error-boundary";
import { IconButton } from "../ds/button";
import { cn } from "../ds/cn";
import { Pressable } from "../ds/pressable";
import { ScrollContainer } from "../ds/scroll-container";
import { PanelSkeleton } from "../ds/skeleton";
import { useAssetsDrawer } from "../stores/assets-drawer";
import { useCanvasStage } from "../stores/canvas-stage";
import { useEditor } from "../stores/editor";
import { useScene } from "../stores/scene";
import { useSceneElementState } from "../stores/scene-element-state";
import { useSceneState } from "../stores/scene-state";
import {
  attachInstruction,
  extractInstruction,
  type Instruction,
  type InstructionType,
} from "../util/dnd-hitbox";
import { IDELink } from "../util/ide";
import { useLazySubscription } from "../util/ws";
import { ElementActionProvider, RenderActions } from "./ecosystem/elements";
import { ErrorBoundary } from "./error-boundary";
import { StringInput } from "./string-input";

export function ScenePanel() {
  const { exportName, path } = useEditor();
  useScreenView("scene", "Panel");

  return (
    <div
      className="pointer-events-auto relative w-full flex-grow overflow-hidden rounded-[inherit] border border-neutral-800 bg-neutral-900/[97%]"
      data-testid="scene-panel"
    >
      <ErrorBoundary keys={[path, exportName]}>
        <SceneContents />
      </ErrorBoundary>
    </div>
  );
}

const blockAll: InstructionType[] = [
  "make-child",
  "move-after",
  "move-before",
  "reparent",
];

function ComponentHeading() {
  const telemetry = useTelemetry();
  const { exportName, newComponent, path, set } = useEditor();
  const setFrame = useCanvasStage((store) => store.setFrame);
  const frame = useCanvasStage((store) => store.frame);
  const scene = useLazySubscription("/scene/:path/:exportName", {
    exportName,
    path,
  });

  const onChangeComponentHandler: ChangeEventHandler<HTMLSelectElement> = (
    e,
  ) => {
    const nextValue = e.target.value;

    switch (nextValue) {
      case "new-component": {
        newComponent();
        telemetry.event("scenepanel_component_new");
        break;
      }

      default: {
        telemetry.event("scenepanel_component_open");
        set({
          encodedProps: "",
          exportName: nextValue,
          path,
        });
      }
    }
  };

  return (
    <h2 className="flex flex-row items-center pl-1 pr-4 pt-3 text-sm font-medium text-neutral-300">
      <label className="relative -my-0.5 mr-auto flex items-center gap-1.5 overflow-hidden rounded py-0.5 pl-2 pr-1 outline-1 outline-offset-1 outline-blue-400 focus-within:outline hover:bg-white/5 active:bg-white/10">
        <span
          className="overflow-hidden text-ellipsis rounded"
          data-testid="scene-panel-heading"
        >
          {scene?.name}
        </span>

        <CaretDownIcon className="flex-shrink-0" />

        <select
          className="absolute inset-0 text-sm opacity-0 [color-scheme:dark] [width:-moz-available]"
          data-testid="component-select-input"
          onChange={onChangeComponentHandler}
          value={exportName}
        >
          {scene?.exports.map((exp) => (
            <option key={exp.exportName} value={exp.exportName}>
              {exp.name}
            </option>
          ))}
          <option value="new-component">New Component...</option>
        </select>
      </label>

      <div className="-my-1 -mr-2 ml-1 flex items-center">
        {frame === "expanded" && (
          <IconButton
            actionId="scenepanel_frame_collapse"
            icon={ExitFullScreenIcon}
            label="Collapse To Frame"
            onClick={() => setFrame("intrinsic")}
          />
        )}
        {!scene?.matchesFilesGlob && (
          <IconButton
            actionId="scenepanel_docs_outsideproject"
            className="text-orange-400"
            icon={ExclamationTriangleIcon}
            label="Warning: This component is outside of your declared project files. Click to learn more."
            onClick={() =>
              window.triplex.openLink(
                "https://triplex.dev/docs/supporting/component-outside-of-project-files?meta=" +
                  encodeURIComponent(
                    JSON.stringify({
                      files: window.triplex.env.config.files.map((file) =>
                        file.replace(window.triplex.env.config.cwd, ".."),
                      ),
                      path: scene?.path.replace(
                        window.triplex.env.config.cwd,
                        "..",
                      ),
                    }),
                  ),
              )
            }
          />
        )}
      </div>
    </h2>
  );
}

function AssetsDrawerButton() {
  const show = useAssetsDrawer((store) => () => store.show());

  return (
    <IconButton
      actionId="scenepanel_project_assetsdrawer"
      icon={PlusIcon}
      label="Add Element"
      onClick={show}
      testId="open-assets-drawer"
    />
  );
}

function BatchActionsBar() {
  const { target } = useEditor();
      scene = useScene();
        const {
        ElementState,
      clearSelection,
      dElements,
      on,
      edElements,
    lockSelectedElements,
      ctedElements,
        ctedElementsHidden,
        ctedElementsLocked,
        ctedElements,
        ElementState();
      
    lectedElements = getSelectedElements();
  const selec tedCount = selectedElements.length;







  if (!hasSelection() || selectedCount === 0) {
    return null;
  }

  const handleDelete = () => {
    selectedElements.forEach((element) => {
      fetch(
        `http://localhost:${
          window.triplex.env.ports.server
        }/scene/${encodeURIComponent(element.parentPath)}/object/${
          element.line
        }/${element.column}/delete`,
        { method: "POST" },
      );
      scene.deleteComponent({
        column: element.column,
        line: element.line,
        path: element.parentPath,
      });
      clearElementState({
        column: element.column,
        line: element.line,
        parentPath: element.parentPath,
        path: element.parentPath,
      });
    });
    clearSelection();
    scene.blur();
  };

  const handleDuplicate = async () => {
    let lastNewPos: { column: number; line: number } | null = null;
  let lastParentPath: string | null = null;

    for (const element of selectedElements) {
      const response = await fetch(
        `http://localhost:${
          window.triplex.env.ports.server
        }/scene/${encodeURIComponent(element.path)}/object/${element.line}/${
          element.column
        }/duplicate`,
        { method: "POST" },
      );

      const pos = await response.json();
      if (pos && pos.column !== undefined && pos.line !== undefined) {
        lastNewPos = pos;
        lastParentPath = element.parentPath;
      }
    }

    if (lastNewPos && lastParentPath) {
      const focusedObject = {
        column: lastNewPos.column,
        line: lastNewPos.line,
        parentPath: lastParentPath,
        path: lastParentPath,
      };
      scene.focus(focusedObject);
    }
  };

  return (
    <div className="flex items-center gap-1 px-3 py-1.5 border-b border-neutral-800 bg-neutral-900/50">
      <span className="text-xs text-neutral-400 mr-2">
        {selectedCount} selected
      </span>

      <IconButton
        actionId="scenepanel_batch_show"
        icon={EyeOpenIcon}
        label="Show Selected"
        onClick={showSelectedElements}
        size="xs"
      />
      <IconButton
        actionId="scenepanel_batch_hide"
        icon={EyeClosedIcon}
        label="Hide Selected"
        onClick={hideSelectedElements}
        size="xs"
      />
      <IconButton
        actionId="scenepanel_batch_togglevisibility"
        icon={EyeOpenIcon}
        label="Toggle Visibility"
        onClick= {toggleSelectedElementsHidden}
        s ize="xs"
      />

      <div className="w-px h-4 bg-neutral-700 mx-1" />

      <IconButton
        actionId="scenepanel_batch_lock"
        icon={LockClosedIcon}
        label="Lock Selected"
        onClick={lockSelectedElements}
        size="xs"
      />
      <IconButton
        actionId="scenepanel_batch_unlock"
        icon={LockOpen1Icon}
        label="Unlock Selected"
        onClick={unlockSelectedElements}
        size="xs"
      />
      <IconButton
        actionId="scenepanel_batch_togglelock"
        icon={LockOpen1Icon}
        label="Toggle Lock"
        onClick={toggleSelectedElementsLocked}
        size="xs"
      />

      <div className="w-px h-4 bg-neutral-700 mx-1" />

      <IconButton
        actionId="scenepanel_batch_duplicate"
        icon={PlusIcon}
        label="Duplicate Selected"
        onClick={handleDuplicate}
        size="xs"
      />
      <IconButton
        actionId="scenepanel_batch_delete"
        icon={TrashIcon}
        label="Delete Selected"
        onClick={handleDelete}
        size="xs"
        className="text-red-400 hover:text-red-300"
      />

      <div className="flex-1" />

      <IconButton
        actionId="scenepanel_batch_clear"
        icon={Crosshair1Icon}
        label="Clear Selection"
        onClick={clearSelection}
        size="xs"
      />
    </div>
  );
}

function VisibilityFilterButton() {
  const visibleFilter = useSceneElementState((store) => store.visibleFilter);
  const setVisibleFilter = useSceneElementState((store) => store.setVisibleFilter);

  const nextFilter = () => {
    switch (visibleFilter) {
      case "all":
        return "visible";
      case "visible":
        return "hidden";
      case "hidden":
        return "all";
    }
  };

  const getLabel = () => {
    switch (visibleFilter) {
      case "all":
        return "Filter: All Elements";
      case "visible":
        return "Filter: Visible Only";
      case "hidden":
        return "Filter: Hidden Only";
    }
  };

  return (
    <IconButton
      actionId="scenepanel_filter_visibility"
      icon={
        visibleFilter === "all"
          ? EyeOpenIcon
          : visibleFilter === "visible"
            ? EyeOpenIcon
            : EyeClosedIcon
      }
      isSelected={visibleFilter !== "all"}
      label={getLabel()}
      onClick={() => setVisibleFilter(nextFilter())}
      size="sm"
    />
  );
}

    function matchesTextFilterForSelection(
      filter: string | undefined,
      element: JsxElementPositions,
    ): boolean {
      if (!filter) return true;

      const lowerFilter = filter.toLowerCase();
      if (element.name.toLowerCase().includes(lowerFilter)) {
        return true;
      }

      return element.children.some((child) =>
        matchesTextFilterForSelection(filter, child),
      );
    }

  function SelectAllButton({
    textFilter,
    currentSceneElements,
  }: {
    textFilter: string | undefined;
    currentSceneElements: JsxElementPositions[];
  }) {
    const {
      clearSelection,
      getSelectedElements,
      selectElement,
      visibleFilter,
      getElementState,
    } = useSceneElementState();
    const { focus: setEditorFocus } = useEditor();
    const scene = useScene();

    const allElements = useMemo(() => {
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

      return flattenElements(currentSceneElements);
    }, [currentSceneElements]);

    const visibleElements = useMemo(() => {
      return allElements.filter((element) => {
        if (visibleFilter === "all") return true;

        const state = getElementState({
          column: element.column,
          line: element.line,
          parentPath: element.parentPath,
          path: element.parentPath,
        });

        if (visibleFilter === "visible") return !state.hidden;
        if (visibleFilter === "hidden") return state.hidden;

        return true;
      });
    }, [allElements, visibleFilter, getElementState]);

    const filteredElements = useMemo(() => {
      return visibleElements.filter((element) =>
        matchesTextFilterForSelection(textFilter, element),
      );
    }, [visibleElements, textFilter]);

    const selectedElements = getSelectedElements();
    const selectedFilteredCount = selectedElements.filter((sel) =>
      filteredElements.some(
        (el) =>
          el.column === sel.column &&
          el.line === sel.line &&
          el.parentPath === sel.parentPath,
      ),
    ).length;

    const allFilteredSelected =
      filteredElements.length > 0 && selectedFilteredCount === filteredElements.length;
    const someFilteredSelected = selectedFilteredCount > 0;

    const handleSelectAll = () => {
      if (allFilteredSelected) {
        for (const element of filteredElements) {
          const identifier = {
            column: element.column,
            line: element.line,
            parentPath: element.parentPath,
            path: element.parentPath,
          };
          const { deselectElement } = useSceneElementState.getState();
          deselectElement(identifier);
        }
        scene.blur();
      } else {
        for (const element of filteredElements) {
          const identifier = {
            column: element.column,
            line: element.line,
            parentPath: element.parentPath,
            path: element.parentPath,
          };
          const { selectElement: select } = useSceneElementState.getState();
          select(identifier, "add");
        }
        if (filteredElements.length > 0) {
          const lastElement = filteredElements[filteredElements.length - 1];
          const focusedObject = {
            column: lastElement.column,
            line: lastElement.line,
            parentPath: lastElement.parentPath,
            path: lastElement.parentPath,
          };
          setEditorFocus(focusedObject);
          scene.focus(focusedObject);
        }
      }
    };

    if (filteredElements.length === 0) {
      return null;
    }

    return (
      <IconButton
        actionId="scenepanel_select_all"
        icon={CheckIcon}
        isSelected={allFilteredSelected ? true : someFilteredSelected ? "partial" : false}
        label={
          allFilteredSelected
            ? "Deselect All Visible Elements"
            : "Select All Visible Elements"
        }
        onClick={handleSelectAll}
        size="sm"
      />
    );
  }

  function SceneContents() {
    const { enteredComponent, exitComponent, exportName, path, redo, undo } =
      useEditor();
    const [filter, setFilter] = useState<string | undefined>();
    const clearSelection = useSceneElementState((store) => store.clearSelection);
    const cleanupStaleElements = useSceneElementState(
      (store) => store.cleanupStaleElements,
    );
    const scene = useLazySubscription("/scene/:path/:exportName", {
      exportName,
      path,
    });

    useEffect(() => {
      clearSelection();
    }, [path, exportName, clearSelection]);

    useEffect(() => {
      if (scene) {
        cleanupStaleElements(scene.sceneObjects);
      }
    }, [scene, cleanupStaleElements]);

    return (
      <div className="flex h-full flex-shrink flex-col">
        {import.meta.env.VITE_TRIPLEX_ENV === "test" && (
          <div className="flex p-1">
            <>
              <IconButton
                actionId="(UNSAFE_SKIP)"
                icon={ArrowLeftIcon}
                label="Undo"
                onClick={undo}
              />
              <IconButton
                actionId="(UNSAFE_SKIP)"
                icon={ArrowRightIcon}
                label="Redo"
                onClick={redo}
              />
            </>
          </div>
        )}

        <Suspense fallback={<PanelSkeleton />}>
          <ComponentHeading />

          <div className="-mt-0.5 mb-2.5 px-3">
            <IDELink
              actionId="scenepanel_component_source"
              column={1}
              line={1}
              path={path}
            >
              View source
            </IDELink>
          </div>

          <div className="h-[1px] flex-shrink-0 bg-neutral-800" />

          <div className="flex py-2 pl-3 pr-2">
            <StringInput
              actionId="scenepanel_element_filter"
              label="Filter elements..."
              name="filter-elements"
              onChange={setFilter}
            />
            <div className="w-1 flex-shrink-0" />
            {scene && (
              <SelectAllButton
                textFilter={filter}
                currentSceneElements={scene.sceneObjects}
              />
            )}
            <div className="w-1 flex-shrink-0" />
            <VisibilityFilterButton />
            <div className="w-1 flex-shrink-0" />
            {enteredComponent && (
              <IconButton
                actionId="scenepanel_component_exit"
                className="-scale-x-100"
                icon={ExitIcon}
                label="Exit Selection"
                onClick={exitComponent}
              />
            )}
            <LiveEditPropsButton />
            <AssetsDrawerButton />
          </div>

          <BatchActionsBar />

          <ScrollContainer>
            <ReactErrorBoundary
              fallbackRender={(e) => (
                <div
                  className="bg-red-500/10 py-1 text-center text-xs italic text-red-400"
                  title={e.error.message}
                >
                  Error loading elements
                </div>
              )}
              resetKeys={[path, exportName]}
            >
              <ElementActionProvider>
                <JsxElements
                  exportName={exportName}
                  filter={filter}
                  level={1}
                  path={path}
                />
              </ElementActionProvider>
            </ReactErrorBoundary>

            <div className="h-1" />
          </ScrollContainer>
        </Suspense>
      </div>
    );
  }

  function LiveEditPropsButton() {
    const { blur, focus } = useScene();
    const { exportName, path, target } = useEditor();
    const hasState = useSceneState((store) => store.hasState(path + exportName));
    const isSelected = target?.column === -1 && target?.line === -1;

    return (
      <IconButton
        actionId={
          isSelected
            ? "scene_component_controls_close"
            : "scene_component_controls_open"
        }
        icon={Pencil2Icon}
        isSelected={isSelected || (hasState ? "partial" : false)}
        label={
          isSelected ? "Close Component Controls" : "Open Component Controls"
        }
        onClick={() => {
          if (isSelected) {
            blur();
          } else {
            focus({ column: -1, line: -1, parentPath: "", path });
          }
        }}
      />
    );
  }

  function matchesFilter(
    filter: string | undefined,
    element: JsxElementPositions,
  ) {
    if (!filter || element.name.toLowerCase().includes(filter.toLowerCase())) {
      return "exact";
    }

    const childMatches = element.children.some((child) =>
      matchesFilter(filter, child),
    );

    if (childMatches) {
      return "child";
    }

    return false;
  }

  function JsxElements({
    exportName,
    filter = "",
    level,
    path,
  }: {
    exportName: string;
    filter?: string;
    level: number;
  path: string;
}) {
  const scene = useLazySubscription("/scene/:path/:exportName", {
    exportName,
    path,
  });

  const visibleFilter = useSceneElementState((store) => store.visibleFilter);
  const { getElementState } = useSceneElementState();

  function filterByVisibility(element: JsxElementPositions): boolean {
    if (visibleFilter === "all") return true;

    const state = getElementState({
      column: element.column,
      line: element.line,
      parentPath: element.parentPath,
      path: element.parentPath,
    });

    if (visibleFilter === "visible") return !state.hidden;
    if (visibleFilter === "hidden") return state.hidden;

    return true;
  }

  function anyChildMatchesVisibility(
    elements: JsxElementPositions[],
  ): boolean {
    return elements.some((element) => {
      const selfMatches = filterByVisibility(element);
      const childMatches = anyChildMatchesVisibility(element.children);
      return selfMatches || childMatches;
    });
  }

  function anyDescendantMatchesTextFilter(
    element: JsxElementPositions,
  ): boolean {
    if (matchesFilter(filter, element)) {
      return true;
    }
    return element.children.some((child) =>
      anyDescendantMatchesTextFilter(child),
    );
  }

  if (!scene) {
    return null;
  }

  return (
    <>
      {scene.sceneObjects.map((element) => {
        const matchesTextFilter = anyDescendantMatchesTextFilter(element);
        const matchesVisibilityFilter =
          filterByVisibility(element) ||
          anyChildMatchesVisibility(element.children);

        if (!matchesTextFilter || !matchesVisibilityFilter) {
          return null;
        }

        return (
          <JsxElementButton
            element={element}
            exportName={exportName}
            filter={filter}
            key={element.name + element.column + element.line}
            level={level}
          />
        );
      })}
    </>
  );
}

function SelectionCheckbox({
  element,
  onClick,
}: {
  element: JsxElementPositions;
  onClick: (e: React.MouseEvent) => void;
}) {
  const { isElementSelected } = useSceneElementState();
  const isSelected = isElementSelected({
    column: element.column,
    line: element.line,
    parentPath: element.parentPath,
    path: element.parentPath,
  });

  return (
    <div
      onClick={onClick}
      className="w-4 h-4 flex items-center justify-center cursor-pointer hover:bg-white/10 rounded"
    >
      <div
        className={cn([
          "w-3 h-3 border rounded-sm transition-colors flex items-center justify-center",
          isSelected
            ? "bg-blue-500 border-blue-400"
            : "border-neutral-600 hover:border-neutral-400",
        ])}
      >
        {isSelected && (
          <CheckIcon className="w-2.5 h-2.5 text-white" />
        )}
      </div>
    </div>
  );
}

function VisibilityToggle({ element }: { element: JsxElementPositions }) {
  const { getElementState, toggleElementHidden } = useSceneElementState();
  const state = getElementState({
    column: element.column,
    line: element.line,
    parentPath: element.parentPath,
    path: element.parentPath,
  });

  return (
    <IconButton
      actionId="scenepanel_element_togglevisibility"
      icon={state.hidden ? EyeClosedIcon : EyeOpenIcon}
      label={state.hidden ? "Show Element" : "Hide Element"}
      onClick={(e) => {
        e.stopPropagation();
        toggleElementHidden({
          column: element.column,
          line: element.line,
          parentPath: element.parentPath,
          path: element.parentPath,
        });
      }}
      size="xs"
      className={state.hidden ? "text-neutral-500" : "text-neutral-400"}
    />
  );
}

function LockToggle({ element }: { element: JsxElementPositions }) {
  const { getElementState, toggleElementLocked } = useSceneElementState();
  const state = getElementState({
    column: element.column,
    line: element.line,
    parentPath: element.parentPath,
    path: element.parentPath,
  });

  return (
    <IconButton
      actionId="scenepanel_element_togglelock"
      icon={state.locked ? LockClosedIcon : LockOpen1Icon}
      label={state.locked ? "Unlock Element" : "Lock Element"}
      onClick={(e) => {
        e.stopPropagation();
        toggleElementLocked({
          column: element.column,
          line: element.line,
          parentPath: element.parentPath,
          path: element.parentPath,
        });
      }}
      size="xs"
      className={state.locked ? "text-amber-400" : "text-neutral-400"}
    />
  );
}

function JsxElementButton({
  element,
  exportName,
  filter,
  level,
}: {
  element: JsxElementPositions;
  exportName: string;
  filter?: string;
  level: number;
}) {
  const scene = useScene();
  const { move, target } = useEditor();
  const {
    clearElementState,
    clearSelection,
    getElementState,
    getSelectedElements,
    isElementSelected,
    lastSelected,
    selectElement,
    visibleFilter,
  } = useSceneElementState();

  const singleSelected =
    !!target &&
    target.column === element.column &&
    target.line === element.line &&
    target.parentPath === element.parentPath;

  const multiSelected = isElementSelected({
    column: element.column,
    line: element.line,
    parentPath: element.parentPath,
    path: element.parentPath,
  });

  const elementState = getElementState({
    column: element.column,
    line: element.line,
    parentPath: element.parentPath,
    path: element.parentPath,
  });

  const showExpander =
    element.type === "custom" && element.exportName && element.path;
  const [isUserExpanded, setIsExpanded] = useState(false);
  const [, startTransition] = useTransition();
  const show = useAssetsDrawer((store) => store.show);
  const ref = useRef<HTMLDivElement>(null);
  const match = matchesFilter(filter, element);
  const [dragState, setDragState] = useState<false | Instruction>(false);
  const isExpanded = isUserExpanded || !!filter;

  interface DragData {
    column: number;
    exportName: string;
    level: number;
    line: number;
    parentPath: string;
  }

  useEffect(() => {
    if (singleSelected) {
      ref.current?.scrollIntoView({ block: "nearest" });
    }
  }, [singleSelected]);

  const handleSelection = (e: React.MouseEvent, mode: "click" | "checkbox") => {
    const elementIdentifier = {
      column: element.column,
      line: element.line,
      parentPath: element.parentPath,
      path: element.parentPath,
    };

    const isToggleMode =
      mode === "checkbox" || e.ctrlKey || e.metaKey;
    const isShiftMode = e.shiftKey && lastSelected;

    if (isToggleMode) {
      e.stopPropagation();
      const wasSelected = isElementSelected(elementIdentifier);
      selectElement(elementIdentifier, "toggle");
      const isNowSelected = !wasSelected;

      if (isNowSelected) {
        scene.focus({
          column: element.column,
          line: element.line,
          parentPath: element.parentPath,
          path: "path" in element ? element.path || "" : "",
        });
      } else {
        const selectedElements = getSelectedElements();
        if (selectedElements.length > 0) {
          const lastSelectedEl = selectedElements[selectedElements.length - 1];
          scene.focus({
            column: lastSelectedEl.column,
            line: lastSelectedEl.line,
            parentPath: lastSelectedEl.parentPath,
            path: lastSelectedEl.path,
          });
        } else {
          scene.blur();
        }
      }
    } else if (isShiftMode) {
      e.stopPropagation();
      selectElement(elementIdentifier, "add");
      scene.focus({
        column: element.column,
        line: element.line,
        parentPath: element.parentPath,
        path: "path" in element ? element.path || "" : "",
      });
    } else {
      const selectedCount = getSelectedElements().length;
      if (selectedCount > 1 && !multiSelected) {
        clearSelection();
      }
      selectElement(elementIdentifier, "replace");
      scene.focus({
        column: element.column,
        line: element.line,
        parentPath: element.parentPath,
        path: "path" in element ? element.path || "" : "",
      });
    }
  };

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    return dropTargetForElements({
      canDrop: (args) => {
        return args.source.element !== ref.current;
      },
      element: ref.current,
      getData: (args) => {
        const dragData = args.source.data as unknown as DragData;
        const isWithinSameComponent =
          dragData.parentPath === element.parentPath &&
          dragData.exportName === exportName;

        let block: InstructionType[] | undefined = undefined;

        if (!isWithinSameComponent) {
          block = blockAll;
        }

        return attachInstruction(
          {},
          {
            block,
            currentLevel: level,
            element: args.element,
            indentPerLevel: 13,
            input: args.input,
            mode: "standard",
          },
        );
      },
      onDrag: (args) => {
        const instruction = extractInstruction(args.self.data);
        if (instruction) {
          setDragState(instruction);
        }
      },
      onDragLeave: () => setDragState(false),
      onDrop: (args) => {
        const instruction = extractInstruction(args.self.data);
        const dragData = args.source.data as unknown as DragData;

        if (instruction && !instruction.blocked) {
          move(
            dragData.parentPath,
            {
              column: dragData.column,
              line: dragData.line,
            },
            {
              column: element.column,
              line: element.line,
            },
            instruction.type,
          );
        }

        setDragState(false);
      },
    });
  }, [element, exportName, level, move]);

  useEffect(() => {
    if (!ref.current) {
      return;
    }

    return draggable({
      element: ref.current,
      getInitialData: () => ({
        column: element.column,
        exportName,
        level,
        line: element.line,
        parentPath: element.parentPath,
      }),
    });
  }, [element.column, element.line, element.parentPath, exportName, level]);

  return (
    <div data-testid={`SceneElement(${element.name})`}>
      <Suspense>
        <Pressable
          className={cn([
            match === false && "hidden",
            match === "child" && "opacity-50",
            elementState.hidden && "opacity-40",
            multiSelected || singleSelected
              ? "border-l-blue-400 bg-white/5 text-blue-400"
              : "text-neutral-400 hover:bg-white/5 active:bg-white/10",
            "group relative flex cursor-default items-center gap-1 border-l-2 border-transparent px-3 py-1.5 text-left text-sm -outline-offset-1",
          ])}
          doublePressActionId="scenepanel_component_open"
          onDoublePress={() => {
            if (element.type === "custom" && element.path && element.exportName) {
              scene.navigateTo({
                encodedProps: "",
                exportName: element.exportName,
                path: element.path,
              });
            }
          }}
          onMouseDown={(e) => handleSelection(e, "click")}
          pressActionId="scenepanel_element_focus"
          ref={ref}
          style={{ paddingLeft: level === 1 ? 13 : level * 13 }}
          testId="scene-element"
          title={element.name}
        >
          {dragState && (
            <div
              className={cn([
                dragState.blocked
                  ? "border-red-400 outline-red-400"
                  : "border-blue-400 outline-blue-400",
                dragState.type === "make-child" && "outline",
                dragState.type === "move-before" && "border-t-2",
                dragState.type === "move-after" && "border-b-2",
                "absolute -bottom-0.5 -left-0.5 right-0 top-0 outline-2 -outline-offset-2",
              ])}
            />
          )}

          <SelectionCheckbox
            element={element}
            onClick={(e) => handleSelection(e, "checkbox")}
          />

          {showExpander ? (
            <IconButton
              actionId={
                isExpanded
                  ? "scenepanel_element_collapse"
                  : "scenepanel_element_expand"
              }
              className="-my-1"
              color="inherit"
              icon={isExpanded ? CaretDownIcon : CaretRightIcon}
              label={isExpanded ? "Hide Child Elements" : "View Child Elements"}
              onClick={() => {
                startTransition(() => {
                  setIsExpanded((prev) => !prev);
                });
              }}
              size="sm"
              testId="expand"
            />
          ) : (
            <span className="w-[15px] flex-shrink-0" />
          )}

          <span className="overflow-hidden text-ellipsis whitespace-nowrap pr-0.5 flex-1">
            {element.name}
          </span>

          <div
            className={cn([
              "flex-shrink-0",
              multiSelected || singleSelected
                ? "opacity-100"
                : "absolute opacity-0",
              "-my-1 -mr-0.5 ml-auto flex items-center focus-within:static focus-within:opacity-100 group-hover:static group-hover:opacity-100",
            ])}
          >
            <VisibilityToggle element={element} />
            <LockToggle element={element} />
            <RenderActions {...element} />
            <IconButton
              actionId="scenepanel_element_delete"
              color="inherit"
              icon={TrashIcon}
              label="Delete"
              onClick={() => {
                fetch(
                  `http://localhost:${
                    window.triplex.env.ports.server
                  }/scene/${encodeURIComponent(element.parentPath)}/object/${
                    element.line
                  }/${element.column}/delete`,
                  { method: "POST" },
                );
                scene.deleteComponent({
                  column: element.column,
                  line: element.line,
                  path: element.parentPath,
                });
                clearElementState({
                  column: element.column,
                  line: element.line,
                  parentPath: element.parentPath,
                  path: element.parentPath,
                });
                if (
                  target &&
                  target.column === element.column &&
                  target.line === element.line &&
                  target.parentPath === element.parentPath
                ) {
                  scene.blur();
                }
              }}
              size="sm"
              testId="delete"
            />
            <IconButton
              actionId="scenepanel_element_jumpto"
              color="inherit"
              icon={Crosshair1Icon}
              label="Jump To Element"
              onClick={() =>
                scene.jumpTo({
                  column: element.column,
                  line: element.line,
                  path: element.parentPath,
                })
              }
              size="sm"
              testId="jump-to"
            />
            <IconButton
              actionId="scenepanel_project_assetsdrawer"
              color="inherit"
              icon={PlusIcon}
              label="Add Child Element"
              onClick={() =>
                show({
                  column: element.column,
                  exportName,
                  line: element.line,
                  path: element.parentPath,
                })
              }
              size="sm"
              testId="add"
            />
          </div>
        </Pressable>

        {isExpanded && showExpander && element.path && (
          <ReactErrorBoundary
            fallbackRender={(e) => (
              <div
                className="bg-red-500/10 py-1 text-center text-xs italic text-red-400"
                title={e.error.message}
              >
                Error loading elements
              </div>
            )}
            resetKeys={[element.path, element.exportName]}
          >
            <JsxElements
              exportName={element.exportName}
              filter={filter}
              level={level + 1}
              path={element.path}
            />
          </ReactErrorBoundary>
        )}
      </Suspense>

      {element.children.map((child) => (
        <JsxElementButton
          element={child}
          exportName={exportName}
          filter={filter}
          key={child.name + child.column + child.line}
          level={level + 1}
        />
      ))}
    </div>
  );
}
