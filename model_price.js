const ModelPrices = {
  "claude-sonnet-4-6": { "input": 3.0, "output": 15.0, "cacheRead": 0.3, "cacheWrite": 3.75 },
  "claude-opus-4-6": { "input": 15.0, "output": 75.0, "cacheRead": 1.5, "cacheWrite": 18.75 },
  "claude-sonnet-4-5": { "input": 3.0, "output": 15.0, "cacheRead": 0.3, "cacheWrite": 3.75 },
  "claude-3-opus": { "input": 15.0, "output": 75.0, "cacheRead": 1.5, "cacheWrite": 18.75 },
  "gpt-5.1-codex-max": { "input": 2.0, "output": 8.0, "cacheRead": 0.5, "cacheWrite": 2.0 },
  "gpt-4-turbo": { "input": 10.0, "output": 30.0, "cacheRead": 5.0, "cacheWrite": 10.0 },
  "gpt-4o": { "input": 5.0, "output": 15.0, "cacheRead": 2.5, "cacheWrite": 5.0 },
  "gemini-2.5-flash": { "input": 0.15, "output": 0.60, "cacheRead": 0.0375, "cacheWrite": 0.15 },
  "gemini-2.5-pro": { "input": 1.25, "output": 10.0, "cacheRead": 0.3125, "cacheWrite": 1.25 },
  "gemini-1.5-pro": { "input": 1.25, "output": 10.0, "cacheRead": 0.3125, "cacheWrite": 1.25 },
  
  "default": { "input": 1.0, "output": 5.0, "cacheRead": 0.1, "cacheWrite": 1.0 }
};

if (typeof module !== 'undefined') { 
    module.exports = ModelPrices; 
}
