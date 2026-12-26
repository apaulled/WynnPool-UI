import { describe, expect, it } from "vitest";
import {
  chartData,
  matchesRewardFilters,
  oddsSummary,
  poolLabel,
  rewardLabel,
  type RewardFilterSelection,
} from "./format";
import type { GraphSeries, OddsPool } from "./types";

describe("format helpers", () => {
  it("matches rewards against selected tiers, no-tier, and Ward filters", () => {
    const selected: RewardFilterSelection = {
      unique: false,
      rare: true,
      legendary: false,
      fabled: false,
      mythic: false,
      noTier: false,
      ward: true,
    };

    expect(matchesRewardFilters({ name: "Relic", type: "ITEM", tier: "RARE" }, selected)).toBe(true);
    expect(matchesRewardFilters({ name: "Relic", type: "ITEM", tier: "UNIQUE" }, selected)).toBe(false);
    expect(matchesRewardFilters({ name: "Orange Ward", type: "ITEM", tier: null }, selected)).toBe(true);
    expect(matchesRewardFilters({ name: "Orange Ward Extra", type: "ITEM", tier: null }, selected)).toBe(false);
  });

  it("does not match rewards when all filters are unchecked", () => {
    const selected: RewardFilterSelection = {
      unique: false,
      rare: false,
      legendary: false,
      fabled: false,
      mythic: false,
      noTier: false,
      ward: false,
    };

    expect(matchesRewardFilters({ name: "Relic", type: "ITEM", tier: "RARE" }, selected)).toBe(false);
    expect(matchesRewardFilters({ name: "Relic", type: "ITEM", tier: null }, selected)).toBe(false);
  });

  it("creates chronologically ordered chart points and fills absent pool data with zero", () => {
    const series: GraphSeries[] = [
      {
        id: "camp-a-relic",
        label: "Camp A",
        type: "camp",
        internalName: "camp-a",
        reward: { name: "Relic", type: "ITEM", tier: "MYTHIC" },
        points: [
          { date: "2026-01-10", value: 1 },
          { date: "2026-01-03", value: 2 },
        ],
      },
      {
        id: "camp-b-relic",
        label: "Camp B",
        type: "camp",
        internalName: "camp-b",
        reward: { name: "Relic", type: "ITEM", tier: "MYTHIC" },
        points: [{ date: "2026-01-10", value: 3 }],
      },
    ];

    expect(chartData(series)).toEqual([
      { date: "2026-01-03", "camp-a-relic": 2, "camp-b-relic": 0 },
      { date: "2026-01-10", "camp-a-relic": 1, "camp-b-relic": 3 },
    ]);
  });

  it("formats pool and reward labels and summarizes odds pools", () => {
    const pool: OddsPool = {
      type: "raid",
      internalName: "nameless",
      recorded_weeks: 1,
      rewards: [
        {
          name: "Tome",
          type: "TOME",
          tier: "RARE",
          weeks_present: 1,
          appearance_probability: 1,
          appearance_percent: 100,
          total_amount: 2,
          amount_share_per_week: 2,
        },
      ],
    };

    expect(poolLabel(pool)).toBe("Raid · nameless");
    expect(rewardLabel(pool.rewards[0])).toBe("Tome · Rare · tome");
    expect(oddsSummary([pool])).toEqual({ pools: 1, rewards: 1 });
  });
});
