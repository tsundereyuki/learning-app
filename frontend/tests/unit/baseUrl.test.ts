import { expoDevelopmentHost, resolveApiBaseUrl } from "@/api/baseUrl";

describe("resolveApiBaseUrl", () => {
  it("routes local development APIs through the reachable Metro port when enabled", () => {
    expect(
      resolveApiBaseUrl("http://127.0.0.1:3000", {
        isDevelopment: true,
        expoHostUri: "192.168.1.41:8081",
        useExpoProxy: true,
      }),
    ).toBe("http://192.168.1.41:8081/__study_api");
    expect(
      resolveApiBaseUrl("http://localhost:3000", {
        isDevelopment: true,
        expoHostUri: "https://metro.example.test",
        useExpoProxy: true,
      }),
    ).toBe("https://metro.example.test/__study_api");
  });

  it("preserves production, explicit API hosts, and custom backend ports with proxy enabled", () => {
    const options = { isDevelopment: true, expoHostUri: "192.168.1.41:8081", useExpoProxy: true };
    expect(resolveApiBaseUrl("https://learning-app-api.rynni.cc", options)).toBe(
      "https://learning-app-api.rynni.cc",
    );
    expect(resolveApiBaseUrl("http://localhost:4000", options)).toBe("http://192.168.1.41:4000");
    expect(resolveApiBaseUrl("http://localhost:3000", { ...options, isDevelopment: false })).toBe(
      "http://localhost:3000",
    );
  });

  it("uses the Expo host for a loopback API on a physical development device", () => {
    expect(
      resolveApiBaseUrl("http://127.0.0.1:3000", {
        isDevelopment: true,
        expoHostUri: "192.168.1.42:8081",
      }),
    ).toBe("http://192.168.1.42:3000");
  });

  it("also handles localhost and full Expo URLs", () => {
    expect(
      resolveApiBaseUrl("http://localhost:3000/", {
        isDevelopment: true,
        expoHostUri: "http://10.0.0.8:8081",
      }),
    ).toBe("http://10.0.0.8:3000");
  });

  it("does not rewrite an explicit API host", () => {
    expect(
      resolveApiBaseUrl("https://api.example.com", {
        isDevelopment: true,
        expoHostUri: "192.168.1.42:8081",
      }),
    ).toBe("https://api.example.com");
  });

  it("does not rewrite production configuration", () => {
    expect(
      resolveApiBaseUrl("http://127.0.0.1:3000", {
        isDevelopment: false,
        expoHostUri: "192.168.1.42:8081",
      }),
    ).toBe("http://127.0.0.1:3000");
  });
});

describe("expoDevelopmentHost", () => {
  it("returns null for missing or invalid host data", () => {
    expect(expoDevelopmentHost(undefined)).toBeNull();
    expect(expoDevelopmentHost("not a host:still not a port")).toBeNull();
  });
});
