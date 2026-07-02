/* ============================================================
   FlowDay — 24小时时间轴 (Timeline)
   ============================================================
   说明：
   - 渲染 24 小时垂直时间轴
   - 将有时间段的任务以色块形式显示在对应位置
   - 红色指示器标记当前时间，每分钟自动更新
   - 点击时间块可跳转到对应任务
   - 自动滚动到当前时间附近
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Timeline = {
    /** 配置 */
    _hourHeight: 60,  // 每小时的像素高度（与 CSS 中 --hour-height 同步）

    /** DOM 元素 */
    _els: {},

    /** 当前时间更新定时器 */
    _timer: null,

    /**
     * 初始化时间轴
     */
    init() {
      this._els = {
        timelineBody: document.getElementById('timeline-body'),
        timelineHours: document.getElementById('timeline-hours'),
        nowIndicator: document.getElementById('now-indicator'),
        nowLabel: document.getElementById('now-label'),
        taskCount: document.getElementById('timeline-task-count'),
        btnScrollToNow: document.getElementById('btn-scroll-to-now'),
      };

      // 渲染 24 小时刻度
      this._renderHourRows();

      // 渲染任务块
      this._renderTaskBlocks();

      // 更新当前时间指示器
      this._updateNowIndicator();

      // 每 60 秒更新一次当前时间位置
      this._timer = setInterval(() => this._updateNowIndicator(), 60000);

      // 绑定事件
      this._bindEvents();

      // 监听数据变化
      FlowDay.Store.on('dateChange', () => this._renderTaskBlocks());
      FlowDay.Store.on('taskAdded', () => this._renderTaskBlocks());
      FlowDay.Store.on('taskUpdated', () => this._renderTaskBlocks());
      FlowDay.Store.on('taskDeleted', () => this._renderTaskBlocks());
      FlowDay.Store.on('taskToggled', () => this._renderTaskBlocks());
      FlowDay.Store.on('tasksReordered', () => this._renderTaskBlocks());

      // 自动滚动到当前时间
      setTimeout(() => this._scrollToNow(), 500);

      console.log('[Timeline] 初始化完成');
    },

    /** 绑定事件 */
    _bindEvents() {
      // "现在"按钮 → 滚动到当前时间
      this._els.btnScrollToNow?.addEventListener('click', () => this._scrollToNow());

      // 点击时间块 → 高亮对应任务
      this._els.timelineHours?.addEventListener('click', (e) => {
        const block = e.target.closest('.timeline__block');
        if (block) {
          const taskId = block.dataset.taskId;
          this._highlightTask(taskId);
        }
      });
    },

    /** 渲染 24 小时行 */
    _renderHourRows() {
      const el = this._els.timelineHours;
      if (!el) return;

      let html = '';
      for (let h = 0; h < 24; h++) {
        const label = `${String(h).padStart(2, '0')}:00`;
        html += `
          <div class="timeline__hour-row" data-hour="${h}">
            <span class="timeline__hour-label">${label}</span>
            <div class="timeline__hour-content"></div>
          </div>
        `;
      }
      el.innerHTML = html;
    },

    /** 渲染任务色块 */
    _renderTaskBlocks() {
      // 先清除所有现有的任务块
      const existingBlocks = this._els.timelineHours?.querySelectorAll('.timeline__block');
      existingBlocks?.forEach(b => b.remove());

      // 获取当前日期的任务
      const tasks = FlowDay.Store.getTasks();

      // 只渲染有时间段的任务
      const timedTasks = tasks.filter(t => t.startTime && t.endTime);

      // 更新任务计数
      if (this._els.taskCount) {
        this._els.taskCount.textContent = `${timedTasks.length} 项日程`;
      }

      // 渲染每个任务为色块
      timedTasks.forEach(task => {
        this._renderBlock(task);
      });
    },

    /** 渲染单个任务色块 */
    _renderBlock(task) {
      const container = this._els.timelineHours;
      if (!container) return;

      // 解析时间
      const [startH, startM] = task.startTime.split(':').map(Number);
      const [endH, endM] = task.endTime.split(':').map(Number);

      // 计算位置（像素）
      const top = (startH + startM / 60) * this._hourHeight;
      const height = Math.max(
        ((endH + endM / 60) - (startH + startM / 60)) * this._hourHeight,
        28  // 最小高度
      );

      // 创建色块元素
      const block = document.createElement('div');
      block.className = `timeline__block timeline__block--${task.category}${task.completed ? ' completed' : ''}`;
      block.dataset.taskId = task.id;
      block.style.top = `${top}px`;
      block.style.height = `${height}px`;
      block.style.position = 'absolute';
      block.style.left = '68px';  // timeline-width + gap
      block.style.right = '8px';

      block.innerHTML = `
        <div class="timeline__block-title">${this._escapeHtml(task.title)}</div>
        <div class="timeline__block-time">${task.startTime} - ${task.endTime}</div>
      `;

      container.appendChild(block);
    },

    /** 更新当前时间指示器位置 */
    _updateNowIndicator() {
      const indicator = this._els.nowIndicator;
      const label = this._els.nowLabel;
      if (!indicator) return;

      // 只在查看今天时显示
      const currentDate = FlowDay.Store.getCurrentDate();
      const todayStr = FlowDay.Utils.getTodayStr();
      
      if (currentDate !== todayStr) {
        indicator.style.display = 'none';
        return;
      }

      indicator.style.display = '';

      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const top = (hours + minutes / 60) * this._hourHeight;

      indicator.style.top = `${top}px`;
      
      if (label) {
        label.textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
      }
    },

    /** 滚动到当前时间位置 */
    _scrollToNow() {
      const body = this._els.timelineBody;
      if (!body) return;

      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      const targetScroll = Math.max(0, (hours + minutes / 60) * this._hourHeight - 150);

      body.scrollTo({
        top: targetScroll,
        behavior: 'smooth',
      });
    },

    /** 高亮任务列表中的对应项 */
    _highlightTask(taskId) {
      const taskItem = document.querySelector(`.task-item[data-task-id="${taskId}"]`);
      if (taskItem) {
        taskItem.scrollIntoView({ behavior: 'smooth', block: 'center' });
        taskItem.style.boxShadow = `0 0 0 2px var(--color-primary), ${getComputedStyle(document.documentElement).getPropertyValue('--shadow-glow-primary')}`;
        setTimeout(() => {
          taskItem.style.boxShadow = '';
        }, 2000);
      }
    },

    /** HTML 转义 */
    _escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },

    /** 销毁（清理定时器） */
    destroy() {
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
    },
  };

  FlowDay.Timeline = Timeline;
})();
