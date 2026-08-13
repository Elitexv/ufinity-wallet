"use client";

const ICONS: Record<string, React.ReactNode> = {
  Assets: (
    <path d="M3 7a2 2 0 0 1 2-2h13a1 1 0 0 1 1 1v2H5m-2-1v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2H6a1 1 0 0 0-1 1v1m14 5h-3a1.5 1.5 0 0 0 0 3h3" />
  ),
  Swap: <path d="M7 3v14m0 0-3-3m3 3 3-3M17 21V7m0 0 3 3m-3-3-3 3" />,
  Send: <path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z" />,
  Browser: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
    </>
  ),
};

export function BottomNav({
  tabs,
  active,
  onChange,
}: {
  tabs: string[];
  active: string;
  onChange: (tab: string) => void;
}) {
  return (
    <nav className="sticky bottom-0 z-40 border-t border-border bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-md">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => onChange(tab)}
            className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-xs transition-colors ${
              active === tab ? "text-accent" : "text-ink-faint hover:text-ink-muted"
            }`}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {ICONS[tab]}
            </svg>
            {tab}
          </button>
        ))}
      </div>
    </nav>
  );
}
