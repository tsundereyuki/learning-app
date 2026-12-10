import {
  createConversation,
  deleteConversation,
  getConversation,
  getMessages,
  sendMessage,
} from "@/api/endpoints/chat";
import type { Conversation, Message } from "@/api/types";
import { haptics } from "@/lib/haptics";
import { generateUuid } from "@/lib/uuid";
import { useCallback, useEffect, useRef, useState } from "react";

/** Contract 9.10: the assistant typing indicator is shown for up to 60 s. */
export const TYPING_TIMEOUT_MS = 60_000;

export type OutgoingStatus = "sending" | "failed";

/** A user message that the server has not confirmed yet. */
export interface OutgoingMessage {
  clientMessageId: string;
  idempotencyKey: string;
  content: string;
  status: OutgoingStatus;
  createdAt: string;
}

interface Params {
  conversationId?: string;
  sourceId?: string;
}

/** Drops server messages that are already in the list (by id). */
function mergeNewestFirst(incoming: Message[], current: Message[]): Message[] {
  const ids = new Set(incoming.map((message) => message.id));
  return [...incoming, ...current.filter((message) => !ids.has(message.id))];
}

/**
 * All state of one chat conversation: loading (or creating) it, paging older
 * messages, sending with optimistic bubbles, retries that reuse the same
 * clientMessageId / Idempotency-Key, and deletion.
 *
 * `messages` is ordered newest first, which is what the backend returns and
 * what an inverted list renders.
 */
export function useChatConversation({ conversationId, sourceId }: Params) {
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [earlierError, setEarlierError] = useState<unknown>(null);
  const [outgoing, setOutgoing] = useState<OutgoingMessage[]>([]);
  const [sending, setSending] = useState(false);
  const [awaitingReply, setAwaitingReply] = useState(false);
  const [draft, setDraft] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<unknown>(null);

  const mountedRef = useRef(true);
  const loadRequestRef = useRef(0);
  const activeSendRef = useRef<AbortController | null>(null);
  const deletingRef = useRef(false);
  const loadingEarlierRef = useRef(false);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // A conversation opened as "new" is created once; a retry after a failed
  // message load reuses it instead of creating a second, empty conversation.
  const creationRef = useRef<{ key: string; promise: Promise<Conversation> } | null>(null);

  const clearTypingTimer = useCallback(() => {
    if (typingTimerRef.current) {
      clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
  }, []);

  const load = useCallback(async () => {
    const requestId = ++loadRequestRef.current;
    setLoading(true);
    setLoadError(null);
    try {
      let conv: Conversation;
      if (conversationId && conversationId !== "new") {
        conv = await getConversation(conversationId);
      } else {
        const key = sourceId || "general";
        if (!creationRef.current || creationRef.current.key !== key) {
          creationRef.current = {
            key,
            promise: createConversation(sourceId ? { sourceId } : {}),
          };
        }
        conv = await creationRef.current.promise.catch((error) => {
          creationRef.current = null;
          throw error;
        });
      }
      const page = await getMessages(conv.id);
      if (!mountedRef.current || requestId !== loadRequestRef.current) return;
      setConversation(conv);
      setMessages(page.items ?? []);
      setNextCursor(page.nextCursor ?? null);
    } catch (err) {
      if (mountedRef.current && requestId === loadRequestRef.current) setLoadError(err);
    } finally {
      if (mountedRef.current && requestId === loadRequestRef.current) setLoading(false);
    }
  }, [conversationId, sourceId]);

  useEffect(() => {
    mountedRef.current = true;
    void load();
    return () => {
      mountedRef.current = false;
      loadRequestRef.current += 1;
      activeSendRef.current?.abort();
      activeSendRef.current = null;
      clearTypingTimer();
    };
  }, [load, clearTypingTimer]);

  const loadEarlier = useCallback(async () => {
    if (!conversation || !nextCursor || loadingEarlierRef.current) return;
    loadingEarlierRef.current = true;
    setLoadingEarlier(true);
    setEarlierError(null);
    try {
      const page = await getMessages(conversation.id, { cursor: nextCursor });
      if (!mountedRef.current) return;
      setMessages((current) => {
        const ids = new Set(current.map((message) => message.id));
        return [...current, ...(page.items ?? []).filter((message) => !ids.has(message.id))];
      });
      setNextCursor(page.nextCursor ?? null);
    } catch (err) {
      if (mountedRef.current) setEarlierError(err);
    } finally {
      loadingEarlierRef.current = false;
      if (mountedRef.current) setLoadingEarlier(false);
    }
  }, [conversation, nextCursor]);

  const upsertOutgoing = useCallback((message: OutgoingMessage) => {
    setOutgoing((current) => {
      const index = current.findIndex((item) => item.clientMessageId === message.clientMessageId);
      if (index === -1) return [...current, message];
      const next = [...current];
      next[index] = message;
      return next;
    });
  }, []);

  /**
   * Delivers a message. Contract 9.10: a retry reuses the very same
   * clientMessageId and Idempotency-Key so the backend can de-duplicate it.
   */
  const deliver = useCallback(
    async (message: OutgoingMessage) => {
      if (!conversation || activeSendRef.current || deletingRef.current) return;
      const controller = new AbortController();
      activeSendRef.current = controller;
      setSending(true);
      setAwaitingReply(true);
      upsertOutgoing({ ...message, status: "sending" });
      clearTypingTimer();
      typingTimerRef.current = setTimeout(() => {
        typingTimerRef.current = null;
        if (mountedRef.current) setAwaitingReply(false);
      }, TYPING_TIMEOUT_MS);

      try {
        const { userMessage, assistantMessage } = await sendMessage({
          conversationId: conversation.id,
          content: message.content,
          clientMessageId: message.clientMessageId,
          idempotencyKey: message.idempotencyKey,
          signal: controller.signal,
        });
        if (!mountedRef.current || controller.signal.aborted) return;
        setMessages((current) => mergeNewestFirst([assistantMessage, userMessage], current));
        setOutgoing((current) =>
          current.filter((item) => item.clientMessageId !== message.clientMessageId),
        );
        haptics.light();
      } catch {
        if (!mountedRef.current || controller.signal.aborted) return;
        // Keep the bubble and give the text back to the composer so nothing
        // the user typed is lost.
        upsertOutgoing({ ...message, status: "failed" });
        setDraft((current) => current || message.content);
        haptics.error();
      } finally {
        if (activeSendRef.current === controller) {
          activeSendRef.current = null;
          clearTypingTimer();
          if (mountedRef.current) {
            setAwaitingReply(false);
            setSending(false);
          }
        }
      }
    },
    [conversation, clearTypingTimer, upsertOutgoing],
  );

  const send = useCallback(async () => {
    const content = draft.trim();
    if (!content || !conversation || activeSendRef.current || deletingRef.current) return;
    setDraft("");
    const failed = outgoing.find((item) => item.status === "failed" && item.content === content);
    if (failed) {
      await deliver(failed);
      return;
    }
    // Both ids have to be UUIDs: the backend validates the Idempotency-Key
    // header and the clientMessageId of the body.
    await deliver({
      clientMessageId: generateUuid(),
      idempotencyKey: generateUuid(),
      content,
      status: "sending",
      createdAt: new Date().toISOString(),
    });
  }, [draft, conversation, outgoing, deliver]);

  const retry = useCallback(
    async (clientMessageId: string) => {
      const failed = outgoing.find(
        (item) => item.clientMessageId === clientMessageId && item.status === "failed",
      );
      if (!failed || activeSendRef.current) return;
      setDraft((current) => (current.trim() === failed.content ? "" : current));
      await deliver(failed);
    },
    [outgoing, deliver],
  );

  const discard = useCallback((clientMessageId: string) => {
    setOutgoing((current) => current.filter((item) => item.clientMessageId !== clientMessageId));
  }, []);

  /** Resolves to true once the conversation is gone. */
  const remove = useCallback(async (): Promise<boolean> => {
    if (!conversation || deletingRef.current) return false;
    deletingRef.current = true;
    setDeleting(true);
    setDeleteError(null);
    // A reply that arrives after deletion must not show up.
    activeSendRef.current?.abort();
    activeSendRef.current = null;
    clearTypingTimer();
    setSending(false);
    setAwaitingReply(false);
    setOutgoing((current) => current.map((item) => ({ ...item, status: "failed" })));
    try {
      await deleteConversation(conversation.id);
      if (mountedRef.current) haptics.success();
      return true;
    } catch (err) {
      if (mountedRef.current) setDeleteError(err);
      return false;
    } finally {
      deletingRef.current = false;
      if (mountedRef.current) setDeleting(false);
    }
  }, [conversation, clearTypingTimer]);

  const clearDeleteError = useCallback(() => setDeleteError(null), []);

  return {
    conversation,
    messages,
    hasEarlier: nextCursor !== null,
    loading,
    loadError,
    reload: load,
    loadEarlier,
    loadingEarlier,
    earlierError,
    outgoing,
    sending,
    awaitingReply,
    draft,
    setDraft,
    send,
    retry,
    discard,
    remove,
    deleting,
    deleteError,
    clearDeleteError,
  };
}
