import { apiClient } from "../client";
import type { AnswerResult, CardRating, PaginatedResult, StudySession, Verdict } from "../types";

export interface StudySessionAnswer {
  itemId: string;
  verdict: Verdict | null;
  rating: CardRating | null;
  answeredAt: string;
}

export interface StudySessionDetail {
  session: StudySession;
  answers: StudySessionAnswer[];
}

export async function createStudySession(params: {
  materialId: string;
  mode: StudySession["mode"];
}): Promise<StudySession> {
  const response = await apiClient.post<StudySession>("/study-sessions", params);
  return response.data;
}

export async function getStudySessions(params?: {
  materialId?: string;
  limit?: number;
  cursor?: string;
}): Promise<PaginatedResult<StudySession>> {
  const response = await apiClient.get<PaginatedResult<StudySession>>("/study-sessions", {
    params,
  });
  return response.data;
}

export async function getStudySession(id: string): Promise<StudySessionDetail> {
  const response = await apiClient.get<StudySessionDetail>(
    `/study-sessions/${encodeURIComponent(id)}`,
  );
  return response.data;
}

export async function submitFlashcardAnswer(
  sessionId: string,
  params: { itemId: string; rating: CardRating },
): Promise<AnswerResult> {
  const response = await apiClient.post<AnswerResult>(
    `/study-sessions/${encodeURIComponent(sessionId)}/answers`,
    params,
  );
  return response.data;
}

export async function submitQuizAnswer(
  sessionId: string,
  params: { itemId: string; choiceId?: string; text?: string },
): Promise<AnswerResult> {
  const response = await apiClient.post<AnswerResult>(
    `/study-sessions/${encodeURIComponent(sessionId)}/answers`,
    params,
    { timeout: 35000 }, // short_answer grading can take up to 35 s
  );
  return response.data;
}

export async function completeStudySession(sessionId: string): Promise<StudySession> {
  const response = await apiClient.post<StudySession>(
    `/study-sessions/${encodeURIComponent(sessionId)}/complete`,
    {},
  );
  return response.data;
}
