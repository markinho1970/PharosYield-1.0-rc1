import { DefiLlamaPool, YieldOpportunity } from './types';

const DEFILLAMA_YIELDS_URL = 'https://yields.llama.fi/pools';
const PHAROS_CHAIN_NAMES = ['Pharos', 'pharos'];
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

let cache: { data: DefiLlamaPool[]; expiresAt: number } | null = null;

function assessRisk(pool: DefiLlamaPool): 'low' | 'medium' | 'high' {
  let score = 0;

  // APY signal — unrealistically high yields are a red flag
  if (pool.apy > 200) score += 3;
  else if (pool.apy > 50) score += 1;

  // Reward inflation — reward-driven APY is unsustainable and easily manipulated
  if (pool.apyReward != null && pool.apy > 0) {
    const rewardRatio = pool.apyReward / pool.apy;
    if (rewardRatio > 0.8) score += 2;
    else if (rewardRatio > 0.5) score += 1;
  }

  // TVL signal
  if (pool.tvlUsd < 50_000) score += 2;
  else if (pool.tvlUsd < 500_000) score += 1;

  // Suspicious combo: high TVL + high APY is a classic malicious pool pattern
  if (pool.tvlUsd > 1_000_000 && pool.apy > 50) score += 1;

  if (score >= 4) return 'high';
  if (score >= 2) return 'medium';
  return 'low';
}

async function fetchAllPools(): Promise<DefiLlamaPool[]> {
  const now = Date.now();
  if (cache && cache.expiresAt > now) return cache.data;

  const response = await fetch(DEFILLAMA_YIELDS_URL);
  if (!response.ok) throw new Error(`DeFiLlama API error: ${response.status}`);

  const json = await response.json() as { data: DefiLlamaPool[] };
  cache = { data: json.data, expiresAt: now + CACHE_TTL_MS };
  return json.data;
}

export async function fetchPharosPools(threshold: number): Promise<YieldOpportunity[]> {
  const allPools = await fetchAllPools();

  const pharosPools = allPools.filter((pool) =>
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
