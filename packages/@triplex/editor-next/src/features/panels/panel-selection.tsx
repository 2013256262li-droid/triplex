/**
 * Copyright (c) 2022—present Michael Dougall. All rights reserved.
 *
 * This repository utilizes multiple licenses across different directories. To
 * see this files license find the nearest LICENSE file up the source tree.
 */
import { EraserIcon, ResetIcon } from "@radix-ui/react-icons";
import { send } from "@triplex/bridge/host";
import { cn } from "@triplex/lib";
import { PropInput } from "@triplex/ux/inputs";
import { useEffect, useReducer, type ReactNode } from "react";
import * as Accordion from "../../components/accordion";
import { IconButton } from "../../components/button";
import { useLazySubscription } from "../../hooks/ws";
import { useFilter } from "../../stores/filter-props";
import { sendVSCE } from "../../util/bridge";
import { useSceneSelected } from "../app-root/context";
import { type SceneSelected } from "../app-root/types";
import { propsByGroup } from "../element-props/group";
import { renderPropInputs } from "./inputs";
import { TransformControls } from "./transform-controls";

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

function TransformSectionHeader({
  title,
  onReset,
  hasValue,
}: {
  title: string;
  onReset?: () => void;
  hasValue?: boolean;
}) {
  return (
    <div className="flex items-center justify-between px-1.5 pt-2 pb-0.5">
      <span className="text-xs font-medium text-neutral-500 uppercase tracking-wider">
        {title}
      </span>
      {onReset && hasValue && (
        <IconButton
          actionId="selectionpanel_transform_reset"
          className="-my-1"
          icon={ResetIcon}
          label={`Reset ${title}`}
          onClick={onReset}
          spacing="thin"
        />
      )}
    </div>
  );
}

export function SelectionPanel() {
  const selected = useSceneSelected();

  return selected ? <SelectionPanelLoadable selected={selected} /> : null;
}

function LearnToUseCTA({ exportName }: { exportName: string }) {
  return (
    <div className="flex flex-col gap-2 px-4 py-3">
      <strong>Component Controls</strong>
      <span>
        {`Props declared on ${exportName} will appear here that can be temporarily
        set.`}
      </span>
      <a
        className="text-link focus-visible:outline-selected focus:outline-[transparent]"
        href="https://triplex.dev/docs/building-your-scene/scene/component-controls"
      >
        Learn how to use this feature.
      </a>
    </div>
  );
}

function NoPropsCTA() {
  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <span className="italic">This element has no props.</span>
      <span>
        Unexpected? Make sure to check the element is typed.{" "}
        <a
          className="text-link underline"
          href="https://triplex.dev/resources/check-element-types"
        >
          Learn more
        </a>
        .
      </span>
    </div>
  );
}

const TRANSFORM_PROPS = ["position", "rotation", "scale"];

function isDefaultValue(propName: string, value: unknown): boolean {
  if (!Array.isArray(value)) {
    return false;
  }
  if (propName === "scale") {
    return value.every((v) => v === 1);
  }
  return value.every((v) => v === 0);
}

function SelectionPanelLoadable({ selected }: { selected: SceneSelected }) {
  const filter = useFilter((state) => state.filter);
  const setFilter = useFilter((state) => state.set);
  const isPropsForComponent = "exportName" in selected;
  const formKey = isPropsForComponent
    ? `${selected.path}${selected.exportName}`
    : `${selected.path}${selected.column}${selected.line}`;
  const [resetKey, resetForm] = useReducer((val: number) => val + 1, 0);
  const props = useLazySubscription(
    isPropsForComponent
      ? "/scene/:path/:exportName/props"
      : selected.astPath
        ? "/scene/:path/object/:astPath"
        : "/scene/:path/object/:line/:column",
    selected,
  );
  const hasProps = !!props && props.props.length > 0;
  const groupsDef = useLazySubscription("/prop-groups-def");
  const groupedProps = propsByGroup(props?.props || [], {
    expandAll: isPropsForComponent,
    groupsDef,
  });

  const hasTransformProps =
    !isPropsForComponent &&
    props?.props.some((p) => TRANSFORM_PROPS.includes(p.name));

  useEffect(() => {
    if (isPropsForComponent) {
      return;
    }

    send("element-focused-props", {
      props: props?.props.map((props) => props.name) || [],
    });

    return () => {
      send("element-focused-props", { props: [] });
    };
  }, [isPropsForComponent, props?.props]);

  const resetTransform = (propName: string) => {
    const defaultValue =
      propName === "scale" ? [1, 1, 1] : [0, 0, 0];
    sendVSCE("element-set-prop", {
      ...selected,
      propName,
      propValue: defaultValue,
    });
  };

  const renderProp = (prop: typeof props.props[0]) => {
    if (
      !prop.name.toLowerCase().includes(filter?.toLowerCase() || "")
    ) {
      return null;
    }

    const fieldKey = isPropsForComponent
      ? `${prop.name}${selected.exportName}`
      : `${prop.name}${selected.column}${selected.line}`;

    const isTransformProp =
      !isPropsForComponent && TRANSFORM_PROPS.includes(prop.name);
    const value = "value" in prop ? prop.value : prop.defaultValue?.value;
    const hasValue =
      value !== undefined &&
      value !== null &&
      (isTransformProp ? !isDefaultValue(prop.name, value) : true);

    return (
      <div key={fieldKey}>
        {isTransformProp && (
          <TransformSectionHeader
            hasValue={hasValue}
            onReset={() => resetTransform(prop.name)}
            title={prop.name}
          />
        )}
        <PropInput
          onChange={(propValue) => {
            send("request-set-element-prop", {
              ...(isPropsForComponent
                ? {
                  astPath: selected.astPath,
                  column: -1,
                  line: -1,
                  path: selected.path,
                }
                : selected),
              propName: prop.name,
              propValue,
            });
          }}
          onConfirm={(propValue) => {
            if (isPropsForComponent) {
              return;
            }
            sendVSCE("element-set-prop", {
              ...selected,
              propName: prop.name,
              propValue,
            });
          }}
          path={
            isPropsForComponent ? selected.path : selected.parentPath
          }
          prop={prop}
        >
          {renderPropInputs}
        </PropInput>
      </div>
    );
  };

  return (
    <>
      {!isPropsForComponent && "name" in props && (
        <div className="flex items-center justify-between px-3 pt-2 pb-1.5">
          <div className="flex items-center gap-2 overflow-hidden">
            <span className="text-sm font-medium text-neutral-300 overflow-hidden text-ellipsis">
              {props.name}
            </span>
            {!isPropsForComponent && selected.line > 0 && selected.column > 0 && (
              <StatusBadge variant="selected">
                Ln {selected.line}, Col {selected.column}
              </StatusBadge>
            )}
          </div>
        </div>
      )}

      {hasTransformProps && <TransformControls />}

      {hasProps && (
        <div className="flex gap-1 p-1.5">
          <input
            className="text-input focus:border-selected bg-input border-input placeholder:text-input-placeholder h-[26px] w-full rounded-sm border px-[9px] focus:outline-none"
            onChange={(e) => {
              setFilter(e.currentTarget.value);
            }}
            onFocus={(e) => e.stopPropagation()}
            placeholder="Filter props..."
            value={filter}
          />
          {isPropsForComponent && (
            <IconButton
              actionId="contextpanel_provider_reset"
              icon={EraserIcon}
              label="Reset Component Props"
              onClick={() => {
                props.props.forEach((prop) => {
                  send("request-reset-prop", {
                    astPath: selected.astPath,
                    column: -1,
                    line: -1,
                    path: selected.path,
                    propName: prop.name,
                  });
                });
                resetForm();
              }}
            />
          )}
        </div>
      )}

      {!hasProps && isPropsForComponent && (
        <LearnToUseCTA exportName={selected.exportName} />
      )}

      {!hasProps && !isPropsForComponent && <NoPropsCTA />}

      <div className="flex flex-col px-1.5" key={`${resetKey}${formKey}`}>
        {groupedProps.map((group) => (
          <Accordion.Root
            defaultExpanded={group.defaultExpanded}
            key={group.name}
          >
            <Accordion.Trigger actionId="scenepanel_element_togglepropgroup">
              {group.name}
            </Accordion.Trigger>
            <Accordion.Content forcedExpanded={!!filter}>
              {group.props.map(renderProp)}
            </Accordion.Content>
          </Accordion.Root>
        ))}
      </div>
    </>
  );
}
