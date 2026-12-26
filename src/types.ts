export type PoolType = "camp" | "raid";

export interface RewardFilter {
  name: string;
  type: string;
  tier: string | null;
}

export interface PoolFilter {
  type: PoolType;
  internalName: string;
}

export interface GraphPoint {
  date: string;
  value: number;
}

export interface GraphSeries {
  id: string;
  label: string;
  type: PoolType;
  internalName: string;
  reward: RewardFilter;
  points: GraphPoint[];
}

export interface GraphResponse {
  weeks: string[];
  filters: {
    names: PoolFilter[];
    rewards: RewardFilter[];
  };
  series: GraphSeries[];
}

export interface OddsReward {
  name: string;
  type: string;
  tier: string | null;
  weeks_present: number;
  appearance_probability: number;
  appearance_percent: number;
  total_amount: number;
  amount_share_per_week: number;
}

export interface OddsPool {
  type: PoolType;
  internalName: string;
  recorded_weeks: number;
  rewards: OddsReward[];
}

export interface OddsResponse {
  recorded_weeks: number;
  pools: OddsPool[];
}
