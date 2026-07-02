/* ============================================================
   FlowDay — 拖拽排序 (Drag & Drop)
   ============================================================
   说明：
   - 使用原生 HTML5 Drag and Drop API
   - 支持任务列表内的拖拽排序
   - 拖拽时显示视觉反馈（半透明、占位线）
   - 拖拽完成后更新 Store 中的任务顺序
   
   工作原理：
   1. 任务项设置 draggable="true"
   2. dragstart: 记录被拖拽的任务
   3. dragover: 判断放置位置，显示插入线
   4. drop: 计算新顺序，调用 Store.reorderTasks()
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const DragDrop = {
    /** 当前被拖拽的任务元素 */
    _draggedEl: null,
    
    /** 被拖拽任务的 ID */
    _draggedId: null,

    /** 任务列表容器 */
    _container: null,

    /**
     * 初始化拖拽排序
     */
    init() {
      this._container = document.getElementById('task-list');
      if (!this._container) return;

      this._bindEvents();
      console.log('[DragDrop] 初始化完成');
    },

    /** 绑定拖拽相关事件 */
    _bindEvents() {
      const container = this._container;

      // dragstart: 开始拖拽
      container.addEventListener('dragstart', (e) => {
        const taskItem = e.target.closest('.task-item');
        if (!taskItem) return;

        this._draggedEl = taskItem;
        this._draggedId = taskItem.dataset.taskId;

        // 设置拖拽数据
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', this._draggedId);

        // 添加拖拽样式（稍微延迟以显示拖拽效果）
        requestAnimationFrame(() => {
          taskItem.classList.add('dragging');
        });
      });

      // dragend: 拖拽结束
      container.addEventListener('dragend', (e) => {
        const taskItem = e.target.closest('.task-item');
        if (taskItem) {
          taskItem.classList.remove('dragging');
        }

        // 清除所有拖拽状态
        this._clearDragStates();
        this._draggedEl = null;
        this._draggedId = null;
      });

      // dragover: 拖拽经过（必须阻止默认才能 drop）
      container.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';

        const target = e.target.closest('.task-item');
        if (!target || target === this._draggedEl) return;

        // 清除之前的 drag-over 样式
        this._clearDragStates();

        // 判断鼠标在目标元素的上半部还是下半部
        const rect = target.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;

        if (e.clientY < midY) {
          // 插入到目标上方
          target.style.borderTop = '2px solid var(--color-primary)';
          target.dataset.dropPosition = 'before';
        } else {
          // 插入到目标下方
          target.style.borderBottom = '2px solid var(--color-primary)';
          target.dataset.dropPosition = 'after';
        }

        target.classList.add('drag-over');
      });

      // dragleave: 离开拖拽区域
      container.addEventListener('dragleave', (e) => {
        const target = e.target.closest('.task-item');
        if (target) {
          target.classList.remove('drag-over');
          target.style.borderTop = '';
          target.style.borderBottom = '';
          delete target.dataset.dropPosition;
        }
      });

      // drop: 放置
      container.addEventListener('drop', (e) => {
        e.preventDefault();
        
        const target = e.target.closest('.task-item');
        if (!target || target === this._draggedEl) return;

        const dropPosition = target.dataset.dropPosition || 'after';
        
        // 计算新的顺序
        this._reorder(target.dataset.taskId, dropPosition);

        // 清除状态
        this._clearDragStates();
      });
    },

    /** 执行重新排序 */
    _reorder(targetId, position) {
      const tasks = FlowDay.Store.getTasks();
      const orderedIds = tasks.sort((a, b) => a.order - b.order).map(t => t.id);

      // 从原位置移除被拖拽的任务
      const dragIndex = orderedIds.indexOf(this._draggedId);
      if (dragIndex === -1) return;
      orderedIds.splice(dragIndex, 1);

      // 找到目标位置
      let targetIndex = orderedIds.indexOf(targetId);
      if (targetIndex === -1) return;

      // 根据放置位置调整插入点
      if (position === 'after') {
        targetIndex++;
      }

      // 插入到新位置
      orderedIds.splice(targetIndex, 0, this._draggedId);

      // 通知 Store 更新顺序
      FlowDay.Store.reorderTasks(orderedIds);
    },

    /** 清除所有拖拽相关的临时样式 */
    _clearDragStates() {
      if (!this._container) return;
      const items = this._container.querySelectorAll('.task-item');
      items.forEach(item => {
        item.classList.remove('drag-over');
        item.style.borderTop = '';
        item.style.borderBottom = '';
        delete item.dataset.dropPosition;
      });
    },
  };

  FlowDay.DragDrop = DragDrop;
})();
