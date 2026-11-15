import { apiClient } from "../client";
import { ApiError } from "../errors";

export async function getClerkAvailability(): Promise<{ enabled: boolean }> {
  try {
    return (await apiClient.get("/auth/clerk/config")).data;
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return { enabled: false };
    throw error;
  }
}
