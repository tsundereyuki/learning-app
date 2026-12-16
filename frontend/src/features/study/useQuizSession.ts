import { completeStudySession, submitQuizAnswer } from "@/api/endpoints/study";
import type { AnswerResult, QuizQuestion, StudySession, Verdict } from "@/api/types";
import { haptics } from "@/lib/haptics";
import { useCallback, useRef, useState } from "react";
import { computeScore, scoreToPercent } from "./studyScore";
import type { SessionPhase } from "./useFlashcardSession";

/**
 * Progress of one quiz session. Mount it per session (key the owner by the
 * session id) so a retake always starts from question one with no leftover
 * selection, answer text or feedback.
 */
export function useQuizSession(sessionId: string, questions: QuizQuestion[]) {
  const [index, setIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [shortAnswer, setShortAnswer] = useState("");
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [verdicts, setVerdicts] = useState<Record<string, Verdict | null>>({});
  const [phase, setPhase] = useState<SessionPhase>("studying");
  const [finalSession, setFinalSession] = useState<StudySession | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const busyRef = useRef(false);

  const question = questions[index] ?? null;
  const isShortAnswer = question?.type === "short_answer";
  const answered = result !== null;
  const canSubmit =
    !!question && !answered && (isShortAnswer ? shortAnswer.trim().length > 0 : !!selectedChoice);

  const selectChoice = useCallback(
    (choiceId: string) => {
      if (answered || busyRef.current) return;
      haptics.light();
      setSelectedChoice(choiceId);
    },
    [answered],
  );

  const submit = useCallback(async () => {
    if (!question || !canSubmit || busyRef.current) return;
    busyRef.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const graded = await submitQuizAnswer(
        sessionId,
        question.type === "short_answer"
          ? { itemId: question.id, text: shortAnswer.trim() }
          : { itemId: question.id, choiceId: selectedChoice ?? undefined },
      );
      setResult(graded);
      setVerdicts((prev) => ({ ...prev, [question.id]: graded.verdict }));
      if (graded.verdict === "correct") haptics.success();
      else haptics.warning();
    } catch (cause) {
      setError(cause);
      haptics.error();
    } finally {
      busyRef.current = false;
      setSubmitting(false);
    }
  }, [question, canSubmit, sessionId, shortAnswer, selectedChoice]);

  const finish = useCallback(async () => {
    setPhase("finishing");
    setError(null);
    try {
      const completed = await completeStudySession(sessionId);
      setFinalSession(completed);
      setPhase("done");
    } catch (cause) {
      setError(cause);
      setPhase("finishFailed");
    }
  }, [sessionId]);

  const next = useCallback(() => {
    if (!answered) return;
    if (index + 1 >= questions.length) {
      void finish();
      return;
    }
    setIndex(index + 1);
    setSelectedChoice(null);
    setShortAnswer("");
    setResult(null);
    setError(null);
  }, [answered, index, questions.length, finish]);

  const verdictList = Object.values(verdicts);
  // Prefer the server score; fall back to the local tally (same weighting).
  const percent =
    scoreToPercent(finalSession?.score) ??
    scoreToPercent(computeScore(verdictList, questions.length));

  return {
    index,
    total: questions.length,
    question,
    isShortAnswer,
    selectedChoice,
    shortAnswer,
    setShortAnswer,
    result,
    answered,
    canSubmit,
    verdicts,
    answeredCount: verdictList.length,
    percent,
    phase,
    submitting,
    error,
    selectChoice,
    submit,
    next,
    retryFinish: finish,
  };
}
