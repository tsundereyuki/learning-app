/**
 * Tests for the generic UI kit primitives exported from `@/components/ui`.
 */
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  IconButton,
  ListItem,
  LoadingState,
  ProgressBar,
  Screen,
  ScreenHeader,
  TextField,
  isIconName,
} from "@/components/ui";
import * as legacy from "@/components/ui/FlashCard";
import i18n from "@/i18n";
import { lightPaperTheme } from "@/theme/paperTheme";
import { tokens } from "@/theme/tokens";
import { fireEvent, render, screen } from "@testing-library/react-native";
import type React from "react";
import { Text } from "react-native";
import { PaperProvider } from "react-native-paper";

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn() }),
}));

function withTheme(node: React.ReactElement) {
  return <PaperProvider theme={lightPaperTheme}>{node}</PaperProvider>;
}

describe("tokens", () => {
  it("uses a 4pt spacing scale", () => {
    for (const value of Object.values(tokens.spacing)) {
      if (value > 2) expect(value % 4).toBe(0);
    }
  });

  it("keeps line heights tall enough for Thai diacritics", () => {
    for (const style of Object.values(tokens.typography)) {
      expect(style.lineHeight / style.fontSize).toBeGreaterThanOrEqual(1.3);
    }
  });
});

describe("Icon names", () => {
  it("recognizes glyphs of the icon set and rejects other strings", () => {
    expect(isIconName("camera-outline")).toBe(true);
    expect(isIconName("not-a-real-icon")).toBe(false);
    expect(isIconName(42)).toBe(false);
  });
});

describe("Button", () => {
  it("does not leak a rejected async press handler", async () => {
    const onPress = jest.fn().mockRejectedValue(new Error("network"));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    await render(withTheme(<Button label="Save" onPress={onPress} />));

    await fireEvent.press(screen.getByRole("button", { name: "Save" }));

    expect(onPress).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("uses the error color for destructive actions", async () => {
    await render(withTheme(<Button variant="destructive" label="Delete" onPress={jest.fn()} />));
    expect(screen.getByText("Delete")).toHaveStyle({ color: lightPaperTheme.colors.onError });
  });
});

describe("IconButton", () => {
  it("is labelled and pressable", async () => {
    const onPress = jest.fn();
    await render(
      withTheme(<IconButton icon="close" accessibilityLabel="Close" onPress={onPress} />),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Close" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("EmptyState", () => {
  it("renders the title, description and action", async () => {
    const onAction = jest.fn();
    await render(
      withTheme(
        <EmptyState
          icon="camera-outline"
          title="No sources"
          description="Scan your notes to get started"
          actionLabel="Scan"
          onAction={onAction}
        />,
      ),
    );

    expect(screen.getByText("No sources")).toBeTruthy();
    expect(screen.getByText("Scan your notes to get started")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Scan" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("never renders a non-icon string as text", async () => {
    await render(withTheme(<EmptyState icon="legacy-glyph" title="Empty" />));
    expect(screen.queryByText("legacy-glyph")).toBeNull();
  });

  it("does not repeat a description that equals the title", async () => {
    await render(withTheme(<EmptyState title="Nothing yet" description="Nothing yet" />));
    expect(screen.getAllByText("Nothing yet")).toHaveLength(1);
  });
});

describe("Card and ListItem", () => {
  it("makes a card pressable only when it has a handler", async () => {
    const onPress = jest.fn();
    const tree = await render(
      withTheme(
        <Card>
          <Text>static</Text>
        </Card>,
      ),
    );
    expect(screen.queryByRole("button")).toBeNull();

    await tree.rerender(
      withTheme(
        <Card onPress={onPress} accessibilityLabel="Open">
          <Text>pressable</Text>
        </Card>,
      ),
    );
    await fireEvent.press(screen.getByRole("button", { name: "Open" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it("renders a list item with title and subtitle and reports presses", async () => {
    const onPress = jest.fn();
    await render(
      withTheme(
        <ListItem
          leading="file-document-outline"
          title="Biology"
          subtitle="12 pages"
          onPress={onPress}
        />,
      ),
    );

    expect(screen.getByText("Biology")).toBeTruthy();
    expect(screen.getByText("12 pages")).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "Biology, 12 pages" }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});

describe("Badge", () => {
  it("uses the container colors of its tone", async () => {
    await render(withTheme(<Badge label="Ready" tone="success" testID="badge" />));
    expect(screen.getByTestId("badge")).toHaveStyle({
      backgroundColor: lightPaperTheme.colors.successContainer,
    });
  });
});

describe("Screen and ScreenHeader", () => {
  it("renders without a safe-area provider", async () => {
    await render(
      withTheme(
        <Screen scroll header={<ScreenHeader title="Library" />}>
          <Text>body</Text>
        </Screen>,
      ),
    );
    expect(screen.getByText("Library")).toBeTruthy();
    expect(screen.getByText("body")).toBeTruthy();
  });

  it("shows a labelled back button", async () => {
    const onBack = jest.fn();
    await render(withTheme(<ScreenHeader title="Source" onBack={onBack} />));

    await fireEvent.press(screen.getByRole("button", { name: i18n.t("ui.back") }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe("LoadingState and ProgressBar", () => {
  it("announces the loading label", async () => {
    await render(withTheme(<LoadingState />));
    expect(screen.getByText(i18n.t("common.loading"))).toBeTruthy();
  });

  it("clamps the progress value", async () => {
    await render(withTheme(<ProgressBar value={1.7} />));
    expect(screen.getByRole("progressbar").props.accessibilityValue).toEqual({
      min: 0,
      max: 100,
      now: 100,
    });
  });
});

describe("TextField", () => {
  it("shows the error instead of the helper text", async () => {
    const tree = await render(withTheme(<TextField label="Title" helperText="Optional" />));
    expect(screen.getByText("Optional")).toBeTruthy();

    await tree.rerender(
      withTheme(<TextField label="Title" helperText="Optional" error="Required" />),
    );
    expect(screen.getByText("Required")).toBeTruthy();
    expect(screen.queryByText("Optional")).toBeNull();
  });
});

describe("ConfirmDialog", () => {
  it("requires the confirmation text and tolerates trailing spaces", async () => {
    const onConfirm = jest.fn();
    await render(
      withTheme(
        <ConfirmDialog
          visible
          title="Delete"
          message="This cannot be undone"
          requiredConfirmText="DELETE"
          isDestructive
          onConfirm={onConfirm}
          onCancel={jest.fn()}
        />,
      ),
    );

    expect(screen.getByText(i18n.t("ui.typeToConfirm", { text: "DELETE" }))).toBeTruthy();
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(onConfirm).not.toHaveBeenCalled();

    await fireEvent.changeText(screen.getByTestId("confirm-dialog-input"), "DELETE ");
    await fireEvent.press(screen.getByTestId("confirm-dialog-confirm"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("blocks cancelling while the action is running", async () => {
    const onCancel = jest.fn();
    await render(
      withTheme(
        <ConfirmDialog
          visible
          loading
          title="Delete"
          message="Deleting"
          onConfirm={jest.fn()}
          onCancel={onCancel}
        />,
      ),
    );

    await fireEvent.press(screen.getByTestId("confirm-dialog-cancel"));
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByTestId("confirm-dialog-confirm").props.accessibilityState).toMatchObject({
      busy: true,
    });
  });
});

describe("legacy import paths", () => {
  it("keep re-exporting the moved components", () => {
    expect(typeof legacy.FlashCard).toBe("function");
    expect(typeof require("@/components/ui/ChatBubble").ChatBubble).toBe("function");
    expect(typeof require("@/components/ui/SourceRefChip").SourceRefChip).toBe("function");
    expect(typeof require("@/components/ui/QuizVerdict").QuizVerdict).toBe("function");
    expect(typeof require("@/components/ui/RatingButtons").ratingLabel).toBe("function");
  });
});

// Rendering is slow on a cold, shared test runner.
jest.setTimeout(30000);
