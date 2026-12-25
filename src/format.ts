import type { GraphSeries, OddsPool, PoolFilter, RewardFilter } from "./types";

export const SERIES_COLORS = [
  "#64dfad",
  "#69b9ff",
  "#f2c56b",
  "#c59bff",
  "#ff8e83",
  "#7fe0e8",
  "#ffa96b",
  "#e698cd",
  "#b9d674",
  "#a5aaff",
];

export function poolLabel(pool: PoolFilter | OddsPool): string {
  return `${pool.type === "camp" ? "Camp" : "Raid"} · ${pool.internalName}`;
}

export function rewardLabel(reward: RewardFilter): string {
  const tier = reward.tier ? ` · ${capitalize(reward.tier)}` : "";
  return `${reward.name}${tier} · ${reward.type.toLowerCase()}`;
}

export function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

export function chartData(series: GraphSeries[]) {
  const dates = new Set(series.flatMap((item) => item.points.map((point) => point.date)));
  return [...dates]
    .sort()
    .map((date) => {
      const point: Record<string, string | number> = { date };
      for (const item of series) {
        point[item.id] =
          item.points.find((seriesPoint) => seriesPoint.date === date)?.value ?? 0;
      }
      return point;
    });
}

export function oddsSummary(pools: OddsPool[]) {
  return pools.reduce(
    (summary, pool) => ({
      pools: summary.pools + 1,
      rewards: summary.rewards + pool.rewards.length,
    }),
    { pools: 0, rewards: 0 },
  );
}
