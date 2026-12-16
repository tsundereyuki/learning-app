import i18n from "@/i18n";
import { AppThemeProvider, darkTheme, lightTheme } from "@/theme/appTheme";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";

const mockPush = jest.fn();
const mockGetHome = jest.fn();
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("@/api/endpoints/home", () => ({ getHome: () => mockGetHome() }));
jest.mock("@/auth/AuthProvider", () => ({
  useAuth: () => ({ user: { displayName: "Test" }, isAuthenticated: true, hasConsent: true }),
}));
const HomeScreen = require("../../app/(tabs)/home").default;

describe("home job links", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetHome.mockResolvedValue({
      stats: { sources: 1, materials: 0, sessionsLast7Days: 0 },
      activeJobs: [
        {
          id: "job-1",
          type: "source_processing",
          sourceId: "source-1",
          status: "running",
          stage: "ocr",
          progress: 45,
          result: null,
          detail: null,
          createdAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      recentSources: [],
      recentMaterials: [],
    });
  });
  it.each([lightTheme, darkTheme])(
    "opens the active source with the theme applied (dark=$dark)",
    async (theme) => {
      await render(
        <AppThemeProvider theme={theme}>
          <HomeScreen />
        </AppThemeProvider>,
      );
      await waitFor(() => expect(screen.getByText("45%")).toBeTruthy());
      await fireEvent.press(screen.getByText(i18n.t("enums.jobTypes.source_processing")));
      expect(mockPush).toHaveBeenCalledWith("/source/source-1");
    },
    15000,
  );

  it("shows the empty state when there is nothing yet", async () => {
    mockGetHome.mockResolvedValue({
      stats: { sources: 0, materials: 0, sessionsLast7Days: 0 },
      activeJobs: [],
      recentSources: [],
      recentMaterials: [],
    });
    await render(
      <AppThemeProvider theme={lightTheme}>
        <HomeScreen />
      </AppThemeProvider>,
    );
    await waitFor(() => expect(screen.getByText(i18n.t("home.emptyTitle"))).toBeTruthy());
    await fireEvent.press(screen.getByTestId("home-scan"));
    expect(mockPush).toHaveBeenCalledWith("/capture");
  });

  it("shows an error with retry when the dashboard fails to load", async () => {
    mockGetHome.mockRejectedValueOnce(new Error("offline"));
    await render(
      <AppThemeProvider theme={lightTheme}>
        <HomeScreen />
      </AppThemeProvider>,
    );
    await waitFor(() => expect(screen.getByText(i18n.t("common.retry"))).toBeTruthy());
    await fireEvent.press(screen.getByText(i18n.t("common.retry")));
    await waitFor(() => expect(screen.getByText("45%")).toBeTruthy());
  });
});
