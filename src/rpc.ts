import { createPublicClient, http, formatUnits } from 'viem';

const pharosChain = {
  id: 1672,
  name: 'Pharos Pacific Ocean Mainnet',
  nativeCurrency: { name: 'PROS', symbol: 'PROS', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc.pharos.xyz'] },
    public: { http: ['https://rpc.pharos.xyz'] },
  },
} as const;

export const pharosClient = createPublicClient({
  chain: pharosChain,
  transport: http('https://rpc.pharos.xyz'),
});

export async function getChainInfo(): Promise<{ blockNumber: bigint; chainId: number }> {
  const [blockNumber, chainId] = await Promise.all([
    pharosClient.getBlockNumber(),
    pharosClient.getChainId(),
  ]);
  return { blockNumber, chainId };
}

export async function getTokenBalance(
  tokenAddress: `0x${string}`,
  walletAddress: `0x${string}`
): Promise<string> {
  const balance = await pharosClient.readContract({
    address: tokenAddress,
    abi: [
      {
        inputs: [{ name: 'account', type: 'address' }],
        name: 'balanceOf',
        outputs: [{ name: '', type: 'uint256' }],
        stateMutability: 'view',
        type: 'function',
      },
    ],
    functionName: 'balanceOf',
    args: [walletAddress],
  });
  return formatUnits(balance as bigint, 18);
}
