/* ============================================================
   FlowDay — 日期导航 (Date Navigation)
   ============================================================
   说明：
   - 管理日期的前后切换（昨天/今天/明天）
   - 日历弹窗：点击日期标题弹出，可选择任意日期
   - 自动更新页面上所有与日期相关的显示
   - 日期变更时通知其他模块刷新数据
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const DateNav = {
    /** 当前查看的日期对象 */
    _date: null,

    /** 日历弹窗当前显示的月份 */
    _calendarMonth: null,

    /** DOM 元素 */
    _els: {},

    /**
     * 初始化日期导航
     */
    init() {
      // 初始化为今天
      this._date = new Date();
      this._calendarMonth = new Date(this._date);

      // 缓存 DOM 元素
      this._els = {
        dateDisplay: document.getElementById('date-display'),
        weekday: document.getElementById('date-weekday'),
        headerDate: document.getElementById('header-date'),
        calendarPopup: document.getElementById('calendar-popup'),
        calMonthDisplay: document.getElementById('cal-month-display'),
        calDays: document.getElementById('cal-days'),
        btnPrev: document.getElementById('btn-prev-day'),
        btnNext: document.getElementById('btn-next-day'),
        btnToday: document.getElementById('btn-today'),
        btnCalPrev: document.getElementById('cal-prev-month'),
        btnCalNext: document.getElementById('cal-next-month'),
      };

      // 绑定事件
      this._bindEvents();

      // 初始显示
      this._updateDisplay();

      console.log('[DateNav] 初始化完成');
    },

    /** 绑定所有事件 */
    _bindEvents() {
      const els = this._els;

      // 前一天 / 后一天
      els.btnPrev?.addEventListener('click', () => this.goToPrevDay());
      els.btnNext?.addEventListener('click', () => this.goToNextDay());
      els.btnToday?.addEventListener('click', () => this.goToToday());

      // 点击日期显示区域，弹出日历
      els.headerDate?.addEventListener('click', (e) => {
        e.stopPropagation();
        this._toggleCalendar();
      });

      // 日历月份导航
      els.btnCalPrev?.addEventListener('click', (e) => {
        e.stopPropagation();
        this._changeCalendarMonth(-1);
      });
      els.btnCalNext?.addEventListener('click', (e) => {
        e.stopPropagation();
        this._changeCalendarMonth(1);
      });

      // 点击日历中的日期
      els.calDays?.addEventListener('click', (e) => {
        const dayEl = e.target.closest('[data-date]');
        if (dayEl) {
          this._selectDate(dayEl.dataset.date);
          this._hideCalendar();
        }
      });

      // 点击其他区域关闭日历
      document.addEventListener('click', (e) => {
        if (!els.headerDate?.contains(e.target)) {
          this._hideCalendar();
        }
      });

      // 键盘快捷键
      document.addEventListener('keydown', (e) => {
        // 如果有 modal 打开，不响应快捷键
        if (document.querySelector('.modal-backdrop.active')) return;
        
        if (e.key === 'ArrowLeft' && e.altKey) {
          e.preventDefault();
          this.goToPrevDay();
        } else if (e.key === 'ArrowRight' && e.altKey) {
          e.preventDefault();
          this.goToNextDay();
        } else if (e.key === 't' && e.altKey) {
          e.preventDefault();
          this.goToToday();
        }
      });
    },

    /** 切换到前一天 */
    goToPrevDay() {
      this._date.setDate(this._date.getDate() - 1);
      this._onDateChange();
    },

    /** 切换到后一天 */
    goToNextDay() {
      this._date.setDate(this._date.getDate() + 1);
      this._onDateChange();
    },

    /** 回到今天 */
    goToToday() {
      this._date = new Date();
      this._onDateChange();
    },

    /** 选择指定日期 */
    _selectDate(dateStr) {
      this._date = new Date(dateStr + 'T00:00:00');
      this._onDateChange();
    },

    /** 日期变更后的统一处理 */
    _onDateChange() {
      // 更新 Store 中的当前日期
      const dateStr = this._getDateStr();
      FlowDay.Store.setCurrentDate(dateStr);

      // 更新显示
      this._updateDisplay();

      // 通知其他模块刷新（通过 Store 事件系统）
    },

    /** 更新日期显示 */
    _updateDisplay() {
      const d = this._date;
      const els = this._els;

      // 中文格式日期
      const year = d.getFullYear();
      const month = d.getMonth() + 1;
      const day = d.getDate();
      const weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

      if (els.dateDisplay) {
        els.dateDisplay.textContent = `${year}年${month}月${day}日`;
      }
      if (els.weekday) {
        els.weekday.textContent = weekdays[d.getDay()];
      }

      // 动态更新"今天"按钮的文字
      const todayStr = FlowDay.Utils.getTodayStr();
      const currentStr = this._getDateStr();
      if (els.btnToday) {
        // 计算与今天的天数差
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const current = new Date(d);
        current.setHours(0, 0, 0, 0);
        const diffDays = Math.round((current - today) / (24 * 60 * 60 * 1000));

        if (diffDays === 0) {
          els.btnToday.textContent = '今天';
          els.btnToday.style.opacity = '0.5';
        } else if (diffDays === -1) {
          els.btnToday.textContent = '昨天';
          els.btnToday.style.opacity = '1';
        } else if (diffDays === 1) {
          els.btnToday.textContent = '明天';
          els.btnToday.style.opacity = '1';
        } else if (diffDays < 0) {
          els.btnToday.textContent = `${Math.abs(diffDays)}天前`;
          els.btnToday.style.opacity = '1';
        } else {
          els.btnToday.textContent = `${diffDays}天后`;
          els.btnToday.style.opacity = '1';
        }
      }
    },

    /** 获取当前日期的字符串格式 */
    _getDateStr() {
      const d = this._date;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    },

    /* ------- 日历弹窗相关 ------- */

    /** 切换日历显示/隐藏 */
    _toggleCalendar() {
      const popup = this._els.calendarPopup;
      if (!popup) return;

      if (popup.classList.contains('active')) {
        this._hideCalendar();
      } else {
        this._showCalendar();
      }
    },

    _showCalendar() {
      this._calendarMonth = new Date(this._date);
      this._renderCalendar();
      this._els.calendarPopup?.classList.add('active');
    },

    _hideCalendar() {
      this._els.calendarPopup?.classList.remove('active');
    },

    /** 切换日历月份 */
    _changeCalendarMonth(delta) {
      this._calendarMonth.setMonth(this._calendarMonth.getMonth() + delta);
      this._renderCalendar();
    },

    /** 渲染日历格子 */
    _renderCalendar() {
      const els = this._els;
      const cm = this._calendarMonth;
      const year = cm.getFullYear();
      const month = cm.getMonth();

      // 更新月份标题
      if (els.calMonthDisplay) {
        els.calMonthDisplay.textContent = `${year}年${month + 1}月`;
      }

      // 计算本月第一天是周几（周一为0，周日为6）
      let firstDay = new Date(year, month, 1).getDay();
      firstDay = firstDay === 0 ? 6 : firstDay - 1; // 转换为周一起始

      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const daysInPrevMonth = new Date(year, month, 0).getDate();

      // 今天和当前选中日期
      const todayStr = FlowDay.Utils.getTodayStr();
      const selectedStr = this._getDateStr();

      // 生成日历 HTML
      let html = '';

      // 补齐上月尾部的日期（灰色显示）
      for (let i = firstDay - 1; i >= 0; i--) {
        const d = daysInPrevMonth - i;
        html += `<span class="calendar__day calendar__day--other">${d}</span>`;
      }

      // 本月每一天
      for (let d = 1; d <= daysInMonth; d++) {
        const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        let classes = 'calendar__day';
        
        if (dateStr === todayStr) classes += ' calendar__day--today';
        if (dateStr === selectedStr) classes += ' calendar__day--selected';

        // 检查该天是否有任务
        const dayTasks = FlowDay.Store.getTasks(dateStr);
        const hasTasks = dayTasks.length > 0;
        
        let dot = '';
        if (hasTasks) {
          const allDone = dayTasks.every(t => t.completed);
          dot = `<span class="calendar__dot ${allDone ? 'calendar__dot--done' : ''}"></span>`;
        }

        html += `<span class="${classes}" data-date="${dateStr}">${d}${dot}</span>`;
      }

      // 补齐下月头部的日期（灰色显示），填满6行
      const totalCells = firstDay + daysInMonth;
      const rows = Math.ceil(totalCells / 7);
      const remaining = rows * 7 - totalCells;
      for (let d = 1; d <= remaining; d++) {
        html += `<span class="calendar__day calendar__day--other">${d}</span>`;
      }

      if (els.calDays) {
        els.calDays.innerHTML = html;
      }
    },
  };

  FlowDay.DateNav = DateNav;
})();
