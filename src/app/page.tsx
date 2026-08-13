"use client";

import { useWallet } from "@/context/WalletContext";
import { OnboardingFlow } from "@/components/onboarding/OnboardingFlow";
import { UnlockScreen } from "@/components/onboarding/UnlockScreen";
import { Dashboard } from "@/components/Dashboard";

export default function Home() {
  const { status, accounts } = useWallet();

  if (status === "loading") {
    return <div className="flex flex-1 items-center justify-center text-sm text-ink-faint">Loading...</div>;
  }
  if (status === "no-wallet") {
    return <OnboardingFlow />;
  }
  if (status === "locked" || !accounts) {
    return <UnlockScreen />;
  }
  return <Dashboard accounts={accounts} />;
}
