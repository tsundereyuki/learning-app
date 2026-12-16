import { completeStudySession, submitFlashcardAnswer } from "@/api/endpoints/study";
import type { CardRating, FlashcardItem } from "@/api/types";
import { haptics } from "@/lib/haptics";
import { useCallback, useRef, useState } from "react";

export type SessionPhase = "studying" | "finishing" | "finishFailed" | "done";

/**
 * Progress of one flashcard session. Mount it per session (key the owner by
 * the session id) so a new session always starts from the first card.
 *
 * A rating that fails to submit keeps the current card so it can be rated
 * again; finishing the session is its own retryable step.
 */
export function useFlashcardSession(sessionId: string, cards: FlashcardItem[]) {
  const [index, setIndex] = useState(0);
  const [ratings, setRatings] = useState<Record<string, CardRating>>({});
  const [phase, setPhase] = useState<SessionPhase>("studying");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const busyRef = useRef(false);

  const finish = useCallback(async () => {
    setPhase("finishing");
    setError(null);
    try {
      await completeStudySession(sessionId);
      haptics.success();
      setPhase("done");
    } catch (cause) {
      setError(cause);
      setPhase("finishFailed");
    }
  }, [sessionId]);

  const rate = useCallback(
    async (rating: CardRating) => {
      const card = cards[index];
      if (!card || busyRef.current || phase !== "studying") return;
      busyRef.current = true;
      setSubmitting(true);
      setError(null);
      try {
        await submitFlashcardAnswer(sessionId, { itemId: card.id, rating });
        setRatings((prev) => ({ ...prev, [card.id]: rating }));
        if (index + 1 >= cards.length) {
          await finish();
        } else {
          setIndex(index + 1);
        }
      } catch (cause) {
        setError(cause);
        haptics.error();
      } finally {
        busyRef.current = false;
        setSubmitting(false);
      }
    },
    [cards, index, phase, sessionId, finish],
  );

  return {
    index,
    card: cards[index] ?? null,
    total: cards.length,
    ratings,
    answeredCount: Object.keys(ratings).length,
    phase,
    submitting,
    error,
    rate,
    retryFinish: finish,
  };
}
