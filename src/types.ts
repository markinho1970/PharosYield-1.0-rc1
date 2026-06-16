export interface YieldOpportunity {
  protocol: string;
  pool: string;
  chain: string;
  tokens: string[];
  apy: number;
  apyBase: number;
  apyReward: number | null;
  tvlUsd: number;
  riskLevel: 'low' | 'medium' | 'high';
  source: 'defillama' | 'onchain';
  poolAddress?: string;
}

export interface MonitorResult {
  threshold: number;
  timestamp: string;
  chain: string;
  opportunities: YieldOpportunity[];
  totalFound: number;
}

export interface DefiLlamaPool {
  chain: string;
  project: string;
  symbol: string;
  tvlUsd: number;
  apy: number;
  apyBase?: number;
  apyReward?: number;
  pool: string;
  underlyingTokens?: string[];
}
