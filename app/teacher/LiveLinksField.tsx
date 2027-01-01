"use client";

import { useState } from "react";
import type { LiveMeetingLink } from "@/lib/lives";

export function LiveLinksField({
  initialLinks = [{ label: "", url: "" }],
}: {
  initialLinks?: LiveMeetingLink[];
}) {
  const [links, setLinks] = useState(
    initialLinks.length > 0 ? initialLinks : [{ label: "", url: "" }],
  );

  function updateLink(
    index: number,
    key: keyof LiveMeetingLink,
    value: string,
  ) {
    setLinks((current) =>
      current.map((link, linkIndex) =>
        linkIndex === index ? { ...link, [key]: value } : link,
      ),
    );
  }

  return (
    <fieldset className="grid gap-3 rounded-xl border border-line p-3">
      <legend className="px-1 text-sm font-extrabold">Meeting links</legend>
      {links.map((link, index) => (
        <div key={index} className="grid gap-2 rounded-lg border border-line p-3">
          <label className="label">
            Link label
            <input
              className="field"
              value={link.label}
              maxLength={60}
              placeholder="Zoom, YouTube, etc."
              onChange={(event) =>
                updateLink(index, "label", event.target.value)
              }
              required
            />
          </label>
          <label className="label">
            HTTPS link
            <input
              className="field"
              type="url"
              value={link.url}
              maxLength={2048}
              placeholder="https://…"
              onChange={(event) => updateLink(index, "url", event.target.value)}
              required
            />
          </label>
          {links.length > 1 && (
            <button
              type="button"
              className="btn-outline justify-self-start"
              onClick={() =>
                setLinks((current) =>
                  current.filter((_, linkIndex) => linkIndex !== index),
                )
              }
            >
              Remove link
            </button>
          )}
        </div>
      ))}
      {links.length < 10 && (
        <button
          type="button"
          className="btn-outline justify-self-start"
          onClick={() =>
            setLinks((current) => [...current, { label: "", url: "" }])
          }
        >
          Add another link
        </button>
      )}
      <input type="hidden" name="links" value={JSON.stringify(links)} />
    </fieldset>
  );
}
