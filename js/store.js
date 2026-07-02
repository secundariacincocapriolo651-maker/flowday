/* ============================================================
   FlowDay — 数据状态管理 (Store)
   ============================================================
   说明：
   - 这是整个应用的「数据中心」
   - 所有数据的读写都通过 Store 统一管理
   - 数据自动保存到 LocalStorage，刷新不丢失
   - 其他模块通过 FlowDay.Store.xxx() 调用
   
   数据结构：
   {
     tasks: { '2026-07-02': [task1, task2, ...], ... },
     pinned: { '2026-07-02': '今日最重要的事', ... },
     journal: { '2026-07-02': '今日随笔内容', ... },
     recycleBin: [{ task, deletedAt, fromDate }, ...],
     settings: { theme: 'dark' },
     streak: { lastDate: '2026-07-02', count: 0 },
     pomodoro: { '2026-07-02': { sessions: 0, totalMinutes: 0 } },
     history: { '2026-07-02': { total: 5, done: 3 }, ... }
   }
   ============================================================ */

/* 全局命名空间：防止变量污染 */
window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  /* ========================
     📦 LocalStorage Key
     ======================== */
  const STORAGE_KEY = 'flowday_data';

  /* ========================
     🔧 工具函数
     ======================== */

  /** 生成唯一 ID（简易 UUID） */
  function generateId() {
    return Date.now().toString(36) + '-' + Math.random().toString(36).substr(2, 9);
  }

  /** 获取今天的日期字符串 (YYYY-MM-DD) */
  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  /** 深拷贝对象 */
  function deepClone(obj) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch {
      return obj;
    }
  }

  /* ========================
     📊 默认数据结构
     ======================== */
  const DEFAULT_DATA = {
    tasks: {},         // 按日期存储的任务列表
    pinned: {},        // 按日期存储的置顶事项
    journal: {},       // 按日期存储的每日随笔
    recycleBin: [],    // 回收站（跨日期）
    settings: {
      theme: 'dark',   // 'dark' | 'light'
    },
    streak: {
      lastDate: null,  // 上次完成任务的日期
      count: 0,        // 连续打卡天数
    },
    pomodoro: {},      // 按日期存储的番茄钟统计
    history: {},       // 按日期存储的完成历史（用于图表）
  };

  /* ========================
     💾 Store 核心对象
     ======================== */
  const Store = {
    /** 内存中的数据副本 */
    _data: null,

    /** 当前选中的日期 */
    _currentDate: getTodayStr(),

    /** 事件监听器注册表 */
    _listeners: {},

    /* ------- 初始化 ------- */

    /**
     * 初始化 Store：从 LocalStorage 读取数据
     * 如果没有存档，使用默认数据
     */
    init() {
      this._data = this._load();
      this._currentDate = getTodayStr();
      this._cleanRecycleBin(); // 自动清理超过7天的回收站
      this._processRepeatingTasks(); // 处理重复任务
      this._updateStreak(); // 更新连续打卡
      console.log('[Store] 初始化完成，当前日期:', this._currentDate);
    },

    /* ------- 日期管理 ------- */

    /** 获取当前选中日期 */
    getCurrentDate() {
      return this._currentDate;
    },

    /** 设置当前选中日期 */
    setCurrentDate(dateStr) {
      this._currentDate = dateStr;
      this._emit('dateChange', dateStr);
    },

    /* ------- 任务 CRUD ------- */

    /**
     * 获取指定日期的任务列表
     * @param {string} dateStr - 日期字符串 (YYYY-MM-DD)
     * @returns {Array} 任务数组
     */
    getTasks(dateStr) {
      dateStr = dateStr || this._currentDate;
      return deepClone(this._data.tasks[dateStr] || []);
    },

    /**
     * 添加新任务
     * @param {Object} taskData - 任务数据
     * @returns {Object} 创建的任务对象
     */
    addTask(taskData) {
      const dateStr = this._currentDate;
      if (!this._data.tasks[dateStr]) {
        this._data.tasks[dateStr] = [];
      }

      const task = {
        id: generateId(),
        title: taskData.title || '未命名任务',
        notes: taskData.notes || '',
        startTime: taskData.startTime || '',
        endTime: taskData.endTime || '',
        priority: taskData.priority || 'medium',  // 'high' | 'medium' | 'low'
        category: taskData.category || 'misc',     // 'work' | 'study' | ...
        completed: false,
        completedAt: null,
        repeat: taskData.repeat || 'none',
        subtasks: (taskData.subtasks || []).map(st => ({
          id: generateId(),
          title: st.title || st,
          completed: false,
        })),
        order: this._data.tasks[dateStr].length,
        createdAt: Date.now(),
      };

      this._data.tasks[dateStr].push(task);
      this._save();
      this._emit('taskAdded', { task, dateStr });
      return deepClone(task);
    },

    /**
     * 更新任务
     * @param {string} taskId - 任务 ID
     * @param {Object} updates - 要更新的字段
     */
    updateTask(taskId, updates) {
      const dateStr = this._currentDate;
      const tasks = this._data.tasks[dateStr];
      if (!tasks) return null;

      const index = tasks.findIndex(t => t.id === taskId);
      if (index === -1) return null;

      // 合并更新
      Object.assign(tasks[index], updates);
      this._save();
      this._emit('taskUpdated', { task: deepClone(tasks[index]), dateStr });
      return deepClone(tasks[index]);
    },

    /**
     * 删除任务（移入回收站）
     * @param {string} taskId - 任务 ID
     */
    deleteTask(taskId) {
      const dateStr = this._currentDate;
      const tasks = this._data.tasks[dateStr];
      if (!tasks) return;

      const index = tasks.findIndex(t => t.id === taskId);
      if (index === -1) return;

      // 移入回收站
      const [removed] = tasks.splice(index, 1);
      this._data.recycleBin.push({
        task: removed,
        deletedAt: Date.now(),
        fromDate: dateStr,
      });

      // 重新计算 order
      tasks.forEach((t, i) => { t.order = i; });

      this._save();
      this._emit('taskDeleted', { task: removed, dateStr });
    },

    /**
     * 切换任务完成状态
     * @param {string} taskId - 任务 ID
     * @returns {Object} 更新后的任务
     */
    toggleTaskComplete(taskId) {
      const dateStr = this._currentDate;
      const tasks = this._data.tasks[dateStr];
      if (!tasks) return null;

      const task = tasks.find(t => t.id === taskId);
      if (!task) return null;

      task.completed = !task.completed;
      task.completedAt = task.completed ? Date.now() : null;

      this._updateHistory(dateStr);
      this._updateStreak();
      this._save();
      this._emit('taskToggled', { task: deepClone(task), dateStr });
      return deepClone(task);
    },

    /**
     * 切换子任务完成状态
     */
    toggleSubtask(taskId, subtaskId) {
      const dateStr = this._currentDate;
      const tasks = this._data.tasks[dateStr];
      if (!tasks) return null;

      const task = tasks.find(t => t.id === taskId);
      if (!task) return null;

      const subtask = task.subtasks.find(st => st.id === subtaskId);
      if (!subtask) return null;

      subtask.completed = !subtask.completed;

      // 检查是否所有子任务都完成了
      const allDone = task.subtasks.length > 0 && task.subtasks.every(st => st.completed);
      if (allDone && !task.completed) {
        task.completed = true;
        task.completedAt = Date.now();
      }

      this._save();
      this._emit('taskUpdated', { task: deepClone(task), dateStr });
      return deepClone(task);
    },

    /**
     * 复制任务
     * @param {string} taskId - 要复制的任务 ID
     * @returns {Object} 新创建的任务
     */
    copyTask(taskId) {
      const dateStr = this._currentDate;
      const tasks = this._data.tasks[dateStr];
      if (!tasks) return null;

      const original = tasks.find(t => t.id === taskId);
      if (!original) return null;

      return this.addTask({
        title: original.title + ' (副本)',
        notes: original.notes,
        startTime: original.startTime,
        endTime: original.endTime,
        priority: original.priority,
        category: original.category,
        repeat: 'none',
        subtasks: original.subtasks.map(st => ({ title: st.title })),
      });
    },

    /**
     * 重新排序任务（拖拽后调用）
     * @param {Array} orderedIds - 排好序的任务 ID 数组
     */
    reorderTasks(orderedIds) {
      const dateStr = this._currentDate;
      const tasks = this._data.tasks[dateStr];
      if (!tasks) return;

      // 按 orderedIds 的顺序重新排列
      const taskMap = {};
      tasks.forEach(t => { taskMap[t.id] = t; });

      this._data.tasks[dateStr] = orderedIds
        .filter(id => taskMap[id])
        .map((id, i) => {
          taskMap[id].order = i;
          return taskMap[id];
        });

      this._save();
      this._emit('tasksReordered', { dateStr });
    },

    /* ------- 置顶事项 ------- */

    getPinnedItem(dateStr) {
      dateStr = dateStr || this._currentDate;
      return this._data.pinned[dateStr] || '';
    },

    setPinnedItem(text) {
      const dateStr = this._currentDate;
      this._data.pinned[dateStr] = text;
      this._save();
    },

    /* ------- 每日随笔 ------- */

    getJournal(dateStr) {
      dateStr = dateStr || this._currentDate;
      return this._data.journal[dateStr] || '';
    },

    setJournal(text) {
      const dateStr = this._currentDate;
      this._data.journal[dateStr] = text;
      this._save();
      this._emit('journalSaved', { dateStr });
    },

    /* ------- 回收站 ------- */

    getRecycleBin() {
      return deepClone(this._data.recycleBin);
    },

    restoreTask(taskId) {
      const index = this._data.recycleBin.findIndex(item => item.task.id === taskId);
      if (index === -1) return;

      const { task, fromDate } = this._data.recycleBin.splice(index, 1)[0];
      task.completed = false;
      task.completedAt = null;

      // 恢复到原来的日期
      if (!this._data.tasks[fromDate]) {
        this._data.tasks[fromDate] = [];
      }
      task.order = this._data.tasks[fromDate].length;
      this._data.tasks[fromDate].push(task);

      this._save();
      this._emit('taskRestored', { task, fromDate });
    },

    clearRecycleBin() {
      this._data.recycleBin = [];
      this._save();
      this._emit('recycleBinCleared');
    },

    /* ------- 设置 ------- */

    getSettings() {
      return deepClone(this._data.settings);
    },

    updateSettings(updates) {
      Object.assign(this._data.settings, updates);
      this._save();
      this._emit('settingsChanged', this._data.settings);
    },

    /* ------- 番茄钟统计 ------- */

    getPomodoroStats(dateStr) {
      dateStr = dateStr || this._currentDate;
      return this._data.pomodoro[dateStr] || { sessions: 0, totalMinutes: 0 };
    },

    addPomodoroSession(minutes) {
      const dateStr = this._currentDate;
      if (!this._data.pomodoro[dateStr]) {
        this._data.pomodoro[dateStr] = { sessions: 0, totalMinutes: 0 };
      }
      this._data.pomodoro[dateStr].sessions++;
      this._data.pomodoro[dateStr].totalMinutes += minutes;
      this._save();
      this._emit('pomodoroCompleted', this._data.pomodoro[dateStr]);
    },

    /* ------- 统计数据 ------- */

    /** 获取指定日期的完成统计 */
    getStats(dateStr) {
      dateStr = dateStr || this._currentDate;
      const tasks = this._data.tasks[dateStr] || [];
      const total = tasks.length;
      const done = tasks.filter(t => t.completed).length;
      const pomo = this._data.pomodoro[dateStr] || { sessions: 0, totalMinutes: 0 };

      return {
        total,
        done,
        undone: total - done,
        percent: total > 0 ? Math.round((done / total) * 100) : 0,
        focusSessions: pomo.sessions,
        focusMinutes: pomo.totalMinutes,
        streak: this._data.streak.count,
      };
    },

    /** 获取近 7 天的历史数据（用于折线图） */
    getWeekHistory() {
      const result = [];
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const h = this._data.history[dateStr] || { total: 0, done: 0 };
        result.push({
          date: dateStr,
          label: `${d.getMonth() + 1}/${d.getDate()}`,
          ...h,
          percent: h.total > 0 ? Math.round((h.done / h.total) * 100) : 0,
        });
      }
      return result;
    },

    /* ------- 事件系统 ------- */

    /**
     * 监听事件
     * @param {string} event - 事件名
     * @param {Function} callback - 回调函数
     */
    on(event, callback) {
      if (!this._listeners[event]) {
        this._listeners[event] = [];
      }
      this._listeners[event].push(callback);
    },

    /** 移除事件监听 */
    off(event, callback) {
      if (!this._listeners[event]) return;
      this._listeners[event] = this._listeners[event].filter(cb => cb !== callback);
    },

    /** 触发事件 */
    _emit(event, data) {
      const cbs = this._listeners[event] || [];
      cbs.forEach(cb => {
        try { cb(data); } catch (e) { console.error(`[Store] 事件 ${event} 回调出错:`, e); }
      });
    },

    /* ------- 私有方法 ------- */

    /** 从 LocalStorage 加载数据 */
    _load() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          // 合并默认值（处理版本升级新增字段的情况）
          return { ...deepClone(DEFAULT_DATA), ...parsed };
        }
      } catch (e) {
        console.warn('[Store] 读取本地存储失败:', e);
      }
      return deepClone(DEFAULT_DATA);
    },

    /** 保存数据到 LocalStorage */
    _save() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this._data));
      } catch (e) {
        console.error('[Store] 保存到本地存储失败:', e);
      }
    },

    /** 自动清理超过 7 天的回收站任务 */
    _cleanRecycleBin() {
      const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
      const before = this._data.recycleBin.length;
      this._data.recycleBin = this._data.recycleBin.filter(
        item => item.deletedAt > sevenDaysAgo
      );
      const cleaned = before - this._data.recycleBin.length;
      if (cleaned > 0) {
        console.log(`[Store] 回收站自动清理了 ${cleaned} 个过期任务`);
        this._save();
      }
    },

    /** 处理重复任务：检查昨天的重复任务并复制到今天 */
    _processRepeatingTasks() {
      const today = new Date();
      const todayStr = getTodayStr();
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

      // 查找所有日期中有 repeat 设置的任务
      const allDates = Object.keys(this._data.tasks);
      const todayTasks = this._data.tasks[todayStr] || [];
      const todayTitles = new Set(todayTasks.map(t => t.title));
      let added = 0;

      for (const dateStr of allDates) {
        if (dateStr >= todayStr) continue; // 只看过去的日期
        const tasks = this._data.tasks[dateStr];
        for (const task of tasks) {
          if (task.repeat === 'none') continue;
          if (todayTitles.has(task.title)) continue; // 今天已有同名任务

          const dayOfWeek = today.getDay(); // 0=Sun, 1=Mon, ...

          let shouldRepeat = false;
          if (task.repeat === 'daily') {
            shouldRepeat = true;
          } else if (task.repeat === 'weekdays') {
            shouldRepeat = dayOfWeek >= 1 && dayOfWeek <= 5;
          } else if (task.repeat === 'weekly') {
            // 每周同一天重复
            const origDate = new Date(dateStr + 'T00:00:00');
            shouldRepeat = origDate.getDay() === dayOfWeek;
          }

          if (shouldRepeat) {
            if (!this._data.tasks[todayStr]) {
              this._data.tasks[todayStr] = [];
            }
            const newTask = {
              ...deepClone(task),
              id: generateId(),
              completed: false,
              completedAt: null,
              order: this._data.tasks[todayStr].length,
              createdAt: Date.now(),
              subtasks: task.subtasks.map(st => ({
                ...st,
                id: generateId(),
                completed: false,
              })),
            };
            this._data.tasks[todayStr].push(newTask);
            todayTitles.add(newTask.title);
            added++;
          }
        }
      }

      if (added > 0) {
        console.log(`[Store] 从重复任务自动生成了 ${added} 个今日任务`);
        this._save();
      }
    },

    /** 更新完成历史记录 */
    _updateHistory(dateStr) {
      const tasks = this._data.tasks[dateStr] || [];
      this._data.history[dateStr] = {
        total: tasks.length,
        done: tasks.filter(t => t.completed).length,
      };
    },

    /** 更新连续打卡天数 */
    _updateStreak() {
      const todayStr = getTodayStr();
      const todayTasks = this._data.tasks[todayStr] || [];
      const hasDoneToday = todayTasks.some(t => t.completed);

      if (hasDoneToday) {
        if (this._data.streak.lastDate === todayStr) {
          // 今天已经记录过了，不做处理
          return;
        }

        // 检查昨天是否有记录
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;

        if (this._data.streak.lastDate === yesterdayStr) {
          // 连续打卡
          this._data.streak.count++;
        } else if (this._data.streak.lastDate !== todayStr) {
          // 断了，重新开始
          this._data.streak.count = 1;
        }

        this._data.streak.lastDate = todayStr;
        this._save();
      }
    },
  };

  // 暴露到全局
  FlowDay.Store = Store;
  FlowDay.Utils = { generateId, getTodayStr, deepClone };
})();
