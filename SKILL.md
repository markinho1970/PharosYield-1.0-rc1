---
name: pharos-yield
description: >
  DeFi yield monitor for Pharos Network. Returns ranked yield opportunities
  across liquidity pools and lending markets above a specified APY threshold.
  Invoke when the user asks about yields, APY, DeFi opportunities, or best
  returns on Pharos Network.
version: 1.0.0
license: MIT
author: PharosYield
triggers:
  - pharos yield
  - best apy pharos
  - defi opportunities pharos
  - yield monitor
  - pharos pools
  - where to earn on pharos
  - pharos returns
  - find yield pharos
requires: []
metadata:
  chain: Pharos Pacific Ocean Mainnet
  chainId: 1672
  rpc: https://rpc.pharos.xyz
  endpoint: https://pharosyield.ekem.com.br:4020
  agentCard: https://pharosyield.ekem.com.br:4020/.well-known/agent-card.json
  certik: pending
---

# PharosYield — DeFi Yield Monitor

Monitors DeFi liquidity pools and lending markets on **Pharos Network**,
returning ranked yield opportunities above a configurable APY threshold.

## When to invoke

Invoke this skill whenever:
- User asks "where can I earn yield on Pharos?"
- User asks "what is the best APY on Pharos right now?"
- An Agent needs yield data to decide asset allocation on Pharos
- An Agent wants to compare risk-adjusted returns across Pharos protocols

## Capability index

| Need | Action |
|------|--------|
| List all yields above a threshold | Call `getYields` with `threshold` param |
| Get live chain status | Call `getStats` |
| Find low-risk pools only | Call `getYields` with `riskLevel: "low"` |

## JSON-RPC interface

**Endpoint:** `POST https://pharosyield.ekem.com.br:4020/rpc`

### getYields

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "getYields",
  "params": {
    "threshold": 5,
    "riskLevel": "low"
  }
}
```

**Response:**
```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": {
    "opportunities": [
      {
        "protocol": "centrifuge-protocol",
        "pool": "USDC",
        "apy": 3.04,
        "tvlUsd": 15068527,
        "riskLevel": "low",
        "chain": "Pharos"
      }
    ],
    "totalFound": 1,
    "chain": "Pharos Pacific Ocean",
    "timestamp": "2026-06-16T15:00:00Z"
  }
}
```

### getStats

```json
{
  "jsonrpc": "2.0",
  "id": 2,
  "method": "getStats",
  "params": {}
}
```

## Data sources

- **Primary:** DeFiLlama Yields API — indexes Pharos chain pools
- **Secondary:** Pharos RPC (`https://rpc.pharos.xyz`) — live block data

## Risk assessment

| Level | Criteria |
|-------|----------|
| `low` | TVL > $500k |
| `medium` | TVL $50k–$500k |
| `high` | TVL < $50k |

## Security

This skill is **read-only**. It does not:
- Execute transactions
- Request or store private keys
- Collect user data
- Write to filesystem

All network requests go to declared public endpoints only.
Compliant with CertiK Skill Scanner standards.
