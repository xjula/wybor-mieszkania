import React, { useEffect, useRef, useState } from "react";
import { ArrowUpDown, Check, ChevronDown } from "lucide-react";

/**
 * Reusable custom-styled dropdown select for sorting.
 * Supports click-outside, Escape, and ArrowUp/ArrowDown keyboard navigation.
 *
 * @param {{
 *   label?: string,
 *   options: Array<[value: string, label: string]>,
 *   value: string,
 *   onChange: (value: string) => void,
 * }} props
 */
export function SortSelect({ label = "Sortuj", options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  const selectedIndex = Math.max(
    0,
    options.findIndex(([optVal]) => optVal === value),
  );
  const selectedLabel = options[selectedIndex]?.[1] ?? "";

  useEffect(() => {
    if (!open) return;
    function handlePointerDown(e) {
      if (rootRef.current && !rootRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    function handleKeyDown(e) {
      if (e.key === "Escape") {
        setOpen(false);
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        const next = options[(selectedIndex + 1) % options.length];
        if (next) onChange(next[0]);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        const prev =
          options[(selectedIndex - 1 + options.length) % options.length];
        if (prev) onChange(prev[0]);
      } else if (e.key === "Enter") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, options, selectedIndex, onChange]);

  return (
    <div className="sortdropdown" ref={rootRef}>
      <button
        type="button"
        className={open ? "sorttrigger open" : "sorttrigger"}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`${label}: ${selectedLabel}`}
        onClick={() => setOpen((v) => !v)}
      >
        <ArrowUpDown size={15} className="sorticon" aria-hidden="true" />
        <span className="sorttext">{selectedLabel}</span>
        <ChevronDown
          size={16}
          className={open ? "sortchevron open" : "sortchevron"}
          aria-hidden="true"
        />
      </button>

      {open && (
        <ul className="sortmenu" role="listbox" aria-label={label}>
          {options.map(([optValue, optLabel]) => {
            const active = optValue === value;
            return (
              <li key={optValue} role="option" aria-selected={active}>
                <button
                  type="button"
                  className={active ? "sortoption active" : "sortoption"}
                  onClick={() => {
                    onChange(optValue);
                    setOpen(false);
                  }}
                >
                  <span>{optLabel}</span>
                  {active && <Check size={15} aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
