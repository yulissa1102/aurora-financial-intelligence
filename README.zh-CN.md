[English](README.md) | [简体中文](README.zh-CN.md)

# AURORA | Global Financial Intelligence Platform

**Designed & Developed by Yulissa Zhang** · [下载 v1.0.0 源码](https://github.com/yulissa1102/aurora-financial-intelligence/releases/download/v1.0.0/AURORA-v1.0.0-source.zip) · [快速启动](#快速启动)

如果提高现金仓位，一轮加息会少损失多少钱，又会牺牲多少预期收益？AURORA 让你调整资产配置、重复压力测试，并追溯每个结果背后的假设。

[![AURORA 实际运行画面，亚太视角地球、模拟行情与风险指标](docs/images/overview.png)](docs/images/overview.png)

## 一分钟了解项目

假设你正在准备利率决议前的组合评审。团队建议把现金仓位从 5% 提高到 20%。你需要同时说明这项调整能抵御多少损失，以及持有更多现金的代价。

1. **0–20 秒** · 进入 **Scenario Lab**，用 10 万美元组合比较基准情景和加息 100 个基点的结果。
2. **20–40 秒** · 在 **AI Copilot** 输入 `Set Cash to 20%`。关闭对话框，在 **Portfolio Galaxy** 查看十类资产的新权重和风险收益曲线。
3. **40–60 秒** · 回到 **Scenario Lab** 重跑相同情景，对照两套配置的冲击损益与基准年预期收益率。

## 分析案例

### 提高现金仓位能缓冲多少利率风险？

打开新的浏览器标签页，使用无 API Key 的 **Demo Mode**。左侧初始预设同时改变多个因素，第一次运行前请先调整全部六个参数。

1. 进入 **Scenario Lab**（快捷键 5）。将 Fed funds 设为 **0 bp**，Oil、USD index 和 Volatility 均为 **0%**，China GDP 为 **0 个百分点（pp）**，Carbon 为 **0 美元/吨二氧化碳（USD/tCO₂）**。保留 **10,000** 条模拟路径。点击 **Run Simulation**，等待 VaR / CVaR 显示。
2. 只把 **Fed funds** 改为 **100 bp**，即加息 1 个百分点。再次运行，在右侧 **Impact analysis** 读取结果。
3. 进入 **Portfolio Galaxy**（快捷键 7）。打开 **AI Copilot → Local Demo Assistant**，只发送一次 `Set Cash to 20%`，然后关闭对话框。一次调仓可避免连续拖动滑块时其他资产反复取整。用新组合重复第 1、2 步。

| 现金权重 | 利率冲击 | 一年期预期收益率 | 冲击损益（本金 10 万美元） | 年化波动率 | 一年期 95% VaR / CVaR |
|---:|---:|---:|---:|---:|---:|
| 5% | 0 bp | 6.87% | $0 | 9.87% | 9.3% / 12.6% |
| 5% | +100 bp | 3.11% | −$3,759 | 9.87% | 12.5% / 15.7% |
| 20% | 0 bp | 6.26% | $0 | 8.32% | 7.4% / 10.3% |
| 20% | +100 bp | 3.19% | −$3,071 | 8.32% | 10.1% / 12.9% |

**业务解读**　在这组假设下，提高现金仓位使加息造成的增量损失减少 **687.60 美元**（按未取整结果计算），同时使基准预期收益率降低 **0.612 个百分点**。冲击损益衡量相对基准的变化，因此即使损益为负，冲击后的预期收益率仍可能为正。在这个加息幅度下，两组冲击后的预期收益率只相差约 0.08 个百分点。

[![情景实验室，唯一非零输入为加息 100 个基点，预期收益率 3.11%，冲击损益为负 3,759 美元](docs/images/scenario.png)](docs/images/scenario.png)

<details>
<summary>核对组合权重、美元损益与尾部风险</summary>

按界面顺序，十类资产为美国股票、澳大利亚股票、中国股票、新兴市场股票、政府债券、公司债券、房地产投资信托、黄金、现金和绿色债券。两组权重（%）依次为 `22/13/9/7/14/9/6/8/5/7` 和 `18/11/8/6/12/7/5/7/20/6`。

[金融计算引擎](src/finance/model.ts)对各类资产的收益率变化加权求和，得到 −3.75895% 和 −3.07135%。乘以 100,000 美元，分别为 −$3,758.95 和 −$3,071.35。以政府债券为例，收益率曲线平行上移时，久期和凸性带来的价格变化为 −6.4 × 0.01 + ½ × 53 × 0.01² = −6.135%。模型假定每加息 100 个基点，现金收益率增加 0.5 个百分点。

单独加息时协方差保持不变。模型用 10,000 条对数正态路径模拟未来一年，每条路径分 12 个月，随机种子为 **641002**。95% VaR 表示损失分位数，CVaR 表示最差 5% 情况的平均损失。复核时，损益取整到美元，收益率和波动率取到 0.01 个百分点，尾部风险取到 0.1 个百分点。[回归测试](tests/model.test.ts)对未取整结果使用 10⁻⁹ 的误差上限。敏感度均为教学假设，未考虑收益率曲线扭转、跳跃风险、流动性和交易成本。仅供学习。

</details>

## 功能与数据来源

| 功能 | 操作 | 可见结果与依据 |
|---|---|---|
| Capital Flows 资本流动 | 保持 All routes，选择上海并与东京比较 | 上海流入 68、流出 161、净流量 −93，上海至东京净流量 38。单位均为十亿美元，来自[模拟网络](src/data/markets.ts)中 18 个城市、27 条有向线路的年度等值金额。 |
| Markets 市场分析 | 选择 S&P 500 → Candles → CSV | 查看开高低收数据，最后一天 2024-11-15 的收盘值为 5,872.16 点。来自[固定种子生成的行情](src/finance/series.ts)。 |
| Time Machine 历史回放 | 选择 2020 年事件，在 3 月 23 日节点暂停 | 画面显示模拟 VIX 56.84、标普回撤 −20.92%。[事件日期和文献](src/data/timeline.ts)有历史依据，价格路径为模拟值。 |
| Scenario Lab 情景实验室 | 单独施加 +100 bp 利率冲击 | 根据[敏感度假设](src/finance/model.ts)查看预期收益率、冲击损益和模拟尾部损失。 |
| Climate Intelligence 气候分析 | 选 3°C → Physical risk，切换国家 | 澳大利亚和中国的[示意性风险分值](src/data/climate.ts)分别为 94.5 和 70.5。 |
| Portfolio Galaxy 组合星系 | 修改资产权重或执行案例中的现金调仓指令 | 总权重自动保持 100%，配置、估算的有效前沿和[组合风险](src/finance/model.ts)联动显示。 |
| AI Copilot 分析助手 | 在初始演示中输入 `Compare China, Australia and the United States` | [本地指令处理器](src/finance/commands.ts)打开比较视图，2°C 下三国模拟资产敞口依次为 35%、28%、25%。 |

[![上海和东京的模拟年度资金往来](docs/images/flows.png)](docs/images/flows.png)
[![一次调仓至现金 20% 后的组合星系，基准预期收益率为 6.26%](docs/images/portfolio.png)](docs/images/portfolio.png)

## 项目贡献

Yulissa Zhang 确定了组合分析问题、学术 ESG 案例和视觉交互方向。项目把金融假设、地球上的区域信息、资产图表和可复算的调仓比较串联起来。开发期间使用 **Codex** 辅助编程、测试和发布准备。产品内的 **AI Copilot** 负责识别分析意图并执行经过校验的指令。三个 ESG 投资判断属于个人学术观点，缺少依据的公司评分和研究细节保留待补充状态。

## 快速启动

Mac 用户请先安装[带 npm 的 Node.js 24](https://nodejs.org/) 和 [Python 3.12](https://www.python.org/downloads/)，使用支持 WebGL 2 的浏览器。默认演示无需密钥、摄像头或 `.env`。以下任选一种方式。

**下载发行版 ZIP**　将 [AURORA-v1.0.0-source.zip](https://github.com/yulissa1102/aurora-financial-intelligence/releases/download/v1.0.0/AURORA-v1.0.0-source.zip) 下载至“下载”文件夹，打开终端运行以下命令。若访达已经解压，请跳过 `unzip` 这行。

```sh
cd ~/Downloads
unzip AURORA-v1.0.0-source.zip
cd AURORA-v1.0.0
npm ci
npm run dev
```

**Git 克隆**　安装 Git 后，在一个新的上级目录执行以下命令。

```sh
git clone --branch v1.0.0 https://github.com/yulissa1102/aurora-financial-intelligence.git
cd aurora-financial-intelligence
npm ci
npm run dev
```

若使用 GitHub 的 **Code → Download ZIP**，解压后的文件夹名称会不同。进入有 `package.json` 的目录，再执行相同的两条 npm 命令。Mac 也可在该目录双击 `start-aurora.command` 或运行 `zsh start-aurora.command`。

等终端显示 Uvicorn 已启动后，打开 [http://127.0.0.1:5173](http://127.0.0.1:5173)。跳过或看完开场后，会看到亚太视角地球、行情面板和 **Demo Mode** 标记。按 Ctrl+C 可停止前后端。首次安装需要连接 npm 和 PyPI。启动脚本会建立 `.venv`，启动本机 8765 端口的 FastAPI，由 Vite 转发请求。之后默认演示可以离线运行。默认端口若被占用，可用 `AURORA_PORT=5181 AURORA_API_PORT=8781 npm run dev` 并打开 5181 端口。

## 数据与方法

- **默认演示**使用标记为 2024-11-15 16:00 UTC 的固定模拟快照。城市连线表示假设年度的等值金额，无对应统计年份，也无实时交易数据。历史回放价格和气候评分均为模拟数据。时钟根据系统时间和简化交易时段计算。
- **可选官方数据**需要联网并启动后端。选择 **Demo Mode → Real data mode**，可查询欧洲央行欧元兑美元参考汇率（最多 260 个工作日，Markets → EUR/USD → Line 或 Area）和世界银行自 2010 年起可获得的中、澳、美年度名义 GDP（当年美元）。无需密钥。缓存与不可用状态会分别标注，其余模块继续使用模拟数据。
- **分析助手**默认使用中英文规则和模板。如需模型辅助多轮对话，将 `.env.example` 复制为 `.env`，只在服务端设置 `OPENAI_API_KEY` 并重启。最近最多八条消息和分析数据会发往所配置的 Responses 接口。应用校验指令后才执行，调用失败时回到本地规则。服务商可能收费。
- **手势**为可选功能。首次启动或构建前联网运行一次 `npm run setup:gestures`。在本机或 HTTPS 页面按 **G → Enable camera** 并授权。张开手掌移动光标，比 V 保持 0.4 秒选择，竖拇指保持 0.7 秒暂停或继续。两次操作之间重新张开手掌。转腕旋转地球，快速横挥切换模块，双掌张开并改变间距可缩放。通过跟踪提示条关闭摄像头。画面留在浏览器内，独立的语音识别功能可能使用浏览器厂商的服务。

参见[金融模型](docs/MODELS.md)、[数据来源与素材署名](docs/SOURCES.md)和[第三方许可](public/licenses/)。本版未单独授予原创源码的再使用许可。

## 技术栈与验证范围

前端使用 React、TypeScript、Vite、Zustand、Three.js / GLSL、ECharts 和 Web Workers。FastAPI、HTTPX 与 SQLite 处理可选数据和 AI 请求。[系统架构](docs/ARCHITECTURE.md) · [部署指南](docs/DEPLOYMENT.md) · [验证记录](docs/VERIFICATION.md)

测试环境为 Apple 芯片 Mac、macOS 15.2、Node 24.24.0、npm 10.9.2、Python 3.12.10，以及 Playwright 驱动的 Chrome 159.0.8154.58。执行 `npm test`、`.venv/bin/python -m unittest discover -s tests` 和 `npm run build`。默认演示启动后，可在另一终端运行 `npm run test:release`。不支持 WebGL 2 时仍能使用分析面板。未实测真人手势准确率、语音、Safari、Windows 或付费 OpenAI 调用。
