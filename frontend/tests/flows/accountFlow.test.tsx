import { getSocialProviders } from "@/api/endpoints/auth";
import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";
import { SafeAreaProvider } from "react-native-safe-area-context";
import RegisterScreen from "../../app/auth/register";
import SignInScreen from "../../app/auth/sign-in";

const mockSignIn = jest.fn();
const mockRegister = jest.fn();
const mockReplace = jest.fn();
jest.mock("@/auth/AuthProvider", () => ({
  useAuth: () => ({
    signIn: mockSignIn,
    register: mockRegister,
    signInSocial: jest.fn(),
    isGuest: false,
  }),
}));
jest.mock("@/api/endpoints/auth", () => ({ getSocialProviders: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { replace: (...args: unknown[]) => mockReplace(...args), push: jest.fn() },
}));

async function renderAccount(mode: "sign-in" | "register") {
  await render(
    <PaperProvider theme={lightPaperTheme}>
      <SafeAreaProvider>
        {mode === "sign-in" ? <SignInScreen /> : <RegisterScreen />}
      </SafeAreaProvider>
    </PaperProvider>,
  );
  await waitFor(() => expect(getSocialProviders).toHaveBeenCalled());
}

beforeEach(async () => {
  jest.clearAllMocks();
  await i18n.changeLanguage("en");
  jest.mocked(getSocialProviders).mockResolvedValue({ google: false, line: false });
  mockSignIn.mockResolvedValue({ id: "member" });
  mockRegister.mockResolvedValue({ id: "member" });
});

it("signs in with the same email/password contract and preserves social choices", async () => {
  await renderAccount("sign-in");
  await fireEvent.changeText(
    screen.getByLabelText(i18n.t("auth.emailLabel")),
    "member@example.test",
  );
  await fireEvent.changeText(screen.getByLabelText(i18n.t("auth.passwordLabel")), "password123");
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.signInButton") }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
  expect(mockSignIn).toHaveBeenCalledWith({
    email: "member@example.test",
    password: "password123",
  });
  expect(screen.getByTestId("sign-in-google")).toBeTruthy();
  expect(screen.getByTestId("sign-in-line")).toBeTruthy();
});

it("registers with the trimmed name and a new-password field", async () => {
  await renderAccount("register");
  await fireEvent.changeText(screen.getByLabelText(i18n.t("auth.nameLabel")), "  Learner  ");
  await fireEvent.changeText(
    screen.getByLabelText(i18n.t("auth.emailLabel")),
    "member@example.test",
  );
  const password = screen.getByLabelText(i18n.t("auth.passwordLabel"));
  expect(password.props.autoComplete).toBe("new-password");
  await fireEvent.changeText(password, "password123");
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.registerButton") }));
  await waitFor(() =>
    expect(mockRegister).toHaveBeenCalledWith({
      displayName: "Learner",
      email: "member@example.test",
      password: "password123",
    }),
  );
});

it("validates registration before creating an account", async () => {
  await renderAccount("register");
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.registerButton") }));
  expect(mockRegister).not.toHaveBeenCalled();
  expect(screen.getAllByText(i18n.t("errors.VALIDATION_ERROR"))).toHaveLength(2);
});

it("shows a failed login and permits a corrected retry", async () => {
  mockSignIn.mockRejectedValueOnce(new Error("Try another password"));
  await renderAccount("sign-in");
  await fireEvent.changeText(
    screen.getByLabelText(i18n.t("auth.emailLabel")),
    "member@example.test",
  );
  await fireEvent.changeText(screen.getByLabelText(i18n.t("auth.passwordLabel")), "password123");
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.signInButton") }));
  await waitFor(() => expect(screen.getByText("Try another password")).toBeTruthy());
  await fireEvent.press(screen.getByRole("button", { name: i18n.t("auth.signInButton") }));
  await waitFor(() => expect(mockReplace).toHaveBeenCalledWith("/"));
  expect(mockSignIn).toHaveBeenCalledTimes(2);
});
