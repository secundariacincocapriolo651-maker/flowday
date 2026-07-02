/* ============================================================
   FlowDay — 任务管理器 (Task Manager)
   ============================================================
   说明：
   - 负责任务的 UI 渲染和用户交互
   - 连接 Store（数据）和 DOM（界面）
   - 处理：新增、编辑、删除、完成、复制、筛选
   - Modal 弹窗的打开/关闭/表单处理
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const TaskManager = {
    /** 当前编辑的任务 ID（null = 新增模式） */
    _editingTaskId: null,

    /** 当前筛选分类 */
    _activeFilter: 'all',

    /** DOM 元素缓存 */
    _els: {},

    /**
     * 初始化任务管理器
     */
    init() {
      this._els = {
        taskList: document.getElementById('task-list'),
        emptyState: document.getElementById('task-empty-state'),
        taskCount: document.getElementById('task-count'),
        filters: document.getElementById('task-filters'),
        // Modal
        modalBackdrop: document.getElementById('task-modal-backdrop'),
        modalTitle: document.getElementById('modal-title'),
        form: document.getElementById('task-form'),
        titleInput: document.getElementById('task-title'),
        notesInput: document.getElementById('task-notes'),
        startTimeInput: document.getElementById('task-start-time'),
        endTimeInput: document.getElementById('task-end-time'),
        prioritySelect: document.getElementById('task-priority'),
        categorySelect: document.getElementById('task-category'),
        customCategoryInput: document.getElementById('task-custom-category'),
        repeatSelect: document.getElementById('task-repeat'),
        subtaskList: document.getElementById('subtask-list'),
        // Buttons
        fabAdd: document.getElementById('fab-add-task'),
        btnCloseModal: document.getElementById('btn-close-modal'),
        btnCancelTask: document.getElementById('btn-cancel-task'),
        btnSaveTask: document.getElementById('btn-save-task'),
        btnAddSubtask: document.getElementById('btn-add-subtask'),
        btnSortPriority: document.getElementById('btn-sort-priority'),
      };

      this._bindCustomCategory();
      this._bindEvents();
      this._renderTasks();

      // 监听 Store 事件，数据变化时重新渲染
      FlowDay.Store.on('dateChange', () => this._renderTasks());
      FlowDay.Store.on('taskAdded', () => this._renderTasks());
      FlowDay.Store.on('taskUpdated', () => this._renderTasks());
      FlowDay.Store.on('taskDeleted', () => this._renderTasks());
      FlowDay.Store.on('taskToggled', () => this._renderTasks());
      FlowDay.Store.on('tasksReordered', () => this._renderTasks());
      FlowDay.Store.on('taskRestored', () => this._renderTasks());

      console.log('[TaskManager] 初始化完成');
    },

    /** 绑定事件 */
    _bindEvents() {
      const els = this._els;

      // FAB 按钮 → 打开新增弹窗
      els.fabAdd?.addEventListener('click', () => this._openModal());

      // 关闭弹窗
      els.btnCloseModal?.addEventListener('click', () => this._closeModal());
      els.btnCancelTask?.addEventListener('click', () => this._closeModal());
      els.modalBackdrop?.addEventListener('click', (e) => {
        if (e.target === els.modalBackdrop) this._closeModal();
      });

      // 保存任务
      els.btnSaveTask?.addEventListener('click', () => this._saveTask());

      // 添加子任务
      els.btnAddSubtask?.addEventListener('click', () => this._addSubtaskInput());

      // 分类筛选
      els.filters?.addEventListener('click', (e) => {
        const tag = e.target.closest('.filter-tag');
        if (tag) {
          this._setFilter(tag.dataset.filter);
        }
      });

      // 排序按钮
      els.btnSortPriority?.addEventListener('click', () => this._sortByPriority());

      // 任务列表的委托事件（点击操作按钮）
      els.taskList?.addEventListener('click', (e) => {
        const taskItem = e.target.closest('.task-item');
        if (!taskItem) return;

        const taskId = taskItem.dataset.taskId;

        // 完成复选框
        if (e.target.closest('.checkbox')) {
          this._toggleComplete(taskId);
          return;
        }

        // 编辑按钮
        if (e.target.closest('[data-action="edit"]')) {
          this._openModal(taskId);
          return;
        }

        // 删除按钮
        if (e.target.closest('[data-action="delete"]')) {
          this._deleteTask(taskId);
          return;
        }

        // 置顶按钮
        if (e.target.closest('[data-action="pin"]')) {
          this._pinTask(taskId);
          return;
        }

        // 复制按钮
        if (e.target.closest('[data-action="copy"]')) {
          this._copyTask(taskId);
          return;
        }
      });

      // ESC 关闭弹窗
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && els.modalBackdrop?.classList.contains('active')) {
          this._closeModal();
        }
      });

      // 取消置顶按钮
      const unpinBtn = document.getElementById('pinned-task-unpin');
      unpinBtn?.addEventListener('click', () => {
        const tasks = FlowDay.Store.getTasks();
        const pinnedTask = tasks.find(t => t.isPinned);
        if (pinnedTask) {
          this._pinTask(pinnedTask.id);
        }
      });
    },

    /* ------- 渲染 ------- */

    /** 渲染当前日期的任务列表 */
    _renderTasks() {
      const els = this._els;
      let tasks = FlowDay.Store.getTasks();

      // 应用筛选
      if (this._activeFilter !== 'all') {
        tasks = tasks.filter(t => t.category === this._activeFilter);
      }

      // 按 order 排序
      tasks.sort((a, b) => a.order - b.order);

      // 更新计数
      const allTasks = FlowDay.Store.getTasks();
      if (els.taskCount) {
        els.taskCount.textContent = `${allTasks.length} 项任务`;
      }

      // 渲染置顶任务区
      this._renderPinnedTask(tasks);

      // 空状态
      if (tasks.length === 0) {
        if (els.emptyState) els.emptyState.style.display = '';
        this._clearTaskItems();
        return;
      }
      if (els.emptyState) els.emptyState.style.display = 'none';

      // 渲染每个任务
      let html = '';
      tasks.forEach((task, index) => {
        html += this._renderTaskItem(task, index);
      });

      // 只更新任务项（保留空状态元素）
      this._clearTaskItems();
      els.taskList?.insertAdjacentHTML('beforeend', html);
    },

    /** 清除已有的任务项 DOM（保留空状态） */
    _clearTaskItems() {
      const els = this._els;
      if (!els.taskList) return;
      const items = els.taskList.querySelectorAll('.task-item');
      items.forEach(item => item.remove());
    },

    /** 渲染单个任务项 HTML */
    _renderTaskItem(task, index) {
      const completedClass = task.completed ? 'completed' : '';
      const overdueClass = this._isOverdue(task) ? 'overdue' : '';
      const priorityTag = this._getPriorityTag(task.priority);
      const categoryTag = this._getCategoryTag(task.category, task);
      const timeDisplay = this._getTimeDisplay(task);
      
      // 子任务进度
      let subtaskInfo = '';
      if (task.subtasks && task.subtasks.length > 0) {
        const done = task.subtasks.filter(st => st.completed).length;
        subtaskInfo = `<span class="tag tag--cat" style="font-size: 10px;">📋 ${done}/${task.subtasks.length}</span>`;
      }

      return `
        <div class="task-item ${completedClass} ${overdueClass} animate-slide-up animate-delay-${Math.min(index * 100, 500)}" 
             data-task-id="${task.id}" 
             draggable="true"
             role="listitem">
          <!-- 复选框 -->
          <label class="checkbox">
            <input type="checkbox" class="checkbox__input" ${task.completed ? 'checked' : ''} aria-label="标记完成">
            <span class="checkbox__mark"></span>
          </label>

          <!-- 任务内容 -->
          <div class="task-item__content">
            <div class="task-item__title">${this._escapeHtml(task.title)}</div>
            <div class="task-item__meta">
              ${timeDisplay}
              ${priorityTag}
              ${categoryTag}
              ${subtaskInfo}
            </div>
          </div>

          <!-- 操作按钮 -->
          <div class="task-item__actions">
            <button class="btn btn--ghost btn--icon btn--sm ${task.isPinned ? 'active' : ''}" data-action="pin" title="置顶" aria-label="置顶任务">📌</button>
            <button class="btn btn--ghost btn--icon btn--sm" data-action="edit" title="编辑" aria-label="编辑任务">✏️</button>
            <button class="btn btn--ghost btn--icon btn--sm" data-action="copy" title="复制" aria-label="复制任务">📋</button>
            <button class="btn btn--ghost btn--icon btn--sm" data-action="delete" title="删除" aria-label="删除任务">🗑️</button>
          </div>
        </div>
      `;
    },

    /** 渲染置顶任务区块 */
    _renderPinnedTask(tasks) {
      const pinnedContainer = document.getElementById('pinned-task');
      if (!pinnedContainer) return;

      const pinnedTask = tasks.find(t => t.isPinned);

      if (pinnedTask) {
        const titleEl = document.getElementById('pinned-task-title');
        const metaEl = document.getElementById('pinned-task-meta');
        
        if (titleEl) titleEl.textContent = pinnedTask.title;
        if (metaEl) {
          const time = this._getTimeDisplay(pinnedTask);
          const priority = this._getPriorityTag(pinnedTask.priority);
          metaEl.innerHTML = `${time} ${priority}`;
        }
        
        pinnedContainer.style.display = 'flex';
      } else {
        pinnedContainer.style.display = 'none';
      }
    },

    /* ------- Modal 弹窗 ------- */

    /** 打开新增/编辑弹窗 */
    _openModal(taskId = null) {
      const els = this._els;
      this._editingTaskId = taskId;

      // 重置表单
      els.form?.reset();
      els.subtaskList.innerHTML = '';

      if (taskId) {
        // 编辑模式：填充已有数据
        els.modalTitle.textContent = '编辑任务';
        const tasks = FlowDay.Store.getTasks();
        const task = tasks.find(t => t.id === taskId);
        if (task) {
          els.titleInput.value = task.title;
          els.notesInput.value = task.notes;
          els.startTimeInput.value = task.startTime;
          els.endTimeInput.value = task.endTime;
          els.prioritySelect.value = task.priority;
          els.categorySelect.value = task.category;
          els.repeatSelect.value = task.repeat;

          // 渲染子任务
          task.subtasks.forEach(st => {
            this._addSubtaskInput(st.title, st.id);
          });
        }
      } else {
        // 新增模式
        els.modalTitle.textContent = '新增任务';
      }

      // 显示弹窗
      els.modalBackdrop?.classList.add('active');
      
      // 聚焦标题输入框
      setTimeout(() => els.titleInput?.focus(), 300);
    },

    /** 关闭弹窗 */
    _closeModal() {
      this._els.modalBackdrop?.classList.remove('active');
      this._editingTaskId = null;
    },

    /** 保存任务（新增或更新） */
    _saveTask() {
      const els = this._els;
      const title = els.titleInput?.value.trim();

      if (!title) {
        els.titleInput?.classList.add('animate-shake');
        setTimeout(() => els.titleInput?.classList.remove('animate-shake'), 500);
        return;
      }

      // 收集子任务
      const subtaskInputs = els.subtaskList?.querySelectorAll('.subtask-input') || [];
      const subtasks = [];
      subtaskInputs.forEach(input => {
        const val = input.value.trim();
        if (val) {
          subtasks.push({ title: val });
        }
      });

      const taskData = {
        title,
        notes: els.notesInput?.value.trim() || '',
        startTime: els.startTimeInput?.value || '',
        endTime: els.endTimeInput?.value || '',
        priority: els.prioritySelect?.value || 'medium',
        category: els.categorySelect?.value || 'misc',
        repeat: els.repeatSelect?.value || 'none',
        subtasks,
      };

      if (this._editingTaskId) {
        // 更新
        FlowDay.Store.updateTask(this._editingTaskId, taskData);
        this._showToast('✅ 任务已更新');
      } else {
        // 新增
        FlowDay.Store.addTask(taskData);
        this._showToast('✨ 任务已添加');
      }

      this._closeModal();
    },

    /** 添加子任务输入框 */
    _addSubtaskInput(value = '', id = '') {
      const els = this._els;
      const div = document.createElement('div');
      div.style.cssText = 'display: flex; gap: 8px; align-items: center; margin-bottom: 4px;';
      div.innerHTML = `
        <input type="text" class="input subtask-input" placeholder="子任务名称..." 
               value="${this._escapeHtml(value)}" style="flex: 1; padding: 6px 12px; font-size: 13px;">
        <button type="button" class="btn btn--ghost btn--sm" onclick="this.parentElement.remove()" style="color: var(--color-danger);">✕</button>
      `;
      els.subtaskList?.appendChild(div);

      // 聚焦新添加的输入框
      const input = div.querySelector('input');
      if (input && !value) input.focus();
    },

    /* ------- 操作 ------- */

    /** 切换任务完成状态 */
    _toggleComplete(taskId) {
      const task = FlowDay.Store.toggleTaskComplete(taskId);
      if (task && task.completed) {
        // 触发庆祝动画！
        if (FlowDay.Celebrations) {
          const intensity = task.priority === 'high' ? 2 : 1;
          FlowDay.Celebrations.celebrate(intensity);
        }
        this._showToast('🎉 太棒了！任务完成！');
      }
    },

    /** 删除任务 */
    _deleteTask(taskId) {
      FlowDay.Store.deleteTask(taskId);
      this._showToast('🗑️ 已移入回收站');
    },

    /** 置顶/取消置顶任务 */
    _pinTask(taskId) {
      const task = FlowDay.Store.getTasks().find(t => t.id === taskId);
      if (!task) return;

      const isCurrentlyPinned = !!task.isPinned;

      // 如果是置顶操作，先取消当天的其他置顶任务
      if (!isCurrentlyPinned) {
        const tasks = FlowDay.Store.getTasks();
        tasks.forEach(t => {
          if (t.isPinned && t.id !== taskId) {
            FlowDay.Store.updateTask(t.id, { isPinned: false });
          }
        });
      }

      // 更新当前任务状态
      FlowDay.Store.updateTask(taskId, { isPinned: !isCurrentlyPinned });
    },

    /** 复制任务 */
    _copyTask(taskId) {
      FlowDay.Store.copyTask(taskId);
      this._showToast('📋 已复制任务');
    },

    /** 按优先级排序 */
    _sortByPriority() {
      const tasks = FlowDay.Store.getTasks();
      const priorityOrder = { high: 0, medium: 1, low: 2 };
      
      tasks.sort((a, b) => {
        // 已完成的放最后
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        // 优先级排序
        return (priorityOrder[a.priority] || 1) - (priorityOrder[b.priority] || 1);
      });

      const orderedIds = tasks.map(t => t.id);
      FlowDay.Store.reorderTasks(orderedIds);
      this._showToast('↕️ 已按优先级排序');
    },

    /** 设置筛选 */
    _setFilter(filter) {
      this._activeFilter = filter;

      // 更新 UI
      const tags = this._els.filters?.querySelectorAll('.filter-tag');
      tags?.forEach(tag => {
        tag.classList.toggle('active', tag.dataset.filter === filter);
      });

      this._renderTasks();
    },

    /* ------- 工具方法 ------- */

    /** 判断任务是否逾期 */
    _isOverdue(task) {
      if (task.completed || !task.endTime) return false;
      const now = new Date();
      const todayStr = FlowDay.Utils.getTodayStr();
      const currentDateStr = FlowDay.Store.getCurrentDate();
      
      // 只有今天的任务才判断逾期
      if (currentDateStr !== todayStr) return false;

      const [h, m] = task.endTime.split(':').map(Number);
      return now.getHours() > h || (now.getHours() === h && now.getMinutes() > m);
    },

    /** 获取优先级标签 HTML */
    _getPriorityTag(priority) {
      const map = {
        high: '<span class="tag tag--priority-high">高</span>',
        medium: '<span class="tag tag--priority-medium">中</span>',
        low: '<span class="tag tag--priority-low">低</span>',
      };
      return map[priority] || '';
    },

    /** 获取分类标签 HTML */
    _getCategoryTag(category, task) {
      const map = {
        work: '<span class="tag tag--cat-work">工作</span>',
        study: '<span class="tag tag--cat-study">学习</span>',
        life: '<span class="tag tag--cat-life">生活</span>',
        fitness: '<span class="tag tag--cat-fitness">健身</span>',
        commute: '<span class="tag tag--cat-commute">通勤</span>',
        misc: '<span class="tag tag--cat-misc">琐事</span>',
        goal: '<span class="tag tag--cat-goal">目标</span>',
      };
      // 自定义分类：custom_xxx 格式
      if (category && category.startsWith('custom_')) {
        const tagId = category.replace('custom_', '');
        const customTag = (this._customTags || []).find(t => t.id === tagId);
        const name = customTag ? customTag.name : (task && task.customCategoryName) || '自定义';
        return `<span class="tag tag--cat-custom">${this._escapeHtml(name)}</span>`;
      }
      // 兼容旧的 custom 格式
      if (category === 'custom') {
        const name = (task && task.customCategoryName) || '自定义';
        return `<span class="tag tag--cat-custom">${this._escapeHtml(name)}</span>`;
      }
      return map[category] || '';
    },

    /** 绑定自定义分类系统（无限添加） */
    _bindCustomCategory() {
      const els = this._els;
      const addBtn = document.getElementById('btn-add-custom-tag');

      // 加载已保存的自定义分类
      this._customTags = this._loadCustomTags();
      this._renderCustomFilterTags();
      this._syncCustomOptionsToSelect();

      // 点击 ＋ 按钮添加新分类
      addBtn?.addEventListener('click', (e) => {
        e.stopPropagation();
        this._showAddTagInput(addBtn);
      });

      // 表单下拉：选中自定义分类时隐藏额外输入框（不再需要）
      els.categorySelect?.addEventListener('change', () => {
        if (els.customCategoryInput) {
          els.customCategoryInput.style.display = 'none';
        }
      });
    },

    /** 从 localStorage 加载自定义标签列表 */
    _loadCustomTags() {
      try {
        return JSON.parse(localStorage.getItem('flowday_custom_tags') || '[]');
      } catch {
        return [];
      }
    },

    /** 保存自定义标签列表到 localStorage */
    _saveCustomTags() {
      localStorage.setItem('flowday_custom_tags', JSON.stringify(this._customTags));
    },

    /** 渲染筛选栏中的自定义标签 */
    _renderCustomFilterTags() {
      const filters = this._els.filters;
      const addBtn = document.getElementById('btn-add-custom-tag');
      if (!filters || !addBtn) return;

      // 清除已有的自定义标签
      filters.querySelectorAll('.filter-tag--custom').forEach(el => el.remove());

      // 在 ＋ 按钮前插入每个自定义标签
      this._customTags.forEach(tag => {
        const btn = document.createElement('button');
        btn.className = 'filter-tag filter-tag--custom';
        btn.dataset.filter = `custom_${tag.id}`;
        btn.textContent = `✏️ ${tag.name}`;
        btn.title = '单击筛选 · 双击改名 · 右键删除';

        // 双击重命名
        btn.addEventListener('dblclick', (e) => {
          e.preventDefault();
          e.stopPropagation();
          this._renameCustomTag(tag.id, btn);
        });

        // 右键删除
        btn.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          this._deleteCustomTag(tag.id);
        });

        filters.insertBefore(btn, addBtn);
      });
    },

    /** 同步自定义分类到表单下拉 */
    _syncCustomOptionsToSelect() {
      const select = this._els.categorySelect;
      if (!select) return;

      // 移除旧的自定义选项
      select.querySelectorAll('option[data-custom]').forEach(el => el.remove());

      // 添加新的
      this._customTags.forEach(tag => {
        const option = document.createElement('option');
        option.value = `custom_${tag.id}`;
        option.textContent = `✏️ ${tag.name}`;
        option.dataset.custom = 'true';
        select.appendChild(option);
      });
    },

    /** 显示添加标签的输入框 */
    _showAddTagInput(addBtn) {
      // 防止重复创建
      if (addBtn.parentNode.querySelector('.filter-tag-input')) return;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'filter-tag-input';
      input.placeholder = '输入名称...';
      input.maxLength = 8;
      input.style.cssText = `
        width: 80px; padding: 4px 8px; font-size: var(--fs-xs);
        border: 1px solid var(--color-primary); border-radius: var(--radius-full);
        background: var(--glass-bg-strong); color: var(--text-primary);
        outline: none; text-align: center;
      `;

      addBtn.parentNode.insertBefore(input, addBtn);
      input.focus();

      const finish = () => {
        const name = input.value.trim();
        input.remove();
        if (name) {
          this._addCustomTag(name);
        }
      };

      input.addEventListener('blur', finish);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
        if (e.key === 'Escape') { input.value = ''; input.blur(); }
      });
    },

    /** 添加一个新的自定义标签 */
    _addCustomTag(name) {
      const id = Date.now().toString(36);
      this._customTags.push({ id, name });
      this._saveCustomTags();
      this._renderCustomFilterTags();
      this._syncCustomOptionsToSelect();

      if (FlowDay.Notifications) {
        FlowDay.Notifications.toast(`✅ 已添加分类「${name}」`, 'success');
      }
    },

    /** 重命名自定义标签 */
    _renameCustomTag(tagId, btnEl) {
      const tag = this._customTags.find(t => t.id === tagId);
      if (!tag) return;

      const input = document.createElement('input');
      input.type = 'text';
      input.className = 'filter-tag-input';
      input.value = tag.name;
      input.maxLength = 8;
      input.style.cssText = `
        width: 80px; padding: 4px 8px; font-size: var(--fs-xs);
        border: 1px solid var(--color-primary); border-radius: var(--radius-full);
        background: var(--glass-bg-strong); color: var(--text-primary);
        outline: none; text-align: center;
      `;

      btnEl.style.display = 'none';
      btnEl.parentNode.insertBefore(input, btnEl.nextSibling);
      input.focus();
      input.select();

      const finish = () => {
        const newName = input.value.trim() || tag.name;
        tag.name = newName;
        this._saveCustomTags();
        this._renderCustomFilterTags();
        this._syncCustomOptionsToSelect();
        input.remove();
        btnEl.style.display = '';
      };

      input.addEventListener('blur', finish);
      input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') { e.preventDefault(); input.blur(); }
        if (e.key === 'Escape') { input.value = tag.name; input.blur(); }
      });
    },

    /** 删除自定义标签 */
    _deleteCustomTag(tagId) {
      const tag = this._customTags.find(t => t.id === tagId);
      if (!tag) return;
      if (!confirm(`确定删除分类「${tag.name}」吗？`)) return;

      this._customTags = this._customTags.filter(t => t.id !== tagId);
      this._saveCustomTags();
      this._renderCustomFilterTags();
      this._syncCustomOptionsToSelect();

      // 如果当前筛选的就是这个分类，切回全部
      if (this._activeFilter === `custom_${tagId}`) {
        this._setFilter('all');
      }

      if (FlowDay.Notifications) {
        FlowDay.Notifications.toast(`🗑️ 已删除分类「${tag.name}」`);
      }
    },

    /** 获取时间显示 */
    _getTimeDisplay(task) {
      if (!task.startTime && !task.endTime) return '';
      const start = task.startTime || '?';
      const end = task.endTime || '?';
      return `<span class="task-item__time">🕐 ${start} - ${end}</span>`;
    },

    /** HTML 转义（防止 XSS） */
    _escapeHtml(str) {
      const div = document.createElement('div');
      div.textContent = str;
      return div.innerHTML;
    },

    /** 显示 Toast 通知 */
    _showToast(message) {
      if (FlowDay.Notifications && FlowDay.Notifications.toast) {
        FlowDay.Notifications.toast(message);
      }
    },
  };

  FlowDay.TaskManager = TaskManager;
})();
