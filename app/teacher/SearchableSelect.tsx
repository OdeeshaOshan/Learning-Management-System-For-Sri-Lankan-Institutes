"use client";

import { useState } from "react";

export type SearchableOption = {
  value: string;
  label: string;
  searchText?: string;
  disabled?: boolean;
};

export function SearchableSelect({
  name,
  label,
  searchPlaceholder,
  options,
  defaultValue = "",
  multiple = false,
  required = false,
}: {
  name: string;
  label: string;
  searchPlaceholder: string;
  options: SearchableOption[];
  defaultValue?: string;
  multiple?: boolean;
  placeholder?: string;
  required?: boolean;
}) {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLowerCase();
  const matches = (option: SearchableOption) =>
    `${option.label} ${option.searchText ?? ""}`
      .toLowerCase()
      .includes(normalizedQuery);

  return (
    <fieldset className="grid min-w-0 gap-2 rounded-xl border border-line p-3">
      <legend className="px-1 text-sm font-extrabold">{label}</legend>
      <input
        type="search"
        className="field"
        aria-label={searchPlaceholder}
        placeholder={searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
      <div className="max-h-52 overflow-y-auto">
        {options.map((option) => (
          <label
            key={option.value}
            className={`${
              matches(option) ? "flex" : "hidden"
            } min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-sm font-normal hover:bg-soft`}
          >
            <input
              type={multiple ? "checkbox" : "radio"}
              name={name}
              value={option.value}
              defaultChecked={option.value === defaultValue}
              disabled={option.disabled}
              required={!multiple && required}
              className="size-5 shrink-0 accent-accent"
            />
            {option.label}
          </label>
        ))}
        {!options.some(matches) && (
          <p className="p-2 text-sm font-normal text-muted">No matches.</p>
        )}
      </div>
    </fieldset>
  );
}
