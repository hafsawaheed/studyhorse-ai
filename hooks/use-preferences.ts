"use client";

import * as React from "react";
import { DEFAULT_PREFERENCES, STORAGE_KEYS } from "@/lib/constants";
import type { AppPreferences } from "@/lib/types";

export function usePreferences() {
  const [preferences, setPreferencesState] = React.useState<AppPreferences>(
    () => {
      if (typeof window === "undefined") {
        return DEFAULT_PREFERENCES;
      }

      try {
        const raw = window.localStorage.getItem(STORAGE_KEYS.preferences);

        if (raw) {
          return {
            ...DEFAULT_PREFERENCES,
            ...(JSON.parse(raw) as Partial<AppPreferences>),
          };
        }
      } catch {
        // Ignore invalid storage data
      }

      return DEFAULT_PREFERENCES;
    },
  );

  const setPreferences = React.useCallback(
    (next: AppPreferences | ((current: AppPreferences) => AppPreferences)) => {
      setPreferencesState((current) => {
        const value = typeof next === "function" ? next(current) : next;

        try {
          window.localStorage.setItem(
            STORAGE_KEYS.preferences,
            JSON.stringify(value),
          );
        } catch {
          // Ignore storage errors
        }

        return value;
      });
    },
    [],
  );

  return {
    preferences,
    setPreferences,
  };
}
