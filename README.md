# 🌊 FlowDay — 精美每日规划器

<div align="center">

**让你的每一天都井然有序**

一个开源的、视觉惊艳的每日时间规划与待办事项 Web 应用。

零依赖 · 暗色主题 · 粒子动画 · 拖拽排序 · 时间轴视图

[在线体验](#部署) · [功能介绍](#功能) · [快速开始](#快速开始) · [参与贡献](#贡献)

</div>

---

## ✨ 功能

### 📋 核心功能
- **任务管理** — 添加、编辑、删除、复制任务，支持子任务拆解
- **优先级** — 高/中/低三级，彩色标签一目了然
- **分类筛选** — 工作、学习、生活、健身、通勤、琐事、目标
- **时间段** — 设置开始/结束时间，自动映射到时间轴
- **拖拽排序** — 长按拖动调整任务顺序
- **完成动画** — 勾选完成时触发烟花庆祝 🎆

### 🕐 时间轴
- 24 小时垂直可视化
- 任务以色块显示在对应时间段
- 红色指示器标记当前时间
- 自动滚动到「现在」

### 📅 日期管理
- 左右切换昨天/今天/明天
- 日历弹窗选择任意日期
- 日期上标记任务完成情况
- 重复任务自动生成（每日/工作日/每周）

### 📊 数据统计
- 完成率环形进度条
- 专注时长累计
- 连续打卡天数
- 实时更新

### 🍅 番茄专注
- 经典 25 分钟工作 + 5 分钟休息
- 关联任务，完成后自动记录
- 倒计时显示

### 📋 日程模板
- 上班族、学生、健身、休息日 4 种预设
- 一键导入，节省规划时间

### 🗑️ 回收站
- 误删恢复，7 天保留期
- 一键清空

### 📓 每日随笔
- 可折叠的日记区域
- 自动保存
- 按日期独立存储

### 🎨 视觉体验
- **暗色/亮色主题** — 一键切换
- **玻璃拟态** — 毛玻璃半透明效果
- **粒子背景** — 动态流动的连线粒子
- **烟花庆祝** — 完成任务时的彩色烟花
- **丝滑动画** — 入场、悬浮、弹跳等微交互

---

## 🛠️ 技术栈

| 技术 | 说明 |
|------|------|
| HTML5 | 语义化结构 |
| CSS3 | 变量、Grid、Flexbox、动画 |
| Vanilla JS | ES6+ 原生 JavaScript |
| Canvas 2D | 粒子和烟花特效 |
| LocalStorage | 数据持久化 |

**零依赖** — 不需要 npm、不需要构建工具、不需要框架。打开就用。

---

## 🚀 快速开始

### 方式一：直接打开

```bash
# 克隆仓库
git clone https://github.com/你的用户名/flowday.git

# 打开
双击 index.html
```

### 方式二：本地服务器（推荐）

```bash
# 克隆仓库
git clone https://github.com/你的用户名/flowday.git
cd flowday

# 启动服务器（需要 Node.js）
npx serve .

# 打开浏览器访问
# http://localhost:3000
```

### 方式三：GitHub Pages 部署

1. Fork 本仓库
2. 进入仓库 Settings → Pages
3. Source 选择 `main` 分支，目录选 `/ (root)`
4. 保存后等待部署完成
5. 访问 `https://你的用户名.github.io/flowday`

---

## 📁 项目结构

```
flowday/
├── index.html           # 主页面
├── DEVLOG.md            # 开发日志（每步详解）
├── README.md            # 项目说明（本文件）
├── LICENSE              # MIT 开源协议
├── css/
│   ├── variables.css    # 设计令牌（颜色/字体/间距）
│   ├── base.css         # 基础重置
│   ├── animations.css   # 动画定义
│   ├── layout.css       # 页面布局
│   ├── components.css   # UI 组件
│   ├── timeline.css     # 时间轴
│   └── responsive.css   # 响应式适配
└── js/
    ├── store.js         # 数据中心
    ├── themeToggle.js   # 主题切换
    ├── particles.js     # 粒子背景
    ├── celebrations.js  # 烟花庆祝
    ├── dateNav.js       # 日期导航
    ├── taskManager.js   # 任务管理
    ├── timeline.js      # 时间轴
    ├── dragDrop.js      # 拖拽排序
    ├── statistics.js    # 数据统计
    ├── journal.js       # 每日随笔
    ├── notifications.js # 通知提醒
    ├── recycleBin.js    # 回收站
    ├── pomodoro.js      # 番茄钟
    ├── templates.js     # 日程模板
    └── app.js           # 主入口
```

---

## 🤝 贡献

欢迎参与贡献！以下是参与方式：

### 提交 Issue
- Bug 报告
- 功能建议
- UI 优化建议

### 提交 Pull Request

```bash
# 1. Fork 本仓库
# 2. 创建你的分支
git checkout -b feature/新功能名称

# 3. 提交你的修改
git commit -m "feat: 添加xxx功能"

# 4. 推送到你的仓库
git push origin feature/新功能名称

# 5. 发起 Pull Request
```

### 贡献方向

- 🌍 多语言支持（英文、日文）
- 📱 PWA 离线支持
- ☁️ 云同步（WebDAV / GitHub Gist）
- 📤 数据导出（JSON / CSV）
- 🎨 更多主题配色
- ♿ 无障碍优化
- 📈 周报/月报统计图表

---

## 📜 更新日志

### v1.0.0 (2026-07-02)
- 🎉 首次发布
- 完整的任务管理系统
- 24 小时时间轴
- 暗色/亮色主题
- 粒子背景 + 烟花动画
- 番茄钟专注模式
- 日程模板导入
- 拖拽排序
- 回收站
- 每日随笔

---

## 📄 许可证

[MIT License](./LICENSE) — 可自由使用、修改、分发。

---

<div align="center">

用 ❤️ 和 ☕ 制作

**如果觉得有帮助，请给个 ⭐ Star！**

</div>
