import { render, screen } from "@testing-library/react-native";
import RegisterScreen from "../../app/auth/register";
import SignInScreen from "../../app/auth/sign-in";

jest.mock("@/features/auth/ClerkAccountScreen", () => {
  const { Text } = require("react-native");
  return { ClerkAccountScreen: ({ mode }: { mode: string }) => <Text>Clerk {mode}</Text> };
});

it.each([SignInScreen, RegisterScreen])("uses Clerk without a legacy fallback", async (Screen) => {
  await render(<Screen />);
  expect(screen.getByText(/Clerk (sign-in|register)/)).toBeTruthy();
});
