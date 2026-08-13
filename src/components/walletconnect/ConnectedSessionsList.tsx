"use client";

import { useWalletConnect } from "@/context/WalletConnectContext";
import { Card } from "@/components/ui/Card";

export function ConnectedSessionsList() {
  const { sessions, disconnectSession } = useWalletConnect();

  if (sessions.length === 0) return null;

  return (
    <Card>
      <h2 className="text-sm font-medium text-ink-muted mb-3">Connected apps</h2>
      <div className="flex flex-col divide-y divide-border">
        {sessions.map((s) => (
          <div key={s.topic} className="flex items-center gap-3 py-2.5">
            {s.peer.metadata.icons[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={s.peer.metadata.icons[0]} alt="" className="h-8 w-8 rounded-lg" />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface-2 text-sm">🔗</div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-ink">{s.peer.metadata.name || "Unknown app"}</p>
              <p className="truncate text-xs text-ink-faint">{s.peer.metadata.url}</p>
            </div>
            <button
              onClick={() => disconnectSession(s.topic)}
              className="text-xs text-danger hover:opacity-80"
            >
              Disconnect
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}
