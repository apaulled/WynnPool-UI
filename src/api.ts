import type { GraphResponse, OddsResponse, PoolType } from "./types";

const API_URL = (import.meta.env.VITE_API_URL ?? "http://localhost:8000").replace(
  /\/$/,
  "",
);

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`);
  if (!response.ok) {
    throw new Error(`Backend returned ${response.status} ${response.statusText}`);
  }
  return (await response.json()) as T;
}

export function getGraph(params: {
  name?: string;
  reward?: string;
  type?: PoolType | "all";
}): Promise<GraphResponse> {
  const search = new URLSearchParams();
  if (params.name) search.set("name", params.name);
  if (params.reward) search.set("reward", params.reward);
  if (params.type && params.type !== "all") search.set("type", params.type);
  const query = search.size > 0 ? `?${search.toString()}` : "";
  return getJson(`/api/views/graph${query}`);
}

export function getOdds(params: {
  type?: PoolType | "all";
}): Promise<OddsResponse> {
  const search = new URLSearchParams();
  if (params.type && params.type !== "all") search.set("type", params.type);
  const query = search.size > 0 ? `?${search.toString()}` : "";
  return getJson(`/api/views/odds${query}`);
}
