# Komari-Theme-luminaCustom

[Komari](https://github.com/komari-monitor/komari) 监控面板主题，基于 [Komari-Theme-LuminaPlus](https://github.com/shanyang242/Komari-Theme-LuminaPlus) 定制。

## 与上游的差异

- 首页多线路 Ping 支持 1–6 条，可设全局默认，也可按服务器单独配置（上游固定为 3 条）。
- 节点卡片不显示 V4/V6 徽标，界面更简洁。

## 主要功能

- **节点视图**：大卡片、小卡片、迷你卡片和列表，支持分组、地区筛选与排序。
- **线路质量**：展示各线路的延迟与丢包。
- **流量与费用**：今日流量、峰值速度、流量额度、续费价格与资产统计。
- **实例详情**：负载、网络与 Ping 历史图表。
- **外观**：浅色与深色模式，可选图片、视频或地图背景。

## 安装

1. 从 [Releases](https://github.com/ohbaby30/Komari-Theme-luminaCustom/releases/latest) 下载主题 ZIP，无需解压。
2. 在 Komari 后台的主题管理中上传并启用。
3. 以管理员身份登录，在首页进入「主题设置」调整显示选项。

多线路 Ping 需先在 Komari 后台创建 Ping 任务并绑定服务器，再到「主题设置 → 主页延迟检测」中开启。

如需回退，重新上传旧版 ZIP 即可。

## 本地开发

```bash
npm ci
npm run dev
```

访问开发地址时加上 `?mock=1` 可使用模拟数据，`?mock=1&admin=1` 模拟管理员登录。

```bash
npm run lint
npm test
npm run package
```

`npm run package` 会构建主题，并在仓库根目录生成可安装的 ZIP。

## 致谢

- [Komari-Theme-LuminaPlus](https://github.com/shanyang242/Komari-Theme-LuminaPlus)
- [komari-theme-Lumina](https://github.com/stqfdyr/komari-theme-Lumina)
- [komari-theme-purcarte](https://github.com/Montia37/komari-theme-purcarte)（视频背景思路与内置测试视频）

## 许可证

[MIT](LICENSE)
