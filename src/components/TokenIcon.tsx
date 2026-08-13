"use client";

import { useState } from "react";

export function TokenIcon({ symbol, logoURI, size = 32 }: { symbol: string; logoURI?: string | null; size?: number }) {
  const [failed, setFailed] = useState(false);

  if (logoURI && !failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoURI}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-full bg-surface-2 object-cover"
        style={{ width: size, height: size }}
        onError={() => setFailed(true)}
      />
    );
  }

  const hue = hashHue(symbol);
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full text-xs font-semibold text-black"
      style={{ width: size, height: size, backgroundColor: `hsl(${hue} 70% 60%)` }}
    >
      {symbol.slice(0, 1)}
    </div>
  );
}

function hashHue(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  return hash % 360;
}
