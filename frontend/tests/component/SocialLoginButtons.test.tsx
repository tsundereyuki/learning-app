import { getSocialProviders } from "@/api/endpoints/auth";
import { SocialLoginButtons } from "@/components/SocialLoginButtons";
import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

const mockSocial = jest.fn();
const mockReplace = jest.fn();
jest.mock("@/auth/AuthProvider", () => ({ useAuth: () => ({ signInSocial: mockSocial }) }));
jest.mock("@/api/endpoints/auth", () => ({ getSocialProviders: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args) },
}));

const onBusy = jest.fn();
const onError = jest.fn();
const renderButtons = (disabled = false) =>
  render(
    <PaperProvider theme={lightPaperTheme}>
      <SocialLoginButtons disabled={disabled} onBusyChange={onBusy} onError={onError} />
    </PaperProvider>,
  );

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
  jest.mocked(getSocialProviders).mockResolvedValue({ google: true, line: true });
  mockSocial.mockResolvedValue({ id: "social-user" });
});

it.each(["google", "line"] as const)(
  "signs in with %s and continues through the normal app entry",
  async (provider) => {
    await renderButtons();
    await fireEvent.press(screen.getByTestId(`sign-in-${provider}`));
    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
    expect(mockSocial).toHaveBeenCalledWith(provider);
    expect(onBusy).toHaveBeenCalledWith(true);
    expect(onBusy).toHaveBeenLastCalledWith(false);
  },
);

it("preserves navigation on cancellation", async () => {
  mockSocial.mockResolvedValue(null);
  await renderButtons();
  await fireEvent.press(screen.getByTestId("sign-in-google"));
  await waitFor(() => expect(onBusy).toHaveBeenLastCalledWith(false));
  expect(mockReplace).not.toHaveBeenCalled();
  expect(onError).toHaveBeenCalledWith(null);
});

it("shows provider errors and re-enables sign-in", async () => {
  const error = new Error("provider unavailable");
  mockSocial.mockRejectedValue(error);
  await renderButtons();
  await fireEvent.press(screen.getByTestId("sign-in-line"));
  await waitFor(() => expect(onError).toHaveBeenCalledWith(error));
  expect(onBusy).toHaveBeenLastCalledWith(false);
});

it("disables providers that are not configured on the backend", async () => {
  jest.mocked(getSocialProviders).mockResolvedValue({ google: false, line: false });
  await renderButtons();
  await waitFor(() => expect(screen.getByText(i18n.t("auth.socialUnavailable"))).toBeTruthy());
  await fireEvent.press(screen.getByTestId("sign-in-line"));
  expect(mockSocial).not.toHaveBeenCalled();
});

it("does not start social sign-in while an email form is submitting", async () => {
  await renderButtons(true);
  await fireEvent.press(screen.getByTestId("sign-in-google"));
  expect(mockSocial).not.toHaveBeenCalled();
});
