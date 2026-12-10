import { deleteMe } from "@/api/endpoints/me";
import { getMeta } from "@/api/endpoints/meta";
import type { Preferences } from "@/api/types";
import { useAuth } from "@/auth/AuthProvider";
import { haptics } from "@/lib/haptics";
import { useQueryClient } from "@tanstack/react-query";
import Constants from "expo-constants";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

export type SettingsError = { kind: "preference" | "account"; cause: unknown };

/** App version from app.json, e.g. "1.0.5". */
export function appVersion(): string | null {
  return Constants.expoConfig?.version ?? null;
}

/** API version reported by GET /meta; null until (or unless) it loads. */
function useApiVersion(): string | null {
  const [apiVersion, setApiVersion] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    getMeta()
      .then((meta) => {
        if (!cancelled && meta.apiVersion) setApiVersion(meta.apiVersion);
      })
      .catch(() => {
        // The version row simply stays hidden when /meta is unreachable.
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return apiVersion;
}

export function useSettingsActions() {
  const { updateUserPreferences, signOut } = useAuth();
  const queryClient = useQueryClient();
  const apiVersion = useApiVersion();
  const [signingOut, setSigningOut] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [error, setError] = useState<SettingsError | null>(null);
  const busyRef = useRef(false);

  const updatePreference = useCallback(
    async (preference: Partial<Preferences>) => {
      haptics.light();
      setError(null);
      try {
        await updateUserPreferences(preference);
      } catch (cause) {
        setError({ kind: "preference", cause });
      }
    },
    [updateUserPreferences],
  );

  /** Cancel in-flight queries, run `action`, drop every cached query and go to sign-in. */
  const leaveAccount = useCallback(
    async (action: () => Promise<void>) => {
      await queryClient.cancelQueries();
      await action();
      queryClient.clear();
      router.replace("/auth/sign-in");
    },
    [queryClient],
  );

  const handleSignOut = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setSigningOut(true);
    setError(null);
    try {
      await leaveAccount(signOut);
    } catch (cause) {
      setError({ kind: "account", cause });
    } finally {
      busyRef.current = false;
      setSigningOut(false);
    }
  }, [leaveAccount, signOut]);

  const handleDeleteAll = useCallback(async () => {
    if (busyRef.current) return;
    busyRef.current = true;
    setDeleting(true);
    setError(null);
    try {
      await leaveAccount(async () => {
        await deleteMe();
        await signOut();
      });
    } catch (cause) {
      // Close the dialog so the error is visible on the screen.
      setShowDeleteConfirm(false);
      setError({ kind: "account", cause });
    } finally {
      busyRef.current = false;
      setDeleting(false);
    }
  }, [leaveAccount, signOut]);

  const openDeleteConfirm = useCallback(() => {
    haptics.warning();
    setShowDeleteConfirm(true);
  }, []);

  const closeDeleteConfirm = useCallback(() => {
    if (!busyRef.current) setShowDeleteConfirm(false);
  }, []);

  return {
    apiVersion,
    signingOut,
    deleting,
    showDeleteConfirm,
    openDeleteConfirm,
    closeDeleteConfirm,
    error,
    dismissError: () => setError(null),
    updatePreference,
    handleSignOut,
    handleDeleteAll,
  };
}
