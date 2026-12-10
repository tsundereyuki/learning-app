import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { darkPaperTheme, lightPaperTheme } from "@/theme/paperTheme";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { PaperProvider } from "react-native-paper";

it.each([PrimaryButton, SecondaryButton])(
  "keeps button presses and disabled/loading semantics",
  async (Button) => {
    const onPress = jest.fn();
    const tree = await render(
      <PaperProvider theme={lightPaperTheme}>
        <Button label="Continue" onPress={onPress} />
      </PaperProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await tree.rerender(
      <PaperProvider theme={lightPaperTheme}>
        <Button label="Continue" onPress={onPress} disabled />
      </PaperProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await tree.rerender(
      <PaperProvider theme={lightPaperTheme}>
        <Button label="Continue" onPress={onPress} loading />
      </PaperProvider>,
    );
    expect(screen.getByRole("button", { name: "Continue" }).props.accessibilityState).toMatchObject(
      { disabled: true, busy: true },
    );
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  },
);

it("updates the button's foreground color with the active theme", async () => {
  const tree = await render(
    <PaperProvider theme={lightPaperTheme}>
      <PrimaryButton label="Continue" onPress={jest.fn()} />
    </PaperProvider>,
  );
  expect(screen.getByText("Continue")).toHaveStyle({ color: lightPaperTheme.colors.onPrimary });
  await tree.rerender(
    <PaperProvider theme={darkPaperTheme}>
      <PrimaryButton label="Continue" onPress={jest.fn()} />
    </PaperProvider>,
  );
  expect(screen.getByText("Continue")).toHaveStyle({ color: darkPaperTheme.colors.onPrimary });
});

// Rendering is slow on a cold, shared test runner.
jest.setTimeout(30000);
