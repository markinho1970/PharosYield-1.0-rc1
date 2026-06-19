import express from 'express';
import cors from 'cors';
import http from 'http';
import { fetchPharosPools } from './defillama';
import { getChainInfo } from './rpc';

const app = express();
const PORT = 4019; // nginx proxies 4020 SSL → 4019 HTTP

// Simple in-memory rate limiter: max 20 requests per minute per IP
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();
function rateLimit(req: express.Request, res: express.Response, next: express.NextFunction) {
  const ip = req.ip ?? 'unknown';
  const now = Date.now();
  const entry = rateLimitMap.get(ip);
  if (!entry || entry.resetAt < now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60_000 });
    return next();
  }
  if (entry.count >= 20) {
    return res.status(429).json({ error: 'Too many requests. Please wait before retrying.' });
  }
  entry.count++;
  return next();
}

app.use(cors());
app.use(express.json());
app.use(express.static(require('path').join(__dirname, '../public')));


app.get('/api/yields', rateLimit, async (req, res) => {
  try {
    const threshold = parseFloat(req.query.threshold as string) || 0;
    const [opportunities, chainInfo] = await Promise.all([
      fetchPharosPools(threshold),
      getChainInfo(),
    ]);
    res.json({
      success: true,
      threshold,
      timestamp: new Date().toISOString(),
      chain: { name: 'Pharos Pacific Ocean', blockNumber: chainInfo.blockNumber.toString(), chainId: chainInfo.chainId },
      opportunities: opportunities.sort((a, b) => b.apy - a.apy),
      totalFound: opportunities.length,
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/stats', async (req, res) => {
  try {
    const chainInfo = await getChainInfo();
    res.json({ blockNumber: chainInfo.blockNumber.toString(), chainId: chainInfo.chainId, rpc: 'https://rpc.pharos.xyz', status: 'online' });
  } catch (err: any) {
    res.status(500).json({ status: 'offline', error: err.message });
  }
});

// A2A Agent Card — discoverable by any A2A-compatible agent
app.get('/.well-known/agent-card.json', (_req, res) => {
  res.json({
    schemaVersion: '1.0',
    name: 'PharosYield',
    description: 'DeFi yield monitor for Pharos Network. Returns ranked yield opportunities across liquidity pools and lending markets.',
    version: '1.0.0',
    url: 'https://pharosyield.ekem.com.br:4020',
    skills: [
      {
        id: 'getYields',
        name: 'Get Yield Opportunities',
        description: 'Returns DeFi yield opportunities on Pharos Network above a given APY threshold, ranked by APY with risk assessment.',
        tags: ['defi', 'yield', 'pharos', 'apy', 'pools'],
        inputModes: ['application/json'],
        outputModes: ['application/json'],
        examples: [
          'Find yield opportunities above 5% on Pharos',
          'Best APY on Pharos right now',
          'Where can I earn on Pharos Network?',
        ],
      },
      {
        id: 'getStats',
        name: 'Get Chain Stats',
        description: 'Returns live Pharos Network stats: current block, chain ID, RPC status.',
        tags: ['pharos', 'chain', 'stats'],
        inputModes: ['application/json'],
        outputModes: ['application/json'],
      },
    ],
    endpoints: [
      { protocol: 'JSONRPC', url: 'https://pharosyield.ekem.com.br:4020/rpc' },
      { protocol: 'REST', url: 'https://pharosyield.ekem.com.br:4020/api/yields' },
    ],
    security: { readOnly: true, noPrivateKeys: true, noUserData: true },
    network: { name: 'Pharos Pacific Ocean Mainnet', chainId: 1672 },
  });
});

// JSON-RPC 2.0 endpoint — standard A2A invocation
app.post('/rpc', rateLimit, async (req, res) => {
  const { jsonrpc, id, method, params = {} } = req.body;

  if (jsonrpc !== '2.0') {
    return res.status(400).json({ jsonrpc: '2.0', id, error: { code: -32600, message: 'Invalid JSON-RPC version' } });
  }

  try {
    if (method === 'getYields') {
      const threshold = typeof params.threshold === 'number' ? params.threshold : 0;
      const [opportunities, chainInfo] = await Promise.all([
        fetchPharosPools(threshold),
        getChainInfo(),
      ]);
      const filtered = params.riskLevel
        ? opportunities.filter((o) => o.riskLevel === params.riskLevel)
        : opportunities;
      return res.json({
        jsonrpc: '2.0', id,
        result: {
          opportunities: filtered.sort((a, b) => b.apy - a.apy),
          totalFound: filtered.length,
          threshold,
          chain: 'Pharos Pacific Ocean',
          chainId: chainInfo.chainId,
          blockNumber: chainInfo.blockNumber.toString(),
          timestamp: new Date().toISOString(),
        },
      });
    }

    if (method === 'getStats') {
      const chainInfo = await getChainInfo();
      return res.json({
        jsonrpc: '2.0', id,
        result: { blockNumber: chainInfo.blockNumber.toString(), chainId: chainInfo.chainId, rpc: 'https://rpc.pharos.xyz', status: 'online' },
      });
    }

    return res.status(404).json({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method '${method}' not found` } });
  } catch (err: any) {
    return res.status(500).json({ jsonrpc: '2.0', id, error: { code: -32000, message: err.message } });
  }
});

http.createServer(app).listen(PORT, () => {
  console.log(`PharosYield running at http://0.0.0.0:${PORT} (public: https://pharosyield.ekem.com.br:4020)`);
});
