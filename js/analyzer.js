// js/analyzer.js
let externalPricing = {};
if (typeof ModelPrices !== 'undefined') {
  externalPricing = ModelPrices;
} else if (typeof require !== 'undefined') {
  try { externalPricing = require('../model_price.js'); } catch(e) {}
}

const Analyzer = {
  pricing: externalPricing,
  defaultPricing: externalPricing.default || { input: 1.0, output: 5.0, cacheRead: 0.1, cacheWrite: 1.0 },

  analyze(dataInput) {
    const dataArray = Array.isArray(dataInput) ? dataInput : [dataInput];
    
    let totalSessions = 0;
    let totalMessages = 0;
    let totalTokens = 0;
    let totalCost = 0;
    
    const providerStats = {
      claude: { tokens: 0, cost: 0 },
      codex: { tokens: 0, cost: 0 },
      gemini: { tokens: 0, cost: 0 }
    };

    const models = [];
    const dailyMap = {};
    const hourDist = Array(24).fill(0);
    
    for (const data of dataArray) {
      // Process providers
      for (const [providerName, providerData] of Object.entries(data.providers || {})) {
        totalSessions += providerData.totalSessions || 0;
        totalMessages += providerData.totalMessages || 0;
      
      // Process hourly data
      if (providerData.hourCounts) {
        for (const [hour, count] of Object.entries(providerData.hourCounts)) {
          hourDist[parseInt(hour)] += count;
        }
      }

      // Process daily activity
      for (const entry of (providerData.dailyActivity || [])) {
        if (!dailyMap[entry.date]) dailyMap[entry.date] = 0;
        dailyMap[entry.date] += (entry.messageCount || 0);
      }

      // Process model usage
      const modelUsage = providerData.modelUsage || {};
      for (const [modelName, usage] of Object.entries(modelUsage)) {
        const input = usage.inputTokens || 0;
        const output = usage.outputTokens || 0;
        // Different naming conventions
        const cached = usage.cacheReadInputTokens || usage.cachedInputTokens || usage.cachedTokens || 0; 
        
        const sumTokens = input + output + cached;
        totalTokens += sumTokens;
        
        if (!providerStats[providerName]) {
            providerStats[providerName] = { tokens: 0, cost: 0 };
        }
        providerStats[providerName].tokens += sumTokens;
        
        // Calculate cost
        const rates = this.pricing[modelName] || this.pricing[Object.keys(this.pricing).find(k => modelName.includes(k))] || this.defaultPricing;
        const estimatedCost = (input / 1_000_000 * rates.input) + 
                              (output / 1_000_000 * rates.output) + 
                              (cached / 1_000_000 * rates.cacheRead);
        
        totalCost += estimatedCost;
        providerStats[providerName].cost += estimatedCost;
        
        models.push({
          name: modelName,
          provider: providerName,
          tokens: sumTokens,
          cost: estimatedCost
        });
      }
    }
  }

    // Merge model tokens across different files
    const modelMergeMap = {};
    for (const m of models) {
      if (!modelMergeMap[m.name]) {
        modelMergeMap[m.name] = { ...m };
      } else {
        modelMergeMap[m.name].tokens += m.tokens;
        modelMergeMap[m.name].cost += m.cost;
      }
    }
    const mergedModels = Object.values(modelMergeMap);

    // Sort models by tokens
    mergedModels.sort((a, b) => b.tokens - a.tokens);

    return {
      totalSessions,
      totalMessages,
      totalTokens,
      totalCost,
      providerStats,
      models: mergedModels,
      dailyActivity: dailyMap,
      hourDist,
      firstSessionDate: this.findFirstDate(dataArray)
    };
  },
  
  findFirstDate(dataArray) {
    let earliest = null;
    for (const data of dataArray) {
      for (const p of Object.values(data.providers || {})) {
        if (p.firstSessionDate) {
          if (!earliest || p.firstSessionDate < earliest) {
            earliest = p.firstSessionDate;
          }
        }
      }
    }
    return earliest || new Date().toISOString().split('T')[0];
  }
};
if (typeof module !== 'undefined') { module.exports = Analyzer; }
