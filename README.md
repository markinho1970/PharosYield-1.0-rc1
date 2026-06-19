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

## Risk Assessment

PharosYield uses a multi-signal risk model to protect agents from malicious pools — including scam pools that inflate TVL to appear safe.

Each pool is scored across four independent signals:

| Signal | What it detects |
|--------|----------------|
| **APY level** | APY > 200% flagged as suspicious; APY > 50% adds risk |
| **Reward inflation** | If reward APY represents > 80% of total APY, yield is unsustainable |
| **TVL size** | Low TVL pools carry higher risk of low liquidity or exit |
| **TVL + APY combo** | High TVL with high APY is a classic malicious pool pattern |

A pool with artificially inflated TVL and a flashy APY will score high risk — not low risk — regardless of pool size.

> **v1.1.0 — June 2026:** Risk model upgraded from single-factor (TVL only) to multi-signal scoring following security review feedback. DeFiLlama responses are now cached for 5 minutes and API endpoints are rate-limited to 20 requests/minute per IP.

## Network

- **Chain:** Pharos Pacific Ocean Mainnet
- **Chain ID:** 1672
- **RPC:** https://rpc.pharos.xyz
- **Explorer:** https://pharosscan.xyz
