/**
 * @file src/frontend/providers/DeletionGuardProvider.tsx
 * @purpose Global state provider for the destructive-operation arm/disarm pipeline.
 * Owns a silent countdown entirely divorced from the notification channel.
 */

import React, { createContext, useContext, useState, useEffect, useRef } from "react";

interface DeletionGuardContextType {
  isDeletionEnabled: boolean;
  countdown: number;
  toggleDeletion: () => void;
}

const DeletionGuardContext = createContext<DeletionGuardContextType | undefined>(undefined);

const ARM_DURATION_SECONDS = 120;

export function DeletionGuardProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const [isDeletionEnabled, setIsDeletionEnabled] = useState<boolean>(false);
  const [countdown, setCountdown] = useState<number>(0);

  const safetyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const tickIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAllTimers = (): void => {
    if (safetyTimeoutRef.current) {
      clearTimeout(safetyTimeoutRef.current);
      safetyTimeoutRef.current = null;
    }
    if (tickIntervalRef.current) {
      clearInterval(tickIntervalRef.current);
      tickIntervalRef.current = null;
    }
  };

  const toggleDeletion = (): void => {
    if (isDeletionEnabled) {
      setIsDeletionEnabled(false);
      setCountdown(0);
      clearAllTimers();
      return;
    }

    setIsDeletionEnabled(true);
    setCountdown(ARM_DURATION_SECONDS);
    clearAllTimers();

    tickIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (tickIntervalRef.current) clearInterval(tickIntervalRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    safetyTimeoutRef.current = setTimeout(() => {
      setIsDeletionEnabled(false);
      setCountdown(0);
      clearAllTimers();
    }, ARM_DURATION_SECONDS * 1000);
  };

  useEffect(() => clearAllTimers, []);

  return (
    <DeletionGuardContext.Provider value={{ isDeletionEnabled, countdown, toggleDeletion }}>
      {children}
    </DeletionGuardContext.Provider>
  );
}

export function useDeletionGuard(): DeletionGuardContextType {
  const context = useContext(DeletionGuardContext);
  if (!context) {
    throw new Error("useDeletionGuard must be used within a DeletionGuardProvider");
  }
  return context;
}