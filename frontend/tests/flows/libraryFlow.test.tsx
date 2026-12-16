import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import React from "react";
import { PaperProvider } from "react-native-paper";

const mockPush = jest.fn();
const mockGetSources = jest.fn();
const mockGetMaterials = jest.fn();
const mockUpdateMaterial = jest.fn();
const mockDeleteSource = jest.fn();

jest.mock("@expo/vector-icons", () => ({ MaterialCommunityIcons: require("react-native").View }));
jest.mock("expo-router", () => ({
  router: { push: (...args: unknown[]) => mockPush(...args) },
  useFocusEffect: (effect: () => void) => require("react").useEffect(effect, [effect]),
}));
jest.mock("@/api/endpoints/sources", () => ({
  getSources: (...args: unknown[]) => mockGetSources(...args),
  deleteSource: (...args: unknown[]) => mockDeleteSource(...args),
}));
jest.mock("@/api/endpoints/materials", () => ({
  getMaterials: (...args: unknown[]) => mockGetMaterials(...args),
  updateMaterial: (...args: unknown[]) => mockUpdateMaterial(...args),
  deleteMaterial: jest.fn(),
}));
jest.mock("@/auth/AuthProvider", () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));

const LibraryScreen = require("../../app/(tabs)/library").default;

const source = {
  id: "source-1",
  title: "Cell biology notes",
  kind: "pdf",
  originalFilenames: ["cells.pdf"],
  sizeBytes: 2048,
  pageCount: 3,
  fileCount: 1,
  language: "en",
  charCount: 1000,
  status: "ready",
  extraction: {},
  error: null,
  jobId: null,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const material = {
  id: "material-1",
  type: "flashcards",
  sourceId: "source-1",
  title: "Cell flashcards",
  itemCount: 12,
  options: {},
  isSaved: false,
  generatedBy: { provider: "fake", model: "x", promptVersion: "1", mode: "live" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderScreen() {
  return render(
    <PaperProvider theme={lightPaperTheme}>
      <LibraryScreen />
    </PaperProvider>,
  );
}

// Rendering the full tab screen is slow on loaded CI machines.
jest.setTimeout(20000);

describe("library", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockGetSources.mockResolvedValue({ items: [source], nextCursor: null });
    mockGetMaterials.mockResolvedValue({ items: [material], nextCursor: null });
    mockUpdateMaterial.mockResolvedValue({ ...material, isSaved: true });
    mockDeleteSource.mockResolvedValue(undefined);
  });

  it("lists sources and opens one", async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByText("Cell biology notes")).toBeTruthy());
    await fireEvent.press(screen.getByText("Cell biology notes"));
    expect(mockPush).toHaveBeenCalledWith("/source/source-1");
  });

  it("debounces search and shows a no-results state", async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByText("Cell biology notes")).toBeTruthy());
    mockGetSources.mockResolvedValue({ items: [], nextCursor: null });
    await fireEvent.changeText(screen.getByTestId("library-search"), "zebra");
    await waitFor(() =>
      expect(mockGetSources).toHaveBeenLastCalledWith(expect.objectContaining({ q: "zebra" })),
    );
    await waitFor(() => expect(screen.getByText(i18n.t("library.noResultsTitle"))).toBeTruthy());
  });

  it("saves a material from the materials tab", async () => {
    await renderScreen();
    await fireEvent.press(screen.getByText(i18n.t("library.tabMaterials")));
    await waitFor(() => expect(screen.getByText("Cell flashcards")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("material-save-material-1"));
    await waitFor(() =>
      expect(mockUpdateMaterial).toHaveBeenCalledWith("material-1", { isSaved: true }),
    );
    await waitFor(() =>
      expect(screen.getByTestId("material-save-material-1").props.accessibilityState).toMatchObject(
        { selected: true },
      ),
    );
  });

  it("deletes a source after confirmation", async () => {
    await renderScreen();
    await waitFor(() => expect(screen.getByText("Cell biology notes")).toBeTruthy());
    await fireEvent.press(screen.getByTestId("source-delete-source-1"));
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    await waitFor(() => expect(mockDeleteSource).toHaveBeenCalledWith("source-1"));
    await waitFor(() => expect(screen.queryByText("Cell biology notes")).toBeNull());
  });

  it("shows the empty state for a new user", async () => {
    mockGetSources.mockResolvedValue({ items: [], nextCursor: null });
    await renderScreen();
    await waitFor(() => expect(screen.getByText(i18n.t("library.emptySourcesTitle"))).toBeTruthy());
  });
});
