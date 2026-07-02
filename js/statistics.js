/* ============================================================
   FlowDay — 统计数据 (Statistics)
   ============================================================
   说明：
   - 计算并更新页面上的统计卡片数据
   - 包括：完成率环形图、专注时长、连续打卡
   - SVG 进度环的动画更新
   - 监听数据变化实时刷新
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Statistics = {
    /** DOM 元素 */
    _els: {},

    /**
     * 初始化统计模块
     */
    init() {
      this._els = {
        progressFill: document.getElementById('progress-ring-fill'),
        progressPercent: document.getElementById('progress-percent'),
        doneCount: document.getElementById('stat-done-count'),
        totalCount: document.getElementById('stat-total-count'),
        focusTime: document.getElementById('stat-focus-time'),
        focusSessions: document.getElementById('stat-focus-sessions'),
        streak: document.getElementById('stat-streak'),
      };

      // 初始渲染
      this._update();

      // 监听数据变化
      FlowDay.Store.on('taskAdded', () => this._update());
      FlowDay.Store.on('taskDeleted', () => this._update());
      FlowDay.Store.on('taskToggled', () => this._update());
      FlowDay.Store.on('dateChange', () => this._update());
      FlowDay.Store.on('pomodoroCompleted', () => this._update());
      FlowDay.Store.on('taskRestored', () => this._update());

      console.log('[Statistics] 初始化完成');
    },

    /** 更新所有统计数据 */
    _update() {
      const stats = FlowDay.Store.getStats();

      // 1. 完成率环形图
      this._updateProgressRing(stats.percent);
      
      // 2. 完成数量
      if (this._els.doneCount) {
        this._els.doneCount.textContent = stats.done;
      }
      if (this._els.totalCount) {
        this._els.totalCount.textContent = stats.total;
      }

      // 3. 专注时长
      if (this._els.focusTime) {
        const hours = Math.floor(stats.focusMinutes / 60);
        const mins = stats.focusMinutes % 60;
        this._els.focusTime.textContent = `${hours}h ${mins}m`;
      }
      if (this._els.focusSessions) {
        this._els.focusSessions.textContent = `${stats.focusSessions} 个番茄`;
      }

      // 4. 连续打卡
      if (this._els.streak) {
        this._els.streak.textContent = stats.streak;
      }
    },

    /**
     * 更新 SVG 环形进度条
     * @param {number} percent - 完成百分比 (0-100)
     */
    _updateProgressRing(percent) {
      const fill = this._els.progressFill;
      const text = this._els.progressPercent;
      if (!fill) return;

      // SVG 圆的周长 = 2 * π * r (r=30)
      const circumference = 2 * Math.PI * 30;  // ≈ 188.5
      
      // stroke-dashoffset: 周长 - (百分比 / 100 * 周长)
      // offset = 0 表示满，offset = 周长表示空
      const offset = circumference - (percent / 100) * circumference;

      fill.style.strokeDasharray = circumference;
      fill.style.strokeDashoffset = offset;

      // 根据完成率改变颜色
      if (percent >= 80) {
        fill.style.stroke = 'var(--color-success)';  // 绿色
      } else if (percent >= 50) {
        fill.style.stroke = 'var(--color-accent)';   // 青色
      } else if (percent >= 25) {
        fill.style.stroke = 'var(--color-warning)';  // 黄色
      } else {
        fill.style.stroke = 'var(--color-primary)';  // 紫色
      }

      if (text) {
        text.textContent = `${percent}%`;
      }
    },
  };

  FlowDay.Statistics = Statistics;
})();
