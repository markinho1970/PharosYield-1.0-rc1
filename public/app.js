let currentFilter = 'all';
let allOpportunities = [];
let autoRefreshTimer = null;
let threshold = 1.0;

async function fetchYields() {
  const btn = document.getElementById('refreshBtn');
  btn.classList.add('spinning');
  document.getElementById('loadingState').classList.remove('hidden');
  document.getElementById('poolsGrid').classList.add('hidden');
  document.getElementById('emptyState').classList.add('hidden');

  try {
    const res = await fetch(`/api/yields?threshold=0`);
    const data = await res.json();

    if (!data.success) throw new Error(data.error);

    allOpportunities = data.opportunities || [];

    document.getElementById('blockNum').textContent = Number(data.chain.blockNumber).toLocaleString();
    document.getElementById('statusText').textContent = `Chain ID ${data.chain.chainId}`;
    document.querySelector('.status-dot').classList.remove('offline');

    updateStats();
    renderCards();

    document.getElementById('statTime').textContent = new Date(data.timestamp).toLocaleTimeString();
  } catch (err) {
    document.getElementById('statusText').textContent = 'Offline';
    document.querySelector('.status-dot').classList.add('offline');
    console.error(err);
  } finally {
    btn.classList.remove('spinning');
    document.getElementById('loadingState').classList.add('hidden');
  }
}

async function fetchStats() {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    if (data.status === 'online') {
      document.getElementById('blockNum').textContent = Number(data.blockNumber).toLocaleString();
      document.getElementById('statusText').textContent = `Chain ID ${data.chainId}`;
    }
  } catch {}
}

function updateStats() {
  const filtered = getFiltered();
  const visible = filtered.filter(o => o.apy >= threshold);

  document.getElementById('statCount').textContent = visible.length;

  if (visible.length > 0) {
    const best = Math.max(...visible.map(o => o.apy));
    document.getElementById('statBest').textContent = best.toFixed(2) + '%';
    const tvl = visible.reduce((s, o) => s + o.tvlUsd, 0);
    document.getElementById('statTvl').textContent = '$' + formatNum(tvl);
  } else {
    document.getElementById('statBest').textContent = '—';
    document.getElementById('statTvl').textContent = '—';
  }
}

function getFiltered() {
  let list = allOpportunities.filter(o => o.apy >= threshold);
  if (currentFilter !== 'all') list = list.filter(o => o.riskLevel === currentFilter);
  return list;
}

function renderCards() {
  const grid = document.getElementById('poolsGrid');
  const empty = document.getElementById('emptyState');
  const items = getFiltered();

  updateStats();

  if (items.length === 0) {
    grid.classList.add('hidden');
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = items.map(op => cardHTML(op)).join('');
  grid.classList.remove('hidden');

  grid.querySelectorAll('.pool-card').forEach(card => {
    card.addEventListener('mousemove', e => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100) + '%');
      card.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100) + '%');
    });
  });
}

function cardHTML(op) {
  const apyChange = op.apyPct1D != null
    ? `<span style="color:${op.apyPct1D >= 0 ? 'var(--green)' : 'var(--red)'}; font-size:12px; margin-left:6px">${op.apyPct1D >= 0 ? '▲' : '▼'} ${Math.abs(op.apyPct1D).toFixed(2)}%</span>`
    : '';

  return `
  <div class="pool-card">
    <div class="pool-header">
      <div>
        <div class="pool-name">${op.pool}</div>
        <div class="pool-protocol">${op.protocol}</div>
      </div>
      <span class="risk-badge risk-${op.riskLevel}">${op.riskLevel}</span>
    </div>
    <div class="pool-apy">
      <span class="apy-num">${op.apy.toFixed(2)}</span>
      <span class="apy-label">% APY ${apyChange}</span>
    </div>
    <div class="pool-metrics">
      <div class="metric">
        <div class="metric-label">TVL</div>
        <div class="metric-val">$${formatNum(op.tvlUsd)}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Base APY</div>
        <div class="metric-val">${op.apyBase.toFixed(2)}%</div>
      </div>
      <div class="metric">
        <div class="metric-label">Reward APY</div>
        <div class="metric-val">${op.apyReward != null ? op.apyReward.toFixed(2) + '%' : '—'}</div>
      </div>
      <div class="metric">
        <div class="metric-label">Chain</div>
        <div class="metric-val">${op.chain}</div>
      </div>
    </div>
    <div class="pool-footer">
      <span class="source-tag"><span class="source-dot"></span>${op.source === 'defillama' ? 'DeFiLlama' : 'On-chain'}</span>
      <a class="explorer-link" href="https://pharosscan.xyz" target="_blank">View on Explorer ↗</a>
    </div>
  </div>`;
}

function formatNum(n) {
  if (n >= 1e9) return (n / 1e9).toFixed(2) + 'B';
  if (n >= 1e6) return (n / 1e6).toFixed(2) + 'M';
  if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
  return n.toFixed(0);
}

function updateThreshold(val) {
  threshold = parseFloat(val);
  document.getElementById('thresholdVal').textContent = threshold.toFixed(1) + '%';
  renderCards();
}

function setFilter(filter, el) {
  currentFilter = filter;
  document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
  el.classList.add('active');
  renderCards();
}

function toggleAutoRefresh(enabled) {
  if (autoRefreshTimer) { clearInterval(autoRefreshTimer); autoRefreshTimer = null; }
  if (enabled) autoRefreshTimer = setInterval(fetchYields, 30000);
}

setInterval(fetchStats, 10000);
fetchYields();
