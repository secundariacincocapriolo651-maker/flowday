/* ============================================================
   FlowDay — 番茄专注模式 (Pomodoro)
   ============================================================
   说明：
   - 经典番茄工作法：25 分钟工作 + 5 分钟休息
   - 选择一个任务开始专注
   - 倒计时显示，结束时提醒
   - 完成后记录专注时长到统计
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Pomodoro = {
    /** 状态 */
    _state: 'idle',  // 'idle' | 'working' | 'break' | 'paused'
    
    /** 配置 */
    _workDuration: 25 * 60,  // 25 分钟（秒）
    _breakDuration: 5 * 60,   // 5 分钟（秒）
    
    /** 剩余秒数 */
    _remaining: 25 * 60,
    
    /** 计时器 */
    _timer: null,
    
    /** 当前选中的任务 ID */
    _selectedTaskId: null,

    /** DOM 元素 */
    _els: {},

    init() {
      this._els = {
        btn: document.getElementById('btn-pomodoro'),
        backdrop: document.getElementById('pomodoro-modal-backdrop'),
        btnClose: document.getElementById('btn-close-pomodoro'),
        taskSelect: document.getElementById('pomodoro-task-select'),
        timerDisplay: document.getElementById('pomodoro-timer'),
        statusDisplay: document.getElementById('pomodoro-status'),
        btnStart: document.getElementById('btn-pomodoro-start'),
        btnPause: document.getElementById('btn-pomodoro-pause'),
        btnReset: document.getElementById('btn-pomodoro-reset'),
      };

      this._bindEvents();
      console.log('[Pomodoro] 初始化完成');
    },

    _bindEvents() {
      const els = this._els;

      // 打开弹窗
      els.btn?.addEventListener('click', () => this._open());

      // 关闭弹窗
      els.btnClose?.addEventListener('click', () => this._close());
      els.backdrop?.addEventListener('click', (e) => {
        if (e.target === els.backdrop) this._close();
      });

      // 开始
      els.btnStart?.addEventListener('click', () => this._start());
      
      // 暂停
      els.btnPause?.addEventListener('click', () => this._pause());
      
      // 重置
      els.btnReset?.addEventListener('click', () => this._reset());

      // 选择任务
      els.taskSelect?.addEventListener('change', (e) => {
        this._selectedTaskId = e.target.value || null;
      });
    },

    _open() {
      this._populateTaskSelect();
      this._els.backdrop?.classList.add('active');
    },

    _close() {
      this._els.backdrop?.classList.remove('active');
    },

    /** 填充任务下拉列表 */
    _populateTaskSelect() {
      const select = this._els.taskSelect;
      if (!select) return;

      const tasks = FlowDay.Store.getTasks().filter(t => !t.completed);
      
      let html = '<option value="">选择一个任务进行专注...</option>';
      tasks.forEach(task => {
        const selected = task.id === this._selectedTaskId ? 'selected' : '';
        html += `<option value="${task.id}" ${selected}>${task.title}</option>`;
      });
      
      select.innerHTML = html;
    },

    /** 开始计时 */
    _start() {
      if (this._state === 'paused') {
        // 继续
        this._state = this._remaining > this._breakDuration ? 'working' : 'working';
      } else {
        // 新的一轮
        this._state = 'working';
        this._remaining = this._workDuration;
      }

      this._updateUI();
      this._tick();
    },

    /** 暂停 */
    _pause() {
      this._state = 'paused';
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
      this._updateUI();
    },

    /** 重置 */
    _reset() {
      this._state = 'idle';
      this._remaining = this._workDuration;
      if (this._timer) {
        clearInterval(this._timer);
        this._timer = null;
      }
      this._updateUI();
      this._updateTimerDisplay();
    },

    /** 每秒执行 */
    _tick() {
      if (this._timer) clearInterval(this._timer);
      
      this._timer = setInterval(() => {
        this._remaining--;
        this._updateTimerDisplay();

        if (this._remaining <= 0) {
          clearInterval(this._timer);
          this._timer = null;
          this._onTimerEnd();
        }
      }, 1000);
    },

    /** 计时结束 */
    _onTimerEnd() {
      if (this._state === 'working') {
        // 工作结束，记录一个番茄
        FlowDay.Store.addPomodoroSession(25);
        
        // 通知
        if (FlowDay.Notifications) {
          FlowDay.Notifications.toast('🍅 番茄完成！休息 5 分钟吧', 'success', 5000);
        }

        // 庆祝
        if (FlowDay.Celebrations) {
          FlowDay.Celebrations.celebrate(1);
        }

        // 切换到休息
        this._state = 'break';
        this._remaining = this._breakDuration;
        this._updateUI();
        this._tick();
      } else if (this._state === 'break') {
        // 休息结束
        this._state = 'idle';
        this._remaining = this._workDuration;
        
        if (FlowDay.Notifications) {
          FlowDay.Notifications.toast('⏰ 休息结束，准备好进入下一轮了吗？', 'info');
        }
        
        this._updateUI();
        this._updateTimerDisplay();
      }
    },

    /** 更新计时器显示 */
    _updateTimerDisplay() {
      const display = this._els.timerDisplay;
      if (!display) return;

      const minutes = Math.floor(this._remaining / 60);
      const seconds = this._remaining % 60;
      display.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    },

    /** 更新 UI 状态（按钮显示/隐藏） */
    _updateUI() {
      const els = this._els;

      const statusMap = {
        idle: '准备开始',
        working: '🔥 专注工作中...',
        break: '☕ 休息中...',
        paused: '⏸ 已暂停',
      };

      if (els.statusDisplay) {
        els.statusDisplay.textContent = statusMap[this._state] || '';
      }

      // 按钮显示逻辑
      if (els.btnStart) {
        els.btnStart.classList.toggle('hidden', this._state === 'working' || this._state === 'break');
        els.btnStart.textContent = this._state === 'paused' ? '▶ 继续' : '▶ 开始';
      }
      if (els.btnPause) {
        els.btnPause.classList.toggle('hidden', this._state !== 'working' && this._state !== 'break');
      }
      if (els.btnReset) {
        els.btnReset.classList.toggle('hidden', this._state === 'idle');
      }
    },
  };

  FlowDay.Pomodoro = Pomodoro;
})();
