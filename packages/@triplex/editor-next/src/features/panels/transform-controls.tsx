/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import {
    AngleIcon,
    AllSidesIcon,
    BoxIcon,
    CameraIcon,
    CursorArrowIcon,
    ExitIcon,
    GridIcon,
    HeightIcon,
    MoonIcon,
    MoveIcon,
    SizeIcon,
    SunIcon,
    TransformIcon,
} from "@radix-ui/react-icons";
import {
    on,
    send,
    type ButtonGroupControl as ButtonGroupControlType,
    type Controls,
    type ToggleButtonControl,
} from "@triplex/bridge/host";
import { cn } from "@triplex/lib";
import {
    ButtonGroupControl,
    LocalSpaceIcon,
    ToggleButtonControl,
    WorldSpaceIcon,
} from "@triplex/ux";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import { IconButton } from "../../components/button";
import { Surface } from "../../components/surface";

const TRANSFORM_MODE_MAP: Record<string, string> = {
    none: "Select",
    translate: "Move",
    rotate: "Rotate",
    scale: "Scale",
};

const SPACE_MODE_MAP: Record<string, string> = {
    transformlocal: "Local",
    transformworld: "World",
};

function StatusBadge({
    children,
    variant = "default",
}: {
    children: ReactNode;
    variant?: "default" | "selected" | "info" | "warning";
}) {
    return (
        <span
            className={cn([
                "inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium",
                variant === "selected" && "bg-blue-500/20 text-blue-400",
                variant === "info" && "bg-neutral-700 text-neutral-300",
                variant === "warning" && "bg-orange-500/20 text-orange-400",
                variant === "default" && "bg-neutral-800 text-neutral-400",
            ])}
        >
            {children}
        </span>
    );
}

const icons: Record<string, ComponentType<{ className?: string }>> = {
    "all-sides": AllSidesIcon,
    angle: AngleIcon,
    camera: CameraIcon,
    cursor: CursorArrowIcon,
    exit: ExitIcon,
    grid: GridIcon,
    "grid-perspective": () => (
        <div
            style={{
                transform: "perspective(30px) rotateX(45deg)",
                width: 16,
            }}
        >
            <GridIcon />
        </div>
    ),
    height: HeightIcon,
    local: LocalSpaceIcon,
    moon: MoonIcon,
    move: MoveIcon,
    size: SizeIcon,
    sun: SunIcon,
    transform: TransformIcon,
    world: WorldSpaceIcon,
};

function getIconForButton(
    buttonId: string,
    iconName?: string,
): ComponentType<{ className?: string }> {
    if (iconName && icons[iconName]) {
        return icons[iconName];
    }
    switch (buttonId) {
        case "none":
            return CursorArrowIcon;
        case "translate":
            return MoveIcon;
        case "rotate":
            return AngleIcon;
        case "scale":
            return TransformIcon;
        case "transformlocal":
            return WorldSpaceIcon;
        case "transformworld":
            return LocalSpaceIcon;
        default:
            return BoxIcon;
    }
}

export function TransformControls() {
    const [controls, setControls] = useState<Controls>();
    const [transformMode, setTransformMode] = useState<string>("none");
    const [spaceMode, setSpaceMode] = useState<string>("transformlocal");

    useEffect(() => {
        return on("set-extension-points", (data) => {
            if (data.area === "scene") {
                setControls(data.controls);
            }
        });
    }, []);

    useEffect(() => {
        return on("extension-point-triggered", (data) => {
            if (data.scope === "scene") {
                if (TRANSFORM_MODE_MAP[data.id]) {
                    setTransformMode(data.id);
                } else if (SPACE_MODE_MAP[data.id]) {
                    setSpaceMode(data.id);
                }
            }
        });
    }, []);

    if (!controls) {
        return null;
    }

    const transformControls = controls.find(
        (c): c is ButtonGroupControlType =>
            c.type === "button-group" && c.groupId === "transform_controls",
    );
    const spaceControls = controls.find(
        (c): c is ToggleButtonControl =>
            c.type === "toggle-button" && c.groupId === "transform_space",
    );

    if (!transformControls && !spaceControls) {
        return null;
    }

    return (
        <div className="flex flex-col gap-2 px-3 py-2">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <StatusBadge variant="selected">
                        {TRANSFORM_MODE_MAP[transformMode] || transformMode}
                    </StatusBadge>
                    <StatusBadge variant="info">
                        {SPACE_MODE_MAP[spaceMode] || spaceMode}
                    </StatusBadge>
                </div>
            </div>

            <div className="flex items-center gap-1">
                {transformControls && (
                    <Surface bg="transparent" className="p-0" direction="horizontal">
                        <ButtonGroupControl
                            control={transformControls}
                            scope="scene"
                        >
                            {({ accelerator, icon, id, isSelected, label, onClick }) => {
                                const Icon = getIconForButton(id, icon);
                                return (
                                    <IconButton
                                        accelerator={accelerator}
                                        actionId={`selectionpanel_transform_${id}`}
                                        icon={Icon}
                                        isSelected={isSelected}
                                        label={label}
                                        onClick={(e) => {
                                            setTransformMode(id);
                                            onClick(e);
                                        }}
                                    />
                                );
                            }}
                        </ButtonGroupControl>
                    </Surface>
                )}

                {transformControls && spaceControls && (
                    <div className="mx-1 h-5 w-px bg-neutral-700" />
                )}

                {spaceControls && (
                    <Surface bg="transparent" className="p-0" direction="horizontal">
                        <ToggleButtonControl
                            control={spaceControls}
                            scope="scene"
                        >
                            {({ accelerator, icon, id, label, onClick }) => {
                                const Icon = getIconForButton(id, icon);
                                const isSelected = spaceMode === id;
                                return (
                                    <IconButton
                                        accelerator={accelerator}
                                        actionId={`selectionpanel_space_${id}`}
                                        icon={Icon}
                                        isSelected={isSelected}
                                        label={label}
                                        onClick={(e) => {
                                            setSpaceMode(id);
                                            onClick(e);
                                        }}
                                    />
                                );
                            }}
                        </ToggleButtonControl>
                    </Surface>
                )}
            </div>
        </div>
    );
}
