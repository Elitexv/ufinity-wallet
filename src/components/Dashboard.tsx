"use client";

import { useState } from "react";
import type { DerivedAccounts } from "@/lib/wallet/hd";
import { AssetsTab } from "@/components/AssetsTab";
import { SwapTab } from "@/components/SwapTab";
import { SendTab } from "@/components/SendTab";
import { BrowserTab } from "@/components/BrowserTab";
import { SettingsTab } from "@/components/SettingsTab";
import { BottomNav } from "@/components/BottomNav";
import { SessionProposalModal } from "@/components/walletconnect/SessionProposalModal";
import { SessionRequestModal } from "@/components/walletconnect/SessionRequestModal";

const TABS = ["Assets", "Swap", "Send", "Browser"] as const;
type Tab = (typeof TABS)[number];

export function Dashboard({ accounts }: { accounts: DerivedAccounts }) {
  const [tab, setTab] = useState<Tab>("Assets");
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-4 py-3.5">
          {showSettings ? (
            <>
              <button
                onClick={() => setShowSettings(false)}
                className="flex items-center gap-1 text-sm text-ink-muted hover:text-ink"
              >
                <BackIcon /> Back
              </button>
              <h1 className="text-sm font-semibold">Settings</h1>
              <span className="w-12" />
            </>
          ) : (
            <>
              <h1 className="text-lg font-semibold">Ufinity Wallet</h1>
              <button
                onClick={() => setShowSettings(true)}
                aria-label="Settings"
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface hover:text-ink"
              >
                <GearIcon />
              </button>
            </>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-md flex-1 px-4 py-6">
        {showSettings ? (
          <SettingsTab />
        ) : (
          <>
            {tab === "Assets" && <AssetsTab accounts={accounts} />}
            {tab === "Swap" && <SwapTab accounts={accounts} />}
            {tab === "Send" && <SendTab accounts={accounts} />}
            {tab === "Browser" && <BrowserTab />}
          </>
        )}
      </main>

      {!showSettings && <BottomNav tabs={[...TABS]} active={tab} onChange={(t) => setTab(t as Tab)} />}

      <SessionProposalModal />
      <SessionRequestModal />
    </div>
  );
}

function GearIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
    </svg>
  );
}

function BackIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
