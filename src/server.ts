import express from 'express';
import cors from 'cors';
import https from 'https';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fetchPharosPools } from './defillama';
import { getChainInfo } from './rpc';

const app = express();
const PORT = 4020;

const SSL_CERT = path.join(__dirname, '../ssl/cert.pem');
const SSL_KEY  = path.join(__dirname, '../ssl/key.pem');

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../public')));

// Redireciona HTTP → HTTPS
app.use((req, res, next) => {
  if (!req.secure) {
    return res.redirect(301, `https://${req.headers.host}${req.url}`);
  }
  next();
});

app.get('/api/yields', async (req, res) => {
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
    url: 'https://192.168.1.66:4020',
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
      { protocol: 'JSONRPC', url: 'https://192.168.1.66:4020/rpc' },
      { protocol: 'REST', url: 'https://192.168.1.66:4020/api/yields' },
    ],
    security: { readOnly: true, noPrivateKeys: true, noUserData: true },
    network: { name: 'Pharos Pacific Ocean Mainnet', chainId: 1672 },
  });
});

// JSON-RPC 2.0 endpoint — standard A2A invocation
app.post('/rpc', async (req, res) => {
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

if (fs.existsSync(SSL_CERT) && fs.existsSync(SSL_KEY)) {
  const sslOptions = {
    cert: fs.readFileSync(SSL_CERT),
    key: fs.readFileSync(SSL_KEY),
  };
  https.createServer(sslOptions, app).listen(PORT, () => {
    console.log(`PharosYield running at https://localhost:${PORT}`);
  });
} else {
  http.createServer(app).listen(PORT, () => {
    console.log(`PharosYield running at http://localhost:${PORT} (no SSL)`);
  });
}
