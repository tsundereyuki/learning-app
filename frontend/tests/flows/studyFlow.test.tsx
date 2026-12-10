import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
/**
 * Study flows: quiz grading + scoring, retake reset and flashcard completion.
 */
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type React from "react";
import { Keyboard } from "react-native";
import { PaperProvider } from "react-native-paper";

const mockGetMaterial = jest.fn();
const mockCreateSession = jest.fn();
const mockSubmitQuiz = jest.fn();
const mockSubmitFlashcard = jest.fn();
const mockComplete = jest.fn();
const mockReplace = jest.fn();
const mockBack = jest.fn();
let mockRouteParams: Record<string, string> = { materialId: "mat-q" };

jest.mock("expo-router", () => ({
  router: {
    back: (...args: unknown[]) => mockBack(...args),
    canGoBack: () => true,
    push: jest.fn(),
    replace: (...args: unknown[]) => mockReplace(...args),
  },
  useLocalSearchParams: () => mockRouteParams,
}));

jest.mock("@/auth/AuthProvider", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: "user-1", preferences: {} } }),
}));

jest.mock("@/api/endpoints/materials", () => ({
  getMaterial: (...args: unknown[]) => mockGetMaterial(...args),
}));

jest.mock("@/api/endpoints/study", () => ({
  createStudySession: (...args: unknown[]) => mockCreateSession(...args),
  submitQuizAnswer: (...args: unknown[]) => mockSubmitQuiz(...args),
  submitFlashcardAnswer: (...args: unknown[]) => mockSubmitFlashcard(...args),
  completeStudySession: (...args: unknown[]) => mockComplete(...args),
}));

const QuizStudyScreen = require("../../app/study/quiz/[materialId]").default;
const FlashcardStudyScreen = require("../../app/study/flashcards/[materialId]").default;

const quizMaterial = {
  id: "mat-q",
  type: "quiz",
  sourceId: null,
  title: "แบบทดสอบ",
  content: {
    questions: [
      {
        id: "q1",
        type: "multiple_choice",
        prompt: "ข้อแรก",
        choices: [
          { id: "a", text: "ก" },
          { id: "b", text: "ข" },
        ],
        correctChoiceId: "b",
        acceptedAnswers: null,
        modelAnswer: null,
        explanation: "อธิบาย",
        difficulty: "easy",
        sourceRefs: [],
      },
      {
        id: "q2",
        type: "true_false",
        prompt: "ข้อสอง",
        choices: [
          { id: "true", text: "จริง" },
          { id: "false", text: "เท็จ" },
        ],
        correctChoiceId: "true",
        acceptedAnswers: null,
        modelAnswer: null,
        explanation: "",
        difficulty: "easy",
        sourceRefs: [],
      },
    ],
  },
  options: {},
  isSaved: false,
  generatedBy: { provider: "fake", model: "x", promptVersion: "1", mode: "live" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const flashMaterial = {
  ...quizMaterial,
  id: "mat-f",
  type: "flashcards",
  title: "การ์ด",
  content: {
    cards: [{ id: "c1", front: "หน้า", back: "หลัง", hint: null, tags: [], sourceRefs: [] }],
  },
};

function renderWith(Screen: React.ComponentType) {
  return render(
    <PaperProvider theme={lightPaperTheme}>
      <Screen />
    </PaperProvider>,
  );
}

describe("quiz study flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // The Jest preset's Keyboard mock returns no subscription; KeyboardAvoidingView removes it on unmount.
    jest
      .spyOn(Keyboard, "addListener")
      .mockImplementation(
        () => ({ remove: jest.fn() }) as unknown as ReturnType<typeof Keyboard.addListener>,
      );
    mockRouteParams = { materialId: "mat-q" };
    mockGetMaterial.mockResolvedValue(quizMaterial);
    let n = 0;
    mockCreateSession.mockImplementation(async () => ({ id: `sess-${++n}` }));
    mockSubmitQuiz.mockImplementation(
      async (_id: string, body: { itemId: string; choiceId: string }) => {
        const correct = body.itemId === "q1" ? body.choiceId === "b" : body.choiceId === "true";
        return {
          itemId: body.itemId,
          verdict: correct ? "correct" : "incorrect",
          correctChoiceId: body.itemId === "q1" ? "b" : "true",
          explanation: null,
          feedback: null,
          nextDueAt: null,
        };
      },
    );
    mockComplete.mockResolvedValue({ id: "sess-1", score: 0.5, status: "completed" });
  });

  it("grades answers and shows the server score as a percentage", async () => {
    await renderWith(QuizStudyScreen);
    await waitFor(() => expect(screen.getByText("ข้อแรก")).toBeTruthy());

    await fireEvent.press(screen.getByTestId("quiz-choice-a"));
    await fireEvent.press(screen.getByTestId("quiz-submit"));
    await waitFor(() => expect(screen.getByTestId("quiz-next")).toBeTruthy());
    expect(mockSubmitQuiz).toHaveBeenCalledWith("sess-1", { itemId: "q1", choiceId: "a" });

    await fireEvent.press(screen.getByTestId("quiz-next"));
    await waitFor(() => expect(screen.getByText("ข้อสอง")).toBeTruthy());
    // The previous selection does not leak into the next question.
    expect(screen.getByTestId("quiz-submit")).toBeTruthy();

    await fireEvent.press(screen.getByTestId("quiz-choice-true"));
    await fireEvent.press(screen.getByTestId("quiz-submit"));
    await waitFor(() => expect(screen.getByTestId("quiz-next")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("quiz-next"));

    await waitFor(() => expect(screen.getByTestId("study-complete")).toBeTruthy());
    expect(mockComplete).toHaveBeenCalledWith("sess-1");
    expect(screen.getByTestId("study-score").props.children).toBe("50%");

    await fireEvent.press(screen.getByTestId("study-review"));
    expect(mockReplace).toHaveBeenCalledWith("/study/result/sess-1");
  });

  it("starts a retake from the first question with a new session", async () => {
    mockGetMaterial.mockResolvedValue({
      ...quizMaterial,
      content: { questions: [quizMaterial.content.questions[0]] },
    });
    await renderWith(QuizStudyScreen);
    await waitFor(() => expect(screen.getByText("ข้อแรก")).toBeTruthy());

    await fireEvent.press(screen.getByTestId("quiz-choice-b"));
    await fireEvent.press(screen.getByTestId("quiz-submit"));
    await waitFor(() => expect(screen.getByTestId("quiz-next")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("quiz-next"));
    await waitFor(() => expect(screen.getByTestId("study-complete")).toBeTruthy());

    await fireEvent.press(screen.getByTestId("study-again"));
    await waitFor(() => expect(screen.getByText("ข้อแรก")).toBeTruthy());
    expect(mockCreateSession).toHaveBeenCalledTimes(2);
    expect(screen.queryByTestId("quiz-next")).toBeNull();
    expect(
      screen.getByText(i18n.t("study.questionProgress", { current: 1, total: 1 })),
    ).toBeTruthy();
  });
});

describe("flashcard study flow", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // The Jest preset's Keyboard mock returns no subscription; KeyboardAvoidingView removes it on unmount.
    jest
      .spyOn(Keyboard, "addListener")
      .mockImplementation(
        () => ({ remove: jest.fn() }) as unknown as ReturnType<typeof Keyboard.addListener>,
      );
    mockRouteParams = { materialId: "mat-f" };
    mockGetMaterial.mockResolvedValue(flashMaterial);
    mockCreateSession.mockResolvedValue({ id: "sess-f" });
    mockSubmitFlashcard.mockResolvedValue({ itemId: "c1", verdict: null });
    mockComplete.mockResolvedValue({ id: "sess-f", score: null, status: "completed" });
  });

  it("completes the session after the last rating", async () => {
    await renderWith(FlashcardStudyScreen);
    await waitFor(() => expect(screen.getByText("หน้า")).toBeTruthy());

    await fireEvent.press(screen.getByText(i18n.t("study.good")));

    await waitFor(() => expect(screen.getByTestId("study-complete")).toBeTruthy());
    expect(mockSubmitFlashcard).toHaveBeenCalledWith("sess-f", { itemId: "c1", rating: "good" });
    expect(mockComplete).toHaveBeenCalledWith("sess-f");
    expect(screen.getByLabelText(`${i18n.t("enums.cardRatings.good")}: 1`)).toBeTruthy();
  });
});
