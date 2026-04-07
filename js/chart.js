// js/chart.js
const ChartEngine = {
  colors: {
    base: 'rgba(255, 255, 255, 0.05)',
    l1: 'rgba(16, 185, 129, 0.2)',
    l2: 'rgba(16, 185, 129, 0.4)',
    l3: 'rgba(16, 185, 129, 0.7)',
    l4: '#10b981',
    claude: '#f97316',
    codex: '#10b981',
    gemini: '#6366f1'
  },

  drawHeatmap(canvasId, dailyMap) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // GitHub style: 53 columns (weeks) x 7 rows (days)
    const weeks = 53;
    const days = 7;
    const cellSize = 12;
    const cellGap = 4;
    const width = weeks * (cellSize + cellGap);
    const height = days * (cellSize + cellGap) + 20; // 20px for month labels
    
    // Set high DPI canvas
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.scale(dpr, dpr);
    
    // Generate dates for the last year
    const today = new Date();
    const startDate = new Date(today);
    startDate.setDate(today.getDate() - (weeks * 7) + 1);
    
    // Normalize dates and find max activity
    const values = Object.values(dailyMap);
    const maxVal = values.length ? Math.max(...values) : 1;
    
    let currentDate = new Date(startDate);
    
    ctx.font = '10px sans-serif';
    ctx.fillStyle = '#64748b';
    
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    let lastMonth = -1;

    for (let c = 0; c < weeks; c++) {
      for (let r = 0; r < days; r++) {
        // Draw Month labels
        if (r === 0 && currentDate.getMonth() !== lastMonth) {
          ctx.fillText(monthNames[currentDate.getMonth()], c * (cellSize + cellGap), 10);
          lastMonth = currentDate.getMonth();
        }
        
        const dateStr = currentDate.toISOString().split('T')[0];
        const count = dailyMap[dateStr] || 0;
        
        // Determine color
        let color = this.colors.base;
        if (count > 0) {
          const ratio = count / maxVal;
          if (ratio > 0.7) color = this.colors.l4;
          else if (ratio > 0.4) color = this.colors.l3;
          else if (ratio > 0.1) color = this.colors.l2;
          else color = this.colors.l1;
        }
        
        const x = c * (cellSize + cellGap);
        const y = 20 + r * (cellSize + cellGap);
        
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x, y, cellSize, cellSize, 2);
        ctx.fill();
        
        currentDate.setDate(currentDate.getDate() + 1);
      }
    }
  },

  drawDonut(canvasId, stats) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const radius = Math.min(cx, cy) - 10;
    const innerRadius = radius * 0.6;
    
    const data = [
      { id: 'claude', val: stats.claude.tokens, color: this.colors.claude },
      { id: 'codex', val: stats.codex.tokens, color: this.colors.codex },
      { id: 'gemini', val: stats.gemini.tokens, color: this.colors.gemini }
    ].filter(d => d.val > 0);
    
    const total = data.reduce((s, d) => s + d.val, 0);
    if (total === 0) return;
    
    let startAngle = -Math.PI / 2;
    
    data.forEach(item => {
      const sliceAngle = (item.val / total) * 2 * Math.PI;
      
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, startAngle + sliceAngle);
      ctx.arc(cx, cy, innerRadius, startAngle + sliceAngle, startAngle, true);
      ctx.closePath();
      
      ctx.fillStyle = item.color;
      ctx.fill();
      
      // Separator
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0a0e17'; // bg color
      ctx.stroke();
      
      startAngle += sliceAngle;
    });
  },

  drawHourChart(canvasId, hourDist) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.parentNode.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    
    const width = rect.width;
    const height = rect.height;
    const padding = 20; // For labels
    
    const maxVal = Math.max(...hourDist, 1);
    const barWidth = (width / 24) - 2;
    
    // Draw gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height - padding);
    gradient.addColorStop(0, this.colors.claude);
    gradient.addColorStop(1, this.colors.codex);

    ctx.fillStyle = gradient;
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    
    for (let i = 0; i < 24; i++) {
      const val = hourDist[i];
      const barHeight = (val / maxVal) * (height - padding);
      const x = i * (width / 24) + 1;
      const y = height - padding - barHeight;
      
      if (barHeight > 0) {
        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, [2, 2, 0, 0]);
        ctx.fill();
      }
      
      // X labels
      if (i % 3 === 0) {
        ctx.fillStyle = '#64748b';
        ctx.fillText(i + 'h', x + barWidth/2, height - 5);
        ctx.fillStyle = gradient;
      }
    }
  }
};
