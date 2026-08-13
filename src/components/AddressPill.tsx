"use client";

import { useState } from "react";

export function AddressPill({ address }: { address: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <button
      onClick={copy}
      className="w-full truncate rounded-lg bg-surface-2 px-3 py-2 text-left font-mono text-xs text-ink-muted hover:text-ink"
      title={address}
    >
      {address}
      <span className="ml-2 text-ink-faint">{copied ? "copied!" : "click to copy"}</span>
    </button>
  );
}
