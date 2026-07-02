/* ============================================================
   FlowDay — 通知系统 (Notifications)
   ============================================================
   说明：
   - Toast 消息：短暂显示的操作反馈（右上角滑入）
   - 浏览器通知：到时间提醒（需要用户授权）
   - 逾期任务自动标红提醒
   - Toast 3 秒后自动消失，可手动关闭
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Notifications = {
    /** Toast 容器 */
    _container: null,

    /** 提醒检查定时器 */
    _reminderTimer: null,

    /** 已提醒的任务 ID 集合（防止重复提醒） */
    _notifiedTasks: new Set(),

    init() {
      this._container = document.getElementById('toast-container');

      // 请求浏览器通知权限
      this._requestPermission();

      // 每分钟检查一次是否有任务需要提醒
      this._reminderTimer = setInterval(() => this._checkReminders(), 60000);
      
      // 初始检查一次
      setTimeout(() => this._checkReminders(), 3000);

      console.log('[Notifications] 初始化完成');
    },

    /**
     * 显示 Toast 消息
     * @param {string} message - 消息内容
     * @param {'info' | 'success' | 'warning' | 'error'} type - 消息类型
     * @param {number} duration - 显示时长（毫秒）
     */
    toast(message, type = 'info', duration = 3000) {
      if (!this._container) return;

      const toast = document.createElement('div');
      toast.className = `toast toast--${type}`;
      toast.innerHTML = `
        <span style="flex: 1;">${message}</span>
        <button class="btn btn--ghost btn--sm" style="padding: 0; font-size: 14px; opacity: 0.6;" onclick="this.parentElement.remove()">✕</button>
      `;

      this._container.appendChild(toast);

      // 自动消失
      setTimeout(() => {
        toast.classList.add('exiting');
        setTimeout(() => toast.remove(), 300);
      }, duration);
    },

    /** 请求浏览器通知权限 */
    _requestPermission() {
      if ('Notification' in window && Notification.permission === 'default') {
        // 不主动弹出请求，等用户交互时再请求
        // 这里只是记录状态
      }
    },

    /** 发送浏览器通知 */
    _sendBrowserNotification(title, body) {
      if (!('Notification' in window)) return;
      
      if (Notification.permission === 'granted') {
        new Notification(title, {
          body,
          icon: '📋',
          badge: '📋',
          tag: 'flowday-reminder',
        });
      } else if (Notification.permission === 'default') {
        // 首次请求权限
        Notification.requestPermission().then(permission => {
          if (permission === 'granted') {
            new Notification(title, { body });
          }
        });
      }
    },

    /** 检查是否有任务需要提醒 */
    _checkReminders() {
      const todayStr = FlowDay.Utils.getTodayStr();
      const currentDate = FlowDay.Store.getCurrentDate();
      
      // 只在查看今天时提醒
      if (currentDate !== todayStr) return;

      const tasks = FlowDay.Store.getTasks(todayStr);
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();

      tasks.forEach(task => {
        if (task.completed || !task.startTime) return;
        if (this._notifiedTasks.has(task.id)) return;

        const [h, m] = task.startTime.split(':').map(Number);
        const taskMinutes = h * 60 + m;

        // 提前 5 分钟提醒
        if (taskMinutes - currentMinutes <= 5 && taskMinutes - currentMinutes >= 0) {
          this._notifiedTasks.add(task.id);
          this.toast(`⏰ 即将开始：${task.title}`, 'warning', 5000);
          this._sendBrowserNotification(
            '⏰ FlowDay 提醒',
            `"${task.title}" 将在 ${5 - (taskMinutes - currentMinutes)} 分钟后开始`
          );
        }

        // 逾期提醒
        const [eh, em] = (task.endTime || '').split(':').map(Number);
        if (eh !== undefined && em !== undefined) {
          const endMinutes = eh * 60 + em;
          if (currentMinutes > endMinutes && !this._notifiedTasks.has(task.id + '_overdue')) {
            this._notifiedTasks.add(task.id + '_overdue');
            this.toast(`⚠️ 已逾期：${task.title}`, 'error', 5000);
          }
        }
      });
    },

    /** 销毁 */
    destroy() {
      if (this._reminderTimer) {
        clearInterval(this._reminderTimer);
      }
    },
  };

  FlowDay.Notifications = Notifications;
})();
