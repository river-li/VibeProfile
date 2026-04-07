const fs = require('fs');
const Analyzer = require('./js/analyzer.js');

// Parse CLI arguments
const args = process.argv.slice(2);
let inputFiles = ['profile-data.json'];
let hasCustomIn = false;
let outputFile = 'vibe-profile.svg';
let themeName = 'default';
let layout = 'default';
let hideCost = false;
let customName = null;
let heatMonths = 3;

args.forEach(arg => {
  if (arg.startsWith('--in=')) {
      inputFiles = arg.split('=')[1].split(',');
      hasCustomIn = true;
  }
  if (arg.startsWith('--out=')) outputFile = arg.split('=')[1];
  if (arg.startsWith('--theme=')) themeName = arg.split('=')[1];
  if (arg.startsWith('--layout=')) layout = arg.split('=')[1];
  if (arg.startsWith('--name=')) customName = arg.split('=')[1];
  if (arg.startsWith('--month=')) heatMonths = parseInt(arg.split('=')[1], 10);
  if (arg === '--hide-cost') hideCost = true;
});

let rawDataArray = [];

if (hasCustomIn) {
  inputFiles.forEach(f => {
    if (fs.existsSync(f)) {
      rawDataArray.push(JSON.parse(fs.readFileSync(f, 'utf-8')));
    } else {
      console.error(`Warning: Input file not found: ${f}`);
    }
  });
} else if (fs.existsSync('data') && fs.statSync('data').isDirectory()) {
  const files = fs.readdirSync('data').filter(f => f.endsWith('.json'));
  files.forEach(f => {
    rawDataArray.push(JSON.parse(fs.readFileSync(`data/${f}`, 'utf-8')));
  });
} else if (fs.existsSync(inputFiles[0])) {
  rawDataArray.push(JSON.parse(fs.readFileSync(inputFiles[0], 'utf-8')));
} else {
  console.error(`Error: Cannot find default input ${inputFiles[0]} or 'data' directory`);
  process.exit(1);
}

if (rawDataArray.length === 0) {
  console.error("Error: No data loaded at all!");
  process.exit(1);
}

const stats = Analyzer.analyze(rawDataArray);
const rawData = rawDataArray[0] || {}; // Fallback for simple values like username

// Color Themes
const themes = {
  default: {
    bg: '#0a0e17', border: 'rgba(255,255,255,0.1)', title: '#f0f4fc',
    text: '#94a3b8', value: '#ffffff',
    claude: '#f97316', codex: '#10b981', gemini: '#6366f1'
  },
  light: {
    bg: '#ffffff', border: '#e5e7eb', title: '#111827',
    text: '#6b7280', value: '#111827',
    claude: '#ea580c', codex: '#059669', gemini: '#4f46e5'
  },
  dracula: {
    bg: '#282a36', border: '#44475a', title: '#f8f8f2',
    text: '#6272a4', value: '#f8f8f2',
    claude: '#ffb86c', codex: '#50fa7b', gemini: '#bd93f9'
  }
};

const theme = themes[themeName] || themes.default;

// Formatters
const formatNum = (num) => {
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'k';
  return num.toLocaleString();
};
const formatCost = (num) => '$' + num.toFixed(2);

// Build SVG sections
let curY = 0;
const width = 450;
let svgContent = '';

const displayName = customName || rawData.username || 'vibe-coder';

if (layout === 'grade') {
  curY += 25;
  svgContent += `
    <g transform="translate(25, ${curY})">
      <text x="0" y="0" font-family="'Inter', -apple-system, sans-serif" font-size="18" font-weight="700" fill="${theme.title}">⚡ ${displayName}'s Vibe Stats</text>
    </g>
  `;
  curY += 35;
  
  let grade = 'C';
  if (stats.totalMessages > 10000) grade = 'S+';
  else if (stats.totalMessages > 5000) grade = 'S';
  else if (stats.totalMessages > 2500) grade = 'A+';
  else if (stats.totalMessages > 1000) grade = 'A';
  else if (stats.totalMessages > 500) grade = 'B+';
  else if (stats.totalMessages > 200) grade = 'B';
  
  const statLabels = [
    { label: 'Total Tokens:', value: formatNum(stats.totalTokens) },
    { label: 'Total Sessions:', value: stats.totalSessions },
    { label: 'Total Messages:', value: formatNum(stats.totalMessages) },
    { label: 'Estimated Cost:', value: formatCost(stats.totalCost) },
    { label: 'Top Provider:', value: stats.models.length > 0 ? stats.models[0].provider.toUpperCase() : 'N/A' },
  ];
  
  statLabels.forEach(s => {
    svgContent += `
      <g transform="translate(25, ${curY})">
        <text x="0" y="0" font-family="'Inter', sans-serif" font-size="13" font-weight="600" fill="${theme.text}">${s.label}</text>
        <text x="160" y="0" font-family="'Inter', sans-serif" font-size="13" font-weight="700" fill="${theme.value}">${s.value}</text>
      </g>
    `;
    curY += 25;
  });
  
  const cx = 350;
  const cy = 100;
  const r = 45;
  svgContent += `
    <!-- Grade Circle -->
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.codex}" stroke-width="6" opacity="0.2"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${theme.codex}" stroke-width="6" stroke-dasharray="282.6" stroke-dashoffset="60" stroke-linecap="round"/>
    <text x="${cx}" y="${cy + 10}" font-family="'Inter', sans-serif" font-size="32" font-weight="800" fill="${theme.title}" text-anchor="middle">${grade}</text>
  `;
} else {

// Top Section
curY += 25;
svgContent += `
  <g transform="translate(25, ${curY})">
    <text x="0" y="0" font-family="'Inter', -apple-system, sans-serif" font-size="18" font-weight="700" fill="${theme.title}">⚡ ${displayName} Vibe Profile</text>
  </g>
`;

curY += 35;
let costStr = hideCost ? '' : `<text x="140" y="0" font-family="'Inter', sans-serif" font-size="12" fill="${theme.text}">API Cost: <tspan font-weight="700" fill="${theme.value}">${formatCost(stats.totalCost)}</tspan></text>`;

svgContent += `
  <g transform="translate(25, ${curY})">
    <text x="0" y="0" font-family="'Inter', sans-serif" font-size="12" fill="${theme.text}">Total Tokens: <tspan font-weight="700" fill="${theme.value}">${formatNum(stats.totalTokens)}</tspan></text>
    ${costStr}
  </g>
`;

curY += 25;
svgContent += `
  <g transform="translate(25, ${curY})">
    <text x="0" y="0" font-family="'Inter', sans-serif" font-size="12" fill="${theme.text}">Total Sessions: <tspan font-weight="700" fill="${theme.value}">${stats.totalSessions}</tspan></text>
    <text x="140" y="0" font-family="'Inter', sans-serif" font-size="12" fill="${theme.text}">Total Messages: <tspan font-weight="700" fill="${theme.value}">${formatNum(stats.totalMessages)}</tspan></text>
  </g>
`;

// Progress Bar Math
const totalT = stats.totalTokens || 1;
const claudePct = (stats.providerStats.claude.tokens / totalT) * 100;
const codexPct = (stats.providerStats.codex.tokens / totalT) * 100;
const geminiPct = (stats.providerStats.gemini.tokens / totalT) * 100;

curY += 25;
svgContent += `<g transform="translate(25, ${curY})">`;

// Background track
svgContent += `<rect x="0" y="0" width="400" height="8" rx="4" fill="${theme.border}" />`;

let currentX = 0;
if (claudePct > 0) {
  svgContent += `<rect x="${currentX}" y="0" width="${400 * (claudePct/100)}" height="8" rx="4" fill="${theme.claude}" />`;
  currentX += 400 * (claudePct/100);
}
if (codexPct > 0) {
  svgContent += `<rect x="${currentX}" y="0" width="${400 * (codexPct/100)}" height="8" rx="${geminiPct===0?4:0}" fill="${theme.codex}" />`;
  currentX += 400 * (codexPct/100);
}
if (geminiPct > 0) {
  svgContent += `<rect x="${currentX}" y="0" width="${400 * (geminiPct/100)}" height="8" rx="4" fill="${theme.gemini}" />`;
}
svgContent += `</g>`;

// Legend underneath
curY += 25;
svgContent += `<g transform="translate(25, ${curY})">`;
let legendX = 0;
const addLegend = (name, pct, color) => {
  if (pct <= 0) return;
  svgContent += `
    <circle cx="${legendX + 4}" cy="-4" r="4" fill="${color}" />
    <text x="${legendX + 13}" y="0" font-family="'Inter', sans-serif" font-size="11" fill="${theme.title}">${name}</text>
    <text x="${legendX + 13}" y="12" font-family="'Inter', sans-serif" font-size="10" fill="${theme.text}">${pct.toFixed(1)}%</text>
  `;
  legendX += 80;
};
addLegend('Claude', claudePct, theme.claude);
addLegend('Codex', codexPct, theme.codex);
addLegend('Gemini', geminiPct, theme.gemini);
svgContent += `</g>`;

} // End of non-grade else block

// Conditional Bottom Section
if (layout === 'default') {
  curY += 40;
  svgContent += `
    <g transform="translate(25, ${curY})">
      <text x="0" y="0" font-family="'Inter', -apple-system, sans-serif" font-size="14" font-weight="600" fill="${theme.title}">Top Models</text>
    </g>
  `;

  curY += 20;
  stats.models.slice(0, 4).forEach(m => {
    svgContent += `
      <g transform="translate(25, ${curY})">
        <circle cx="4" cy="-3" r="3" fill="${theme[m.provider]}" />
        <text x="13" y="0" font-family="'JetBrains Mono', monospace" font-size="11" fill="${theme.title}">${m.name}</text>
        <text x="300" y="0" font-family="'Inter', sans-serif" font-size="11" fill="${theme.text}">${formatNum(m.tokens)} tkns</text>
      </g>
    `;
    curY += 20;
  });
} else if (layout === 'heatmap') {
  curY += 40;
  svgContent += `
    <g transform="translate(25, ${curY})">
      <text x="0" y="0" font-family="'Inter', sans-serif" font-size="14" font-weight="600" fill="${theme.title}">Vibe Activity Heatmap</text>
    </g>
  `;
  curY += 20;
  
  let boxSize = 20;
  let gap = 4;
  let weeks = 13;
  const days = 7;
  
  if (heatMonths >= 12) {
    weeks = 52;
    boxSize = 6;
    gap = 2;
  } else if (heatMonths >= 6) {
    weeks = 26;
    boxSize = 12;
    gap = 3;
  } else {
    weeks = 13;
    boxSize = 20;
    gap = 4;
  }
  
  const dailyVals = Object.values(stats.dailyActivity);
  const maxVal = dailyVals.length ? Math.max(...dailyVals) : 1;
  const today = new Date();
  
  svgContent += `<g transform="translate(25, ${curY})">`;
  let currentD = new Date(today);
  currentD.setDate(today.getDate() - (weeks * 7) + 1);
  
  for (let w = 0; w < weeks; w++) {
    for (let d = 0; d < days; d++) {
      const dateStr = currentD.toISOString().split('T')[0];
      const count = stats.dailyActivity[dateStr] || 0;
      let opacity = 0.05;
      
      if (count > 0) {
         opacity = Math.max(0.2, (count / maxVal));
      }
      
      const x = w * (boxSize + gap);
      const y = d * (boxSize + gap);
      svgContent += `<rect x="${x}" y="${y}" width="${boxSize}" height="${boxSize}" rx="1.5" fill="${theme.codex}" opacity="${count===0 ? 0.05 : opacity}" />`;
      currentD.setDate(currentD.getDate() + 1);
    }
  }
  svgContent += `</g>`;
  curY += (days * (boxSize + gap));
} else if (layout === 'chart') {
  curY += 40;
  svgContent += `
    <g transform="translate(25, ${curY})">
      <text x="0" y="0" font-family="'Inter', sans-serif" font-size="14" font-weight="600" fill="${theme.title}">Cost Trend (Last 7 Days)</text>
      <text x="235" y="0" font-family="'Inter', sans-serif" font-size="11" fill="${theme.text}">*Estimated via Activity</text>
    </g>
  `;
  curY += 25;
  
  const daysToShow = 7;
  const today = new Date();
  const past30Data = [];
  const datesToShow = [];
  let currentD = new Date(today);
  currentD.setDate(today.getDate() - daysToShow + 1);
  
  for (let i = 0; i < daysToShow; i++) {
     const str = currentD.toISOString().split('T')[0];
     datesToShow.push(`${currentD.getMonth()+1}/${currentD.getDate()}`);
     const msgCount = stats.dailyActivity[str] || 0;
     const estDailyCost = stats.totalMessages > 0 ? (msgCount / stats.totalMessages) * stats.totalCost : 0;
     past30Data.push(estDailyCost);
     currentD.setDate(currentD.getDate()+1);
  }
  
  const mChart = Math.max(...past30Data, 0.01);
  const chartHeight = 50;
  const chartWidth = 370;
  const cx = chartWidth / (daysToShow - 1);
  
  const getPy = (val) => chartHeight - (val / mChart * chartHeight);

  let pathD = `M 0 ${getPy(past30Data[0])}`;
  let prevX = 0;
  let prevY = getPy(past30Data[0]);

  for (let i = 1; i < daysToShow; i++) {
     const py = getPy(past30Data[i]);
     const px = i * cx;
     pathD += ` C ${prevX + cx/2} ${prevY}, ${px - cx/2} ${py}, ${px} ${py}`;
     prevX = px;
     prevY = py;
  }
  
  // Fill gradient beneath curve
  const fillD = `${pathD} L ${chartWidth} ${chartHeight} L 0 ${chartHeight} Z`;
  const midPrice = mChart / 2;
  
  let xAxisLabels = '';
  for (let i = 0; i < daysToShow; i++) {
      const px = i * cx;
      const anchor = i === 0 ? "start" : (i === daysToShow - 1 ? "end" : "middle");
      xAxisLabels += `<text x="${px}" y="${chartHeight + 14}" font-family="'Inter', -apple-system, sans-serif" font-size="9" fill="${theme.text}" text-anchor="${anchor}">${datesToShow[i]}</text>\n      `;
  }
  
  svgContent += `
    <g transform="translate(25, ${curY})">
      <!-- Y-Axis Labels -->
      <text x="${chartWidth + 8}" y="4" font-family="'Inter', -apple-system, sans-serif" font-size="10" fill="${theme.text}">$${mChart.toFixed(2)}</text>
      <text x="${chartWidth + 8}" y="${chartHeight / 2 + 4}" font-family="'Inter', -apple-system, sans-serif" font-size="10" fill="${theme.text}">$${midPrice.toFixed(2)}</text>
      <text x="${chartWidth + 8}" y="${chartHeight}" font-family="'Inter', -apple-system, sans-serif" font-size="10" fill="${theme.text}">$0.00</text>

      <!-- X-Axis Labels -->
      ${xAxisLabels}

      <!-- Grid -->
      <path d="M 0 0 L ${chartWidth} 0" stroke="${theme.border}" stroke-dasharray="2 2"/>
      <path d="M 0 ${chartHeight/2} L ${chartWidth} ${chartHeight/2}" stroke="${theme.border}" stroke-dasharray="2 2"/>
      <path d="M 0 ${chartHeight} L ${chartWidth} ${chartHeight}" stroke="${theme.border}" stroke-dasharray="2 2"/>
      <line x1="0" y1="0" x2="0" y2="${chartHeight}" stroke="${theme.border}" />
      <line x1="${chartWidth}" y1="0" x2="${chartWidth}" y2="${chartHeight}" stroke="${theme.border}" />
      
      <!-- Area Fill -->
      <path d="${fillD}" fill="${theme.codex}" opacity="0.1"/>
      <!-- Curve -->
      <path d="${pathD}" fill="none" stroke="${theme.codex}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  `;
  curY += chartHeight + 20;
}

const totalHeight = curY + 20;

const finalSvg = `
<svg width="${width}" height="${totalHeight}" viewBox="0 0 ${width} ${totalHeight}" fill="none" xmlns="http://www.w3.org/2000/svg">
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&amp;family=JetBrains+Mono&amp;display=swap');
  </style>
  <rect x="0.5" y="0.5" width="${width-1}" height="${totalHeight-1}" rx="8.5" fill="${theme.bg}" stroke="${theme.border}"/>
  ${svgContent}
</svg>
`;

fs.writeFileSync(outputFile, finalSvg.trim());
console.log(`Generated SVG card at ${outputFile} (Theme: ${themeName})`);
