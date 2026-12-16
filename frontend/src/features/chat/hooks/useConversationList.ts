import { getConversations } from "@/api/endpoints/chat";
import type { Conversation } from "@/api/types";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Inbox state. The list is refreshed every time the screen regains focus so a
 * conversation that was just created, renamed or deleted shows up correctly.
 */
export function useConversationList() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [loaded, setLoaded] = useState(false);
  const mountedRef = useRef(true);
  const requestRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const load = useCallback(async (mode: "initial" | "refresh" = "initial") => {
    const requestId = ++requestRef.current;
    if (mode === "refresh") setRefreshing(true);
    try {
      const res = await getConversations();
      if (!mountedRef.current || requestId !== requestRef.current) return;
      setConversations(res.items ?? []);
      setError(null);
      setLoaded(true);
    } catch (err) {
      if (!mountedRef.current || requestId !== requestRef.current) return;
      setError(err);
    } finally {
      if (mountedRef.current && requestId === requestRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const refresh = useCallback(() => load("refresh"), [load]);
  const retry = useCallback(() => {
    setLoading(true);
    setError(null);
    return load();
  }, [load]);

  return { conversations, loading, loaded, refreshing, error, refresh, retry };
}
