import { DefiLlamaPool, YieldOpportunity } from './types';

const DEFILLAMA_YIELDS_URL = 'https://yields.llama.fi/pools';
const PHAROS_CHAIN_NAMES = ['Pharos', 'pharos'];

function assessRisk(pool: DefiLlamaPool): 'low' | 'medium' | 'high' {
  if (pool.tvlUsd < 50000) return 'high';
  if (pool.tvlUsd < 500000) return 'medium';
  return 'low';
}

export async function fetchPharosPools(threshold: number): Promise<YieldOpportunity[]> {
  const response = await fetch(DEFILLAMA_YIELDS_URL);

  if (!response.ok) {
    throw new Error(`DeFiLlama API error: ${response.status}`);
  }

  const data = await response.json() as { data: DefiLlamaPool[] };

  const pharosPools = data.data.filter((pool) =>
    PHAROS_CHAIN_NAMES.includes(pool.chain) &&
    typeof pool.apy === 'number' &&
    pool.apy >= threshold &&
    pool.tvlUsd > 0
  );

  return pharosPools.map((pool): YieldOpportunity => ({
    protocol: pool.project,
    pool: pool.symbol,
    chain: 'Pharos',
    tokens: pool.underlyingTokens ?? pool.symbol.split('-'),
    apy: pool.apy,
    apyBase: pool.apyBase ?? pool.apy,
    apyReward: pool.apyReward ?? null,
    tvlUsd: pool.tvlUsd,
    riskLevel: assessRisk(pool),
    source: 'defillama',
    poolAddress: pool.pool,
  }));
}
