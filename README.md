# PharosYield

**DeFi Yield Monitor Skill for Pharos Network**

A reusable AI Agent Skill that monitors liquidity pools and lending markets on the [Pharos Network](https://pharos.xyz), returning ranked yield opportunities above a configurable APY threshold.

Built for the **Pharos Agent Carnival Hackathon** — Anvita Flow Skill Summit.

---

## What it does

Any AI Agent can invoke PharosYield to get real-time DeFi yield data on Pharos:

```
Agent: "Find yield opportunities above 5% on Pharos"
  → PharosYield queries Pharos chain + DeFiLlama
  → Returns ranked list with APY, TVL, risk level
Agent: executes strategy based on the data
```

## Data sources

| Source | What it provides |
|--------|-----------------|
| **Pharos RPC** `rpc.pharos.xyz` | Live block, on-chain balances |
| **DeFiLlama API** | Pool APYs, TVL, protocol data |

## Invoke via JSON-RPC

```bash
curl -X POST https://pharosyield.ekem.com.br:4020/rpc \
  -H "Content-Type: application/json" \
  -d '{"jsonrpc":"2.0","id":1,"method":"getYields","params":{"threshold":5}}'
```

## Agent Card

Discoverable by any A2A-compatible agent:
```
GET https://pharosyield.ekem.com.br:4020/.well-known/agent-card.json
```

## Tech stack

- **TypeScript + Node.js**
- **viem** — Pharos EVM queries
- **Express** — HTTPS API server
- **Pharos Chain ID:** 1672

## Security

Read-only skill. No private keys. No user data collected.
CertiK Skill Scanner compliant.

## Network

- **Chain:** Pharos Pacific Ocean Mainnet
- **Chain ID:** 1672
- **RPC:** https://rpc.pharos.xyz
- **Explorer:** https://pharosscan.xyz
