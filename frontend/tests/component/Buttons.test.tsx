import { PrimaryButton, SecondaryButton } from "@/components/ui/Buttons";
import { AppThemeProvider, darkTheme, lightTheme } from "@/theme/appTheme";
import { fireEvent, render, screen } from "@testing-library/react-native";

it.each([PrimaryButton, SecondaryButton])(
  "keeps button presses and disabled/loading semantics",
  async (Button) => {
    const onPress = jest.fn();
    const tree = await render(
      <AppThemeProvider theme={lightTheme}>
        <Button label="Continue" onPress={onPress} />
      </AppThemeProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await tree.rerender(
      <AppThemeProvider theme={lightTheme}>
        <Button label="Continue" onPress={onPress} disabled />
      </AppThemeProvider>,
    );
    await fireEvent.press(screen.getByRole("button", { name: "Continue" }));
    expect(onPress).toHaveBeenCalledTimes(1);
    await tree.rerender(
      <AppThemeProvider theme={lightTheme}>
        <Button label="Continue" onPress={onPress} loading />
      </AppThemeProvider>,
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
    <AppThemeProvider theme={lightTheme}>
      <PrimaryButton label="Continue" onPress={jest.fn()} />
    </AppThemeProvider>,
  );
  expect(screen.getByText("Continue")).toHaveStyle({ color: lightTheme.colors.onPrimary });
  await tree.rerender(
    <AppThemeProvider theme={darkTheme}>
      <PrimaryButton label="Continue" onPress={jest.fn()} />
    </AppThemeProvider>,
  );
  expect(screen.getByText("Continue")).toHaveStyle({ color: darkTheme.colors.onPrimary });
});

// Rendering is slow on a cold, shared test runner.
jest.setTimeout(30000);
