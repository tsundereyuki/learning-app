import { Text, TextInput } from "@/components/ui/Typography";
import { render, screen } from "@testing-library/react-native";

it.each([
  ["NoteSpark", "Poppins_600SemiBold"],
  ["ยินดีต้อนรับสู่ NoteSpark", "Kanit_600SemiBold"],
  ["92.5%", "JetBrainsMono_600SemiBold"],
  ["01:25", "JetBrainsMono_600SemiBold"],
])("uses the requested font for %s", async (content, fontFamily) => {
  await render(<Text style={{ fontWeight: "600" }}>{content}</Text>);
  expect(screen.getByText(content)).toHaveStyle({ fontFamily, fontWeight: "normal" });
});

it("preserves an explicitly selected formula font", async () => {
  await render(<Text style={{ fontFamily: "JetBrainsMono_400Regular" }}>E = mc²</Text>);
  expect(screen.getByText("E = mc²")).toHaveStyle({ fontFamily: "JetBrainsMono_400Regular" });
});

it("uses Thai for input placeholders and switches to English for typed content", async () => {
  const tree = await render(<TextInput placeholder="พิมพ์ข้อความ" value="" />);
  expect(screen.getByPlaceholderText("พิมพ์ข้อความ")).toHaveStyle({
    fontFamily: "Kanit_400Regular",
  });
  await tree.rerender(<TextInput placeholder="พิมพ์ข้อความ" value="NoteSpark" />);
  expect(screen.getByDisplayValue("NoteSpark")).toHaveStyle({
    fontFamily: "Poppins_400Regular",
  });
});

// Rendering is slow on a cold, shared test runner.
jest.setTimeout(30000);
