/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import {
  CheckCircledIcon,
  Cross2Icon,
  ExclamationTriangleIcon,
  InfoCircledIcon,
} from "@radix-ui/react-icons";
import { compose, on, send, type ClientSendEventData } from "@triplex/bridge/host";
import { useTelemetry } from "@triplex/ux";
import { useEffect, useRef } from "react";
import { IconButton } from "../ds/button";
import { cn } from "../ds/cn";
import { Pressable } from "../ds/pressable";
import { ScrollContainer } from "../ds/scroll-container";
import {
  type Diagnostic,
  useDiagnostics,
  useDiagnosticsCounts,
} from "../stores/diagnostics";
import { useScene } from "../stores/scene";
import { IDELink } from "../util/ide";

function getSeverityIcon(severity: Diagnostic["severity"]) {
  switch (severity) {
    case "error":
      return <span className="text-red-400">●</span>;
    case "warning":
      return <ExclamationTriangleIcon className="text-yellow-400" />;
    case "info":
      return <InfoCircledIcon className="text-blue-400" />;
    case "hint":
      return <CheckCircledIcon className="text-green-400" />;
  }
}

function getSeverityClass(severity: Diagnostic["severity"]) {
  switch (severity) {
    case "error":
      return "border-l-red-400";
    case "warning":
      return "border-l-yellow-400";
    case "info":
      return "border-l-blue-400";
    case "hint":
      return "border-l-green-400";
  }
}

function DiagnosticItem({
  diagnostic,
  isSelected,
  onSelect,
}: {
  diagnostic: Diagnostic;
  isSelected: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const telemetry = useTelemetry();
  const scene = useScene();

  useEffect(() => {
    if (isSelected && ref.current) {
      ref.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [isSelected]);

  useEffect(() => {
    if (isSelected && diagnostic.source && diagnostic.line && diagnostic.column) {
      scene.focus({
        column: diagnostic.column,
        line: diagnostic.line,
        parentPath: diagnostic.source,
        path: diagnostic.source,
      });

      scene.jumpTo({
        column: diagnostic.column,
        line: diagnostic.line,
        path: diagnostic.source,
      });

      telemetry.event("diagnosticspanel_item_focus_scene");
    }
  }, [isSelected, diagnostic, scene, telemetry]);

  return (
    <Pressable
      ref={ref}
      className={cn([
        "group relative flex cursor-default flex-col gap-1 border-l-2 px-3 py-2 text-left text-sm",
        getSeverityClass(diagnostic.severity),
        isSelected
          ? "bg-white/10"
          : "hover:bg-white/5 active:bg-white/10",
      ])}
      onPress={() => {
        onSelect();
        telemetry.event("diagnosticspanel_item_select");
      }}
      pressActionId="diagnosticspanel_item_select"
      testId="diagnostic-item"
    >
      <div className="flex items-center gap-1.5">
        {getSeverityIcon(diagnostic.severity)}
        <span className="font-medium text-neutral-300">
          {diagnostic.title}
        </span>
      </div>
      <div className="text-xs text-neutral-400">{diagnostic.subtitle}</div>

      {isSelected && (
        <div className="mt-1 flex flex-col gap-1">
          <div className="rounded bg-white/5 p-2">
            <pre className="text-xs text-neutral-300 whitespace-pre-wrap">
              {diagnostic.message}
            </pre>
          </div>

          {diagnostic.source && (
            <div className="flex items-center gap-2">
              <IDELink
                actionId="diagnosticspanel_jump_to_source"
                column={diagnostic.column || 1}
                line={diagnostic.line || 1}
                path={diagnostic.source}
              >
                Jump to source
              </IDELink>
              {diagnostic.line !== undefined && (
                <span className="text-xs text-neutral-500">
                  Line {diagnostic.line}
                  {diagnostic.column !== undefined && `, Col ${diagnostic.column}`}
                </span>
              )}
            </div>
          )}

          {diagnostic.stack && (
            <details className="text-xs">
              <summary className="cursor-default text-neutral-500 hover:text-neutral-400">
                Show stack trace
              </summary>
              <pre className="mt-1 max-h-24 overflow-auto rounded bg-white/5 p-2 text-neutral-500">
                {diagnostic.stack}
              </pre>
            </details>
          )}
        </div>
      )}

      <IconButton
        actionId="diagnosticspanel_item_dismiss"
        className="absolute right-1 top-1 opacity-0 group-hover:opacity-100"
        icon={Cross2Icon}
        label="Dismiss"
        onClick={(e) => {
          e.stopPropagation();
          useDiagnostics.getState().removeDiagnostic(diagnostic.id);
          telemetry.event("diagnosticspanel_item_dismiss");
        }}
        size="xs"
      />
    </Pressable>
  );
}

function DiagnosticsList({
  diagnostics,
  selectedId,
  onSelect,
}: {
  diagnostics: Diagnostic[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  const telemetry = useTelemetry();

  if (diagnostics.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center">
        <CheckCircledIcon className="h-8 w-8 text-green-400" />
        <div className="text-sm font-medium text-neutral-300">
          No issues detected
        </div>
        <div className="text-xs text-neutral-500">
          Your scene is running without errors or warnings.
        </div>
      </div>
    );
  }

  const errors = diagnostics.filter((d) => d.severity === "error");
  const warnings = diagnostics.filter((d) => d.severity === "warning");
  const infos = diagnostics.filter(
    (d) => d.severity === "info" || d.severity === "hint",
  );

  const renderGroup = (
    items: Diagnostic[],
    label: string,
    emptyMessage: string,
  ) => {
    if (items.length === 0) return null;

    return (
      <div key={label}>
        <div className="sticky top-0 z-10 flex items-center gap-1.5 border-b border-neutral-800 bg-neutral-900/95 px-3 py-1.5 text-xs font-medium text-neutral-400">
          {label}
          <span className="ml-auto rounded bg-white/5 px-1.5 py-0.5">
            {items.length}
          </span>
        </div>
        {items.map((diagnostic) => (
          <DiagnosticItem
            diagnostic={diagnostic}
            isSelected={selectedId === diagnostic.id}
            key={diagnostic.id}
            onSelect={() => {
              onSelect(diagnostic.id);
              telemetry.event("diagnosticspanel_group_select");
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <ScrollContainer>
      <div className="h-1" />
      {renderGroup(errors, "Errors", "No errors")}
      {renderGroup(warnings, "Warnings", "No warnings")}
      {renderGroup(infos, "Info", "No info")}
      <div className="h-1" />
    </ScrollContainer>
  );
}

function DiagnosticsBridge() {
  const addDiagnostic = useDiagnostics((store) => store.addDiagnostic);
  const removeDiagnostic = useDiagnostics((store) => store.removeDiagnostic);

  useEffect(() => {
    return compose([
      on("error", (e: ClientSendEventData["error"]) => {
        addDiagnostic({
          severity: e.type === "unrecoverable" ? "error" : "error",
          title: e.title,
          subtitle: e.subtitle,
          message: e.message,
          source: e.source,
          line: e.line,
          column: e.col,
          stack: e.stack,
          type: e.type,
        });
      }),
    ]);
  }, [addDiagnostic]);

  useEffect(() => {
    return compose([
      on("component-rendered", () => {
        const existingDiagnostics = useDiagnostics.getState().diagnostics;
        existingDiagnostics.forEach((d) => {
          if (d.type !== "unrecoverable") {
            removeDiagnostic(d.id);
          }
        });
      }),
    ]);
  }, [removeDiagnostic]);

  return null;
}

export function DiagnosticsPanel() {
  const diagnostics = useDiagnostics((store) => store.diagnostics);
  const selectedId = useDiagnostics((store) => store.selectedDiagnosticId);
  const isPanelOpen = useDiagnostics((store) => store.isPanelOpen);
  const closePanel = useDiagnostics((store) => store.closePanel);
  const clearAll = useDiagnostics((store) => store.clearAll);
  const selectDiagnostic = useDiagnostics((store) => store.selectDiagnostic);
  const telemetry = useTelemetry();
  const { errorCount, warningCount, infoCount, totalCount } =
    useDiagnosticsCounts();

  if (!isPanelOpen) {
    return <DiagnosticsBridge />;
  }

  return (
    <>
      <DiagnosticsBridge />
      <div className="pointer-events-auto fixed bottom-0 left-0 right-0 z-50 flex h-64 flex-col overflow-hidden border-t border-neutral-800 bg-neutral-900/[98%] shadow-2xl">
        <div className="flex items-center gap-2 border-b border-neutral-800 px-3 py-1.5">
          <div className="flex items-center gap-1.5 text-sm font-medium text-neutral-300">
            <ExclamationTriangleIcon />
            <span>Problems</span>
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {errorCount > 0 && (
              <span className="flex items-center gap-1 text-red-400">
                <span>●</span>
                {errorCount}
              </span>
            )}
            {warningCount > 0 && (
              <span className="flex items-center gap-1 text-yellow-400">
                <ExclamationTriangleIcon />
                {warningCount}
              </span>
            )}
            {infoCount > 0 && (
              <span className="flex items-center gap-1 text-blue-400">
                <InfoCircledIcon />
                {infoCount}
              </span>
            )}
          </div>

          <div className="ml-auto flex items-center gap-1">
            {totalCount > 0 && (
              <IconButton
                actionId="diagnosticspanel_clear_all"
                icon={Cross2Icon}
                label="Clear All"
                onClick={() => {
                  clearAll();
                  telemetry.event("diagnosticspanel_clear_all");
                }}
                size="xs"
              />
            )}
            <IconButton
              actionId="diagnosticspanel_close"
              icon={Cross2Icon}
              label="Close Panel"
              onClick={() => {
                closePanel();
                telemetry.event("diagnosticspanel_close");
              }}
              size="xs"
            />
          </div>
        </div>

        <DiagnosticsList
          diagnostics={diagnostics}
          selectedId={selectedId}
          onSelect={selectDiagnostic}
        />
      </div>
    </>
  );
}

export function DiagnosticsToggleButton() {
  const isPanelOpen = useDiagnostics((store) => store.isPanelOpen);
  const togglePanel = useDiagnostics((store) => store.togglePanel);
  const telemetry = useTelemetry();
  const { errorCount, warningCount } = useDiagnosticsCounts();

  const hasIssues = errorCount > 0 || warningCount > 0;

  return (
    <div className="relative">
      <IconButton
        actionId="diagnosticspanel_toggle"
        icon={ExclamationTriangleIcon}
        isSelected={isPanelOpen}
        label={
          hasIssues
            ? `${errorCount} error(s), ${warningCount} warning(s)`
            : "No problems"
        }
        onClick={() => {
          togglePanel();
          telemetry.event("diagnosticspanel_toggle");
        }}
        size="md"
      />
      {hasIssues && (
        <div className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-medium text-white">
          {errorCount > 0 ? errorCount : warningCount}
        </div>
      )}
    </div>
  );
}
