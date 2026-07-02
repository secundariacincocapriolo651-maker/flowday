/* ============================================================
   FlowDay — 回收站 (Recycle Bin)
   ============================================================
   说明：
   - 管理已删除任务的查看和恢复
   - 点击头部回收站图标弹出弹窗
   - 显示最近 7 天内删除的任务
   - 支持恢复单个任务、清空回收站
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const RecycleBin = {
    _els: {},

    init() {
      this._els = {
        btn: document.getElementById('btn-recycle-bin'),
        backdrop: document.getElementById('recycle-modal-backdrop'),
        list: document.getElementById('recycle-list'),
        emptyState: document.getElementById('recycle-empty'),
        btnClose: document.getElementById('btn-close-recycle'),
        btnClear: document.getElementById('btn-clear-recycle'),
      };

      this._bindEvents();

      // 监听数据变化
      FlowDay.Store.on('taskDeleted', () => this._render());
      FlowDay.Store.on('taskRestored', () => this._render());
      FlowDay.Store.on('recycleBinCleared', () => this._render());

      console.log('[RecycleBin] 初始化完成');
    },

    _bindEvents() {
      const els = this._els;

      // 打开回收站
      els.btn?.addEventListener('click', () => this._open());

      // 关闭
      els.btnClose?.addEventListener('click', () => this._close());
      els.backdrop?.addEventListener('click', (e) => {
        if (e.target === els.backdrop) this._close();
      });

      // 清空回收站
      els.btnClear?.addEventListener('click', () => {
        if (confirm('确定要清空回收站吗？此操作不可撤回。')) {
          FlowDay.Store.clearRecycleBin();
          if (FlowDay.Notifications) {
            FlowDay.Notifications.toast('🧹 回收站已清空');
          }
        }
      });

      // 恢复/永久删除按钮（事件委托）
      els.list?.addEventListener('click', (e) => {
        const restoreBtn = e.target.closest('[data-action="restore"]');
        if (restoreBtn) {
          const taskId = restoreBtn.dataset.taskId;
          FlowDay.Store.restoreTask(taskId);
          if (FlowDay.Notifications) {
            FlowDay.Notifications.toast('♻️ 任务已恢复');
          }
        }
      });
    },

    _open() {
      this._render();
      this._els.backdrop?.classList.add('active');
    },

    _close() {
      this._els.backdrop?.classList.remove('active');
    },

    /** 渲染回收站列表 */
    _render() {
      const els = this._els;
      const items = FlowDay.Store.getRecycleBin();

      if (items.length === 0) {
        if (els.emptyState) els.emptyState.style.display = '';
        // 移除之前的列表项
        const existing = els.list?.querySelectorAll('.recycle-item');
        existing?.forEach(el => el.remove());
        return;
      }

      if (els.emptyState) els.emptyState.style.display = 'none';

      // 按删除时间倒序
      items.sort((a, b) => b.deletedAt - a.deletedAt);

      let html = '';
      items.forEach(item => {
        const task = item.task;
        const deleteDate = new Date(item.deletedAt);
        const timeStr = `${deleteDate.getMonth() + 1}/${deleteDate.getDate()} ${String(deleteDate.getHours()).padStart(2, '0')}:${String(deleteDate.getMinutes()).padStart(2, '0')}`;
        
        // 计算剩余天数
        const daysLeft = Math.ceil((item.deletedAt + 7 * 24 * 60 * 60 * 1000 - Date.now()) / (24 * 60 * 60 * 1000));

        html += `
          <div class="recycle-item" style="
            display: flex; align-items: center; gap: var(--space-md); 
            padding: var(--space-sm) var(--space-md); margin-bottom: var(--space-xs);
            border-radius: var(--radius-md); background: var(--bg-card);
            border: 1px solid var(--glass-border);
          ">
            <div style="flex: 1; min-width: 0;">
              <div style="font-size: var(--fs-sm); color: var(--text-primary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                ${this._escapeHtml(task.title)}
              </div>
              <div style="font-size: var(--fs-2xs); color: var(--text-tertiary);">
                删除于 ${timeStr} · 还剩 ${daysLeft} 天
              </div>
            </div>
            <button class="btn btn--secondary btn--sm" data-action="restore" data-task-id="${task.id}">
              ♻️ 恢复
            </button>
          </div>
        `;
      });

      // 替换列表内容（保留 empty state）
      const existing = els.list?.querySelectorAll('.recycle-item');
      existing?.forEach(el => el.remove());
      els.list?.insertAdjacentHTML('beforeend', html);
    },

    _escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },
  };

  FlowDay.RecycleBin = RecycleBin;
})();
