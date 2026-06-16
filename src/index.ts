import { fetchPharosPools } from './defillama';
import { getChainInfo } from './rpc';
import { MonitorResult } from './types';

async function monitor(threshold: number = 5): Promise<MonitorResult> {
  const [opportunities, chainInfo] = await Promise.all([
    fetchPharosPools(threshold),
    getChainInfo(),
  ]);

  const sorted = opportunities.sort((a, b) => b.apy - a.apy);

  return {
    threshold,
    timestamp: new Date().toISOString(),
    chain: `Pharos (block ${chainInfo.blockNumber}, chainId ${chainInfo.chainId})`,
    opportunities: sorted,
    totalFound: sorted.length,
  };
}

async function main() {
  const thresholdArg = process.argv[2];
  const threshold = thresholdArg ? parseFloat(thresholdArg) : 5;

  if (isNaN(threshold) || threshold < 0) {
    console.error('Usage: ts-node src/index.ts [threshold_percent]');
    console.error('Example: ts-node src/index.ts 10');
    process.exit(1);
  }

  console.log(`Scanning Pharos Network for yield opportunities above ${threshold}%...\n`);

  const result = await monitor(threshold);

  console.log(JSON.stringify(result, null, 2));

  console.log(`\n--- Summary ---`);
  console.log(`Chain: ${result.chain}`);
  console.log(`Threshold: ${result.threshold}%`);
  console.log(`Found: ${result.totalFound} opportunities`);

  if (result.opportunities.length > 0) {
    console.log(`\nTop opportunities:`);
    result.opportunities.slice(0, 5).forEach((op, i) => {
      console.log(`  ${i + 1}. ${op.protocol} | ${op.pool} | APY: ${op.apy.toFixed(2)}% | TVL: $${op.tvlUsd.toLocaleString()} | Risk: ${op.riskLevel}`);
    });
  } else {
    console.log(`\nNo opportunities found above ${threshold}% on Pharos Network.`);
  }
}

main().catch((err) => {
  console.error('Error:', err.message);
  process.exit(1);
});
