"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { ContributorSession } from "@/lib/types";

const STORAGE_KEY = "bountylatch_contributor_session_v1";

interface SessionCtxValue {
  session: ContributorSession | null;
  signIn: (next: ContributorSession) => void;
  signOut: () => void;
}

const SessionCtx = createContext<SessionCtxValue>({
  session: null,
  signIn: () => {},
  signOut: () => {},
});

export function ContributorSessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [session, setSession] = useState<ContributorSession | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as ContributorSession;
        if (parsed?.address) setSession(parsed);
      }
    } catch {}
  }, []);

  const signIn = (next: ContributorSession) => {
    setSession(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {}
  };

  const signOut = () => {
    setSession(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {}
  };

  return (
    <SessionCtx.Provider value={{ session, signIn, signOut }}>
      {children}
    </SessionCtx.Provider>
  );
}

export function useContributorSession() {
  return useContext(SessionCtx);
}
