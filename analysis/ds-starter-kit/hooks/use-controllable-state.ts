import { useCallback, useRef, useState } from "react";

/**
 * State a component can own or hand to its parent — the `value` / `defaultValue` /
 * `onValueChange` pattern of shadcn and Base UI. Controlled when `value` is defined; otherwise it
 * keeps its own state, starting from `defaultValue`. `onChange` fires in both modes.
 *
 *   const [expanded, setExpanded] = useControllableState({
 *     value: props.expanded,
 *     defaultValue: props.defaultExpanded ?? [],
 *     onChange: props.onExpandedChange,
 *   });
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value?: T;
  defaultValue: T;
  onChange?: (value: T) => void;
}) {
  const [own, setOwn] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : own;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const currentRef = useRef(current);
  currentRef.current = current;

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const resolved =
        typeof next === "function" ? (next as (prev: T) => T)(currentRef.current) : next;
      if (Object.is(resolved, currentRef.current)) return;
      currentRef.current = resolved; // a second functional update in the same tick builds on this one
      if (!controlled) setOwn(resolved);
      onChangeRef.current?.(resolved);
    },
    [controlled],
  );

  return [current, set] as const;
}
