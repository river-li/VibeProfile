# ⚡ Vibe Profile

一个专注于隐私与本地优先的小工具，能够深度分析你本地各种 AI 辅助编程助手（包括 Claude Code、GitHub Copilot/Codex CLI 以及 Gemini CLI）的使用数据，并为你生成如同 GitHub 贡献面板一样精美的数据统计卡片！

你可以非常方便地把你的 "Vibe Coding" (沉浸式 AI 编程) 活动展示在你个人 GitHub 主页的 `README.md` 中。

## ✨ 核心特性
- **纯零依赖**：基于轻量 Shell 脚本无缝抓取数据，无需繁重配置。
- **隐私至上**：脚本仅聚合元数据（如 Token 开销数和会话时间），绝不会暴露你的任何代码和真实对话上下文。
- **SVG 卡片生成**：原生 Node.js 支持直接生成清晰的 SVG 卡片，内置支持 (`default`, `light`, `dracula`) 多种主题。
- **交互式的本地大屏**：附带了一个 HTML/CSS 面板。可以直接通过浏览器拖拽展示酷炫热力图。
- **多设备同步支持**：内置守护脚本以及完整的 GitHub Action 工作流，可以方便地汇聚你在笔记本、桌面端、远程服务器上的综合数据。

## 🚀 快速开始 (本地运行)

1. **提取你的数据:**
   ```bash
   chmod +x collect.sh
   ./collect.sh
   ```
   它会在当前目录下提取生成一份 `profile-data.json`。
   *(注意：如果你的配置文件在非标准目录，可以使用 `CLAUDE_DIR` 等环境变量指定位置)*

2. **生成 SVG 个人卡片:**
   ```bash
   node generate.js --in=data/profile-data.json
   ```
   *可以使用 `--layout`, `--theme` (default/light/dracula), `--name` 或 `--month` 参数定制你的卡片样式。*

   **展示样式 (Layout Options):**
   
   | **默认模式** (`--layout=default`) | **评级模式** (`--layout=grade`) |
   |:---:|:---:|
   | <img src="static/demo-default.svg" width="100%"> | <img src="static/demo-grade.svg" width="100%"> |
   | 展示你最常用的顶尖模型占比以及整体生成的 Token 进度条。 | 基于你在各种 AI 辅助开发助手上的全量消耗测算并自动为你颁发整体评级。 |
   
   | **热力图模式** (`--layout=heatmap`) | **走势曲线模式** (`--layout=chart`) |
   |:---:|:---:|
   | <img src="static/demo-heatmap.svg" width="100%"> | <img src="static/demo-chart.svg" width="100%"> |
   | 生成一张类似于 GitHub 主页 Contributions 的代码活动热力图，可通过 `--month=3` 自定义时长。 | 生成一条平滑柔和的贝塞尔曲线折线图，精确展示你最近七日预估的 AI 接口财务开支。 |

   *注意：如果你使用了多个设备导致有多个数据文件存放在 `data/` 目录下（例如 `profile-data.json` 与 `server.json`），你只需要直接运行 `node generate.js`，它会自动将所有的历史流水累加并生成一张全局总耗 SVG 卡片。同时你也可以使用 `--in="local-data.json,remote.json"` 显示地输入合并目标。*

3. **打开交互大屏查看** (可选):
   ```bash
   open index.html
   ```
   直接把提取出来的 json 文件丢进浏览器的圈里，即可看见炫酷面板。

## ☁️ 配置全自动化 GitHub Profile 展示

你可以将这套项目代码设定为专门的收集站，自动为你的个人 GitHub README 生成统计名片！

### 1. 配置 GitHub Actions
1. 将这个项目推送到你的 GitHub 仓库（可以是你的 `同名 Profile 仓库`）。
2. 项目已经自带了 `.github/workflows/vibe-profile.yml` 工作流。
3. 只要任何终端向仓库的 `data/` 目录推送 `.json` 报告文件，云端 Action 就会自动合并所有数据计算，并为你重绘最新的 `vibe-profile.svg` 图片！

### 2. 在多台设备配置自动打卡同步 (Cronjob)
要想实现无人值守的自动化，可以在你的开发机器或者远程服务器配合自带脚本开启后台推送。
在终端运行 `crontab -e` 并添加如下定时任务：
```bash
# 每周日凌晨 0 点，自动向云端提交并同步最新的 Token 历史流水
0 0 * * 0 /你的/项目克隆存放绝对路径/agent-sync.sh
```
*(请根据实际情况进入 `agent-sync.sh` 里修改 `REPO_DIR` 变量为你本地项目 clone 下来的真实路径)*

### 3. 把卡片嵌入你的 README
```markdown
<p align="center">
  <img src="https://raw.githubusercontent.com/YourUsername/YourRepo/main/vibe-profile.svg" alt="Vibe Profile" />
</p>
```
