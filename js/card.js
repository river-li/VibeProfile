// js/card.js
const CardRenderer = {
  formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
    return num.toLocaleString();
  },

  formatMoney(num) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(num);
  },

  render(data, username) {
    const stats = Analyzer.analyze(data);

    // 1. Hero Section
    document.getElementById('hero-username').textContent = username || data.username || 'vibe-coder';
    document.getElementById('hero-avatar').textContent = (username || data.username || 'V')[0].toUpperCase();
    
    // Tagline date
    const d = new Date(stats.firstSessionDate);
    document.getElementById('hero-tagline').textContent = `Vibe coding since ${d.toLocaleDateString(undefined, {month: 'long', year: 'numeric'})}`;
    
    // Badges
    const badgesHtml = Object.keys(stats.providerStats)
      .filter(k => stats.providerStats[k].tokens > 0)
      .map(k => `<span class="badge badge--${k}">${k}</span>`)
      .join('');
    document.getElementById('hero-badges').innerHTML = badgesHtml;

    // Summary Stats
    document.getElementById('hero-stats').innerHTML = `
      <div class="hero-stat fade-in stagger-1">
        <div class="hero-stat__value">${this.formatNumber(stats.totalSessions)}</div>
        <div class="hero-stat__label">Total Sessions</div>
      </div>
      <div class="hero-stat fade-in stagger-2">
        <div class="hero-stat__value">${this.formatNumber(stats.totalMessages)}</div>
        <div class="hero-stat__label">Total Messages</div>
      </div>
      <div class="hero-stat fade-in stagger-3">
        <div class="hero-stat__value">${this.formatNumber(stats.totalTokens)}</div>
        <div class="hero-stat__label">Total Tokens</div>
      </div>
      <div class="hero-stat fade-in stagger-4">
        <div class="hero-stat__value hero-stat__value--gradient">${this.formatMoney(stats.totalCost)}</div>
        <div class="hero-stat__label">Est. API Cost</div>
      </div>
    `;

    // 2. Token Bars
    const maxTokens = Math.max(...Object.values(stats.providerStats).map(s => s.tokens));
    let barsHtml = '';
    for (const [provider, s] of Object.entries(stats.providerStats)) {
      if (s.tokens > 0) {
        const percent = (s.tokens / maxTokens) * 100;
        barsHtml += `
          <div class="token-bar">
            <div class="token-bar__label">${provider.charAt(0).toUpperCase() + provider.slice(1)}</div>
            <div class="token-bar__track">
              <div class="token-bar__fill token-bar__fill--${provider}" style="width: ${percent}%">
                ${this.formatNumber(s.tokens)}
              </div>
            </div>
          </div>
        `;
      }
    }
    document.getElementById('token-bars').innerHTML = barsHtml;

    // 3. Donut Legend
    let legendHtml = '';
    const totalT = stats.totalTokens || 1;
    for (const [provider, s] of Object.entries(stats.providerStats)) {
      if (s.tokens > 0) {
        const pct = ((s.tokens / totalT) * 100).toFixed(1);
        legendHtml += `
          <div class="donut-legend__item">
            <div class="donut-legend__color" style="background: ${ChartEngine.colors[provider]}"></div>
            <span class="donut-legend__text">${provider.charAt(0).toUpperCase() + provider.slice(1)}</span>
            <span class="donut-legend__value">${pct}%</span>
          </div>
        `;
      }
    }
    document.getElementById('donut-legend').innerHTML = legendHtml;

    // 4. Cost Data
    document.getElementById('cost-body').innerHTML = `
      <div class="cost-banner">
        <div class="cost-banner__amount">${this.formatMoney(stats.totalCost)}</div>
        <div class="cost-banner__period">total</div>
      </div>
      <div class="cost-breakdown">
        ${Object.entries(stats.providerStats).filter(([k,v]) => v.cost>0).map(([k,v]) => `
          <div class="cost-breakdown__item">
            <div class="cost-breakdown__value">${this.formatMoney(v.cost)}</div>
            <div class="cost-breakdown__label">${k}</div>
          </div>
        `).join('')}
      </div>
      <div class="cost-disclaimer">
        * Estimated based on public API on-demand pricing. 
        Actual cost may be $0 if using a flat subscription (e.g. Claude Max / GitHub Copilot).
      </div>
    `;

    // 5. Model Breakdown
    const modelHtml = stats.models.slice(0, 5).map(m => `
      <li class="model-list__item">
        <div class="model-list__name">
          <div class="model-list__dot" style="background: ${ChartEngine.colors[m.provider]}"></div>
          ${m.name}
        </div>
        <div class="model-list__tokens">${this.formatNumber(m.tokens)}</div>
      </li>
    `).join('');
    document.getElementById('model-body').innerHTML = `<ul class="model-list">${modelHtml}</ul>`;

    // 6. Draw Charts
    // Ensure canvas elements are visible before drawing
    setTimeout(() => {
      ChartEngine.drawHeatmap('heatmap-canvas', stats.dailyActivity);
      ChartEngine.drawDonut('donut-chart', stats.providerStats);
      ChartEngine.drawHourChart('hour-chart', stats.hourDist);
    }, 100);
  }
};
