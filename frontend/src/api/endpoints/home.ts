import { apiClient } from "../client";
import type { HomeResponse } from "../types";

export async function getHome(): Promise<HomeResponse> {
  const response = await apiClient.get<HomeResponse>("/home");
  return response.data;
}

export { getMeta } from "./meta";
