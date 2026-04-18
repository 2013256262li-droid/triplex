/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import {
  AngleIcon,
  CursorArrowIcon,
  MoveIcon,
  TransformIcon,
} from "@radix-ui/react-icons";
import { on, send, type Controls } from "@triplex/bridge/host";
import { LocalSpaceIcon, WorldSpaceIcon } from "@triplex/ux";
import { useEffect, useState, type ReactNode } from "react";
import { IconButton } from "../ds/button";
import { cn } from "../ds/cn";
import { Separator } from "../ds/separator";

type TransformMode = "none" | "translate" | "rotate" | "scale";
type SpaceMode = "local" | "world";

interface TransformModeInfo {
  id: TransformMode;
  label: string;
  icon: typeof CursorArrowIcon;
  accelerator?: string;
}

const transformModes: TransformModeInfo[] = [
  { id: "none", label: "Select", icon: CursorArrowIcon },
  { id: "translate", label: "Move (T)", icon: MoveIcon, accelerator: "T" },
  { id: "rotate", label: "Rotate (R)", icon: AngleIcon, accelerator: "R" },
  { id: "scale", label: "Scale (S)", icon: TransformIcon, accelerator: "S" },
];

function TransformModeButton({
  mode,
  isSelected,
  onClick,
}: {
  mode: TransformModeInfo;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <IconButton
      accelerator={mode.accelerator}
      actionId={`contextpanel_transform_${mode.id}`}
      color="inherit"
      icon={mode.icon}
      isSelected={isSelected}
      label={mode.label}
      onClick={onClick}
      size="sm"
    />
  );
}

function SpaceModeButton({
  isLocal,
  isSelected,
  onClick,
}: {
  isLocal: boolean;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <IconButton
      actionId={`contextpanel_space_${isLocal ? "local" : "world"}`}
      color="inherit"
      icon={isLocal ? LocalSpaceIcon : WorldSpaceIcon}
      isSelected={isSelected}
      label={isLocal ? "Local Space" : "World Space"}
      onClick={onClick}
      size="sm"
    />
  );
}

function StatusBadge({
  children,
  variant = "default",
}: {
  children: ReactNode;
  variant?: "default" | "selected" | "info";
}) {
  return (
    <span
      className={cn([
        "inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium",
        variant === "selected" && "bg-blue-500/20 text-blue-400",
        variant === "info" && "bg-neutral-700 text-neutral-300",
        variant === "default" && "bg-neutral-800 text-neutral-400",
      ])}
    >
      {children}
    </span>
  );
}

export function TransformControls() {
  const [controls, setControls] = useState<Controls>();
  const [transformMode, setTransformMode] = useState<TransformMode>("none");
  const [spaceMode, setSpaceMode] = useState<SpaceMode>("local");

  useEffect(() => {
    return on("set-extension-points", (data) => {
      if (data.area === "scene") {
        setControls(data.controls);
      }
    });
  }, []);

  useEffect(() => {
    return on("extension-point-triggered", (data) => {
      if (data.scope !== "scene") {
        return;
      }

      switch (data.id) {
        case "none":
        case "translate":
        case "rotate":
        case "scale":
          setTransformMode(data.id);
          break;
        case "transformlocal":
          setSpaceMode("local");
          break;
        case "transformworld":
          setSpaceMode("world");
          break;
      }
    });
  }, []);

  const triggerExtensionPoint = (id: string) => {
    switch (id) {
      case "none":
      case "translate":
      case "rotate":
      case "scale":
        setTransformMode(id);
        break;
      case "transformlocal":
        setSpaceMode("local");
        break;
      case "transformworld":
        setSpaceMode("world");
        break;
    }
    send("extension-point-triggered", { id, scope: "scene" });
  };

  if (!controls) {
    return null;
  }

  const hasTransformControls = controls.some(
    (c) => c.type === "button-group" && c.groupId === "transform_controls",
  );

  if (!hasTransformControls) {
    return null;
  }

  const currentModeLabel =
    transformModes.find((m) => m.id === transformMode)?.label || "Select";

  return (
    <div className="flex flex-col gap-2 px-3 py-2">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <StatusBadge variant="info">
            {currentModeLabel.replace(/ \([TRS]\)$/, "")}
          </StatusBadge>
          <StatusBadge variant="selected">
            {spaceMode === "local" ? "Local" : "World"}
          </StatusBadge>
        </div>
      </div>

      <div className="flex items-center gap-0.5">
        <div className="flex items-center gap-0.5 rounded-md bg-white/5 p-0.5">
          {transformModes.map((mode) => (
            <TransformModeButton
              isSelected={transformMode === mode.id}
              key={mode.id}
              mode={mode}
              onClick={() => triggerExtensionPoint(mode.id)}
            />
          ))}
        </div>

        <Separator />

        <div className="flex items-center gap-0.5 rounded-md bg-white/5 p-0.5">
          <SpaceModeButton
            isLocal
            isSelected={spaceMode === "local"}
            onClick={() => triggerExtensionPoint("transformlocal")}
          />
          <SpaceModeButton
            isLocal={false}
            isSelected={spaceMode === "world"}
            onClick={() => triggerExtensionPoint("transformworld")}
          />
        </div>
      </div>

      <div className="h-[1px] bg-neutral-800" />
    </div>
  );
}
