import { scorePercent } from "@/features/history/components/SessionRow";
import { selectVisibleJobs } from "@/features/history/useHistory";
import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { PaperProvider } from "react-native-paper";

const mockPush = jest.fn();
const mockGetSessions = jest.fn();
const mockGetJobs = jest.fn();
const mockRetryJob = jest.fn();

jest.mock("@expo/vector-icons", () => ({ MaterialCommunityIcons: require("react-native").View }));
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("@/api/endpoints/study", () => ({
  getStudySessions: (...args: unknown[]) => mockGetSessions(...args),
}));
jest.mock("@/api/endpoints/jobs", () => ({
  retryJob: (...args: unknown[]) => mockRetryJob(...args),
}));
jest.mock("@/api/client", () => ({
  apiClient: { get: (...args: unknown[]) => mockGetJobs(...args) },
}));
jest.mock("@/auth/AuthProvider", () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));

const HistoryScreen = require("../../app/(tabs)/history").default;

const now = new Date().toISOString();
const failedJob = {
  id: "job-1",
  type: "generate_quiz",
  status: "failed",
  stage: null,
  progress: 0,
  detail: null,
  attempt: 1,
  error: null,
  result: null,
  sourceId: "source-1",
  createdAt: now,
  startedAt: null,
  finishedAt: null,
};
const session = {
  id: "session-1",
  materialId: "material-1",
  mode: "quiz",
  status: "completed",
  itemsTotal: 10,
  itemsAnswered: 10,
  score: 0.8,
  startedAt: now,
  completedAt: now,
};

function renderScreen() {
  return render(
    <PaperProvider theme={lightPaperTheme}>
      <HistoryScreen />
    </PaperProvider>,
  );
}

describe("history", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSessions.mockResolvedValue({ items: [session], nextCursor: null });
    mockGetJobs.mockResolvedValue({ data: { items: [failedJob] } });
    mockRetryJob.mockResolvedValue({ ...failedJob, status: "queued" });
  });

  it("converts the 0..1 API score to a percentage", () => {
    expect(scorePercent(0.8)).toBe(80);
    expect(scorePercent(1)).toBe(100);
    expect(scorePercent(75)).toBe(75);
  });

  it("keeps running jobs and recent failures only", () => {
    const old = { ...failedJob, id: "old", createdAt: "2020-01-01T00:00:00.000Z" };
    const done = { ...failedJob, id: "done", status: "succeeded" };
    const running = { ...failedJob, id: "run", status: "running" };
    const visible = selectVisibleJobs([failedJob, old, done, running] as never);
    expect(visible.map((job) => job.id)).toEqual(["run", "job-1"]);
  });

  it("shows sessions with a percentage score and opens the result", async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByText("80%")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("history-session-session-1"));
    expect(mockPush).toHaveBeenCalledWith("/study/result/session-1");
  });

  it("retries a failed job", async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByTestId("history-job-retry-job-1")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("history-job-retry-job-1"));
    await waitFor(() => expect(mockRetryJob).toHaveBeenCalledWith("job-1"));
  });

  it("shows the empty state without sessions", async () => {
    mockGetSessions.mockResolvedValue({ items: [], nextCursor: null });
    mockGetJobs.mockResolvedValue({ data: { items: [] } });
    await renderScreen();
    await waitFor(() => expect(screen.getByText(i18n.t("history.emptyTitle"))).toBeTruthy());
  });
});
