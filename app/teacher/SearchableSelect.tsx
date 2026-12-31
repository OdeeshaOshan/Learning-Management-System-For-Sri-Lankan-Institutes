"use client";

import { useState } from "react";

export type SearchableOption = {
  value: string;
  label: string;
  searchText?: string;
  disabled?: boolean;
};

type SearchableSelectProps = {
  name: string;
  label: string;
  placeholder: string;
  searchPlaceholder: string;
  options: SearchableOption[];
  defaultValue?: string;
  required?: boolean;
  disabled?: boolean;
};

export function SearchableSelect({
  name,
  label,
  placeholder,
  searchPlaceholder,
  options,
  defaultValue = "",
  required = false,
  disabled = false,
}: SearchableSelectProps) {
  const [query, setQuery] = useState("");
  const [selectedValue, setSelectedValue] = useState(defaultValue);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const matchingOptions = options.filter((option) =>
    `${option.label} ${option.searchText ?? ""}`
      .toLocaleLowerCase()
      .includes(normalizedQuery),
  );
  const selectedOption = options.find((option) => option.value === selectedValue);
  const visibleOptions =
    selectedOption && !matchingOptions.some((option) => option.value === selectedValue)
      ? [selectedOption, ...matchingOptions]
      : matchingOptions;

  return (
    <span className="grid gap-1">
      <input
        type="search"
        aria-label={searchPlaceholder}
        placeholder={searchPlaceholder}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        disabled={disabled}
        className="min-h-10 rounded-lg border border-[#cdd6c9] px-3 text-sm text-ink"
      />
      <select
        name={name}
        aria-label={label}
        value={selectedValue}
        required={required}
        disabled={disabled}
        onChange={(event) => setSelectedValue(event.target.value)}
        className="min-h-10 rounded-lg border border-[#cdd6c9] bg-white px-3 text-ink"
      >
        <option value="" disabled={required}>{placeholder}</option>
        {visibleOptions.map((option) => (
          <option key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </option>
        ))}
        {visibleOptions.length === 0 && (
          <option value="" disabled>No matching options</option>
        )}
      </select>
    </span>
  );
}
