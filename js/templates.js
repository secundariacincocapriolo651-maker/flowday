/* ============================================================
   FlowDay — 模板导入 (Templates)
   ============================================================
   说明：
   - 提供预设日程模板，一键导入当天任务
   - 模板分类：上班族、学生、健身、休息日
   - 点击模板卡片后，自动将模板中的任务添加到当天
   - 用户可以导入后再调整
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  /** 预设模板数据 */
  const TEMPLATES = [
    {
      id: 'office-worker',
      name: '💼 上班族日程',
      description: '标准上班族的一天，包含通勤、工作、午休、运动',
      tasks: [
        { title: '起床洗漱', startTime: '07:00', endTime: '07:30', category: 'life', priority: 'medium' },
        { title: '早餐', startTime: '07:30', endTime: '08:00', category: 'life', priority: 'low' },
        { title: '通勤上班', startTime: '08:00', endTime: '09:00', category: 'commute', priority: 'medium' },
        { title: '上午工作', startTime: '09:00', endTime: '12:00', category: 'work', priority: 'high' },
        { title: '午餐 + 午休', startTime: '12:00', endTime: '13:30', category: 'life', priority: 'low' },
        { title: '下午工作', startTime: '13:30', endTime: '18:00', category: 'work', priority: 'high' },
        { title: '通勤回家', startTime: '18:00', endTime: '19:00', category: 'commute', priority: 'medium' },
        { title: '晚餐', startTime: '19:00', endTime: '19:30', category: 'life', priority: 'low' },
        { title: '运动/散步', startTime: '19:30', endTime: '20:30', category: 'fitness', priority: 'medium' },
        { title: '个人时间/学习', startTime: '20:30', endTime: '22:00', category: 'study', priority: 'medium' },
        { title: '准备睡觉', startTime: '22:00', endTime: '22:30', category: 'life', priority: 'low' },
      ],
    },
    {
      id: 'student',
      name: '📚 学生学习规划',
      description: '高效学习日，番茄工作法安排，劳逸结合',
      tasks: [
        { title: '起床 + 早读', startTime: '06:30', endTime: '07:30', category: 'study', priority: 'medium' },
        { title: '早餐', startTime: '07:30', endTime: '08:00', category: 'life', priority: 'low' },
        { title: '上午课程/自习 (1)', startTime: '08:00', endTime: '10:00', category: 'study', priority: 'high' },
        { title: '课间休息', startTime: '10:00', endTime: '10:15', category: 'life', priority: 'low' },
        { title: '上午课程/自习 (2)', startTime: '10:15', endTime: '12:00', category: 'study', priority: 'high' },
        { title: '午餐 + 午休', startTime: '12:00', endTime: '14:00', category: 'life', priority: 'low' },
        { title: '下午课程/自习', startTime: '14:00', endTime: '17:00', category: 'study', priority: 'high' },
        { title: '运动锻炼', startTime: '17:00', endTime: '18:00', category: 'fitness', priority: 'medium' },
        { title: '晚餐', startTime: '18:00', endTime: '18:30', category: 'life', priority: 'low' },
        { title: '晚自习/复习', startTime: '19:00', endTime: '21:30', category: 'study', priority: 'high' },
        { title: '放松 + 洗漱', startTime: '21:30', endTime: '22:30', category: 'life', priority: 'low' },
      ],
    },
    {
      id: 'fitness',
      name: '💪 健身训练日',
      description: '以运动为核心的一天，包含热身、训练、恢复',
      tasks: [
        { title: '起床 + 空腹有氧', startTime: '06:30', endTime: '07:15', category: 'fitness', priority: 'high' },
        { title: '高蛋白早餐', startTime: '07:30', endTime: '08:00', category: 'life', priority: 'medium' },
        { title: '上午工作/学习', startTime: '09:00', endTime: '12:00', category: 'work', priority: 'medium' },
        { title: '午餐（碳水补充）', startTime: '12:00', endTime: '12:45', category: 'life', priority: 'medium' },
        { title: '消化休息', startTime: '12:45', endTime: '14:00', category: 'life', priority: 'low' },
        { title: '热身拉伸', startTime: '14:00', endTime: '14:20', category: 'fitness', priority: 'high' },
        { title: '力量训练', startTime: '14:20', endTime: '15:30', category: 'fitness', priority: 'high' },
        { title: '有氧训练', startTime: '15:30', endTime: '16:00', category: 'fitness', priority: 'medium' },
        { title: '拉伸放松', startTime: '16:00', endTime: '16:20', category: 'fitness', priority: 'medium' },
        { title: '训练后加餐', startTime: '16:30', endTime: '17:00', category: 'life', priority: 'medium' },
        { title: '晚餐', startTime: '18:30', endTime: '19:00', category: 'life', priority: 'low' },
        { title: '放松/恢复', startTime: '20:00', endTime: '22:00', category: 'life', priority: 'low' },
      ],
    },
    {
      id: 'rest-day',
      name: '🌴 休息日规划',
      description: '轻松的休息日，适度放松但不浪费时间',
      tasks: [
        { title: '自然醒 + 赖床', startTime: '08:30', endTime: '09:00', category: 'life', priority: 'low' },
        { title: '慢悠悠早餐', startTime: '09:00', endTime: '09:45', category: 'life', priority: 'low' },
        { title: '家务整理', startTime: '10:00', endTime: '11:00', category: 'life', priority: 'medium' },
        { title: '兴趣爱好/阅读', startTime: '11:00', endTime: '12:00', category: 'goal', priority: 'medium' },
        { title: '外出午餐/做饭', startTime: '12:00', endTime: '13:00', category: 'life', priority: 'low' },
        { title: '午睡', startTime: '13:00', endTime: '14:00', category: 'life', priority: 'low' },
        { title: '出门散步/逛街', startTime: '14:30', endTime: '16:30', category: 'life', priority: 'low' },
        { title: '下午茶', startTime: '16:30', endTime: '17:00', category: 'life', priority: 'low' },
        { title: '个人学习/副业', startTime: '17:00', endTime: '18:30', category: 'goal', priority: 'medium' },
        { title: '晚餐', startTime: '18:30', endTime: '19:30', category: 'life', priority: 'low' },
        { title: '看电影/追剧', startTime: '20:00', endTime: '22:00', category: 'life', priority: 'low' },
        { title: '规划明日待办', startTime: '22:00', endTime: '22:30', category: 'goal', priority: 'medium' },
      ],
    },
  ];

  const Templates = {
    _els: {},

    init() {
      this._els = {
        btn: document.getElementById('btn-templates'),
        backdrop: document.getElementById('templates-modal-backdrop'),
        btnClose: document.getElementById('btn-close-templates'),
        list: document.getElementById('template-list'),
      };

      this._bindEvents();
      this._renderTemplates();
      console.log('[Templates] 初始化完成');
    },

    _bindEvents() {
      const els = this._els;

      els.btn?.addEventListener('click', () => this._open());
      els.btnClose?.addEventListener('click', () => this._close());
      els.backdrop?.addEventListener('click', (e) => {
        if (e.target === els.backdrop) this._close();
      });

      // 模板卡片点击（事件委托）
      els.list?.addEventListener('click', (e) => {
        const card = e.target.closest('[data-template-id]');
        if (card) {
          this._applyTemplate(card.dataset.templateId);
        }
      });
    },

    _open() {
      this._els.backdrop?.classList.add('active');
    },

    _close() {
      this._els.backdrop?.classList.remove('active');
    },

    /** 渲染模板列表 */
    _renderTemplates() {
      const list = this._els.list;
      if (!list) return;

      let html = '';
      TEMPLATES.forEach(tpl => {
        html += `
          <div class="template-card" data-template-id="${tpl.id}" style="
            padding: var(--space-md); border-radius: var(--radius-md);
            background: var(--bg-card); border: 1px solid var(--glass-border);
            cursor: pointer; transition: all 0.2s ease;
          " onmouseover="this.style.background='var(--bg-card-hover)';this.style.transform='translateX(4px)'"
             onmouseout="this.style.background='var(--bg-card)';this.style.transform=''">
            <div style="font-size: var(--fs-base); font-weight: var(--fw-semibold); color: var(--text-primary); margin-bottom: 4px;">
              ${tpl.name}
            </div>
            <div style="font-size: var(--fs-xs); color: var(--text-secondary);">
              ${tpl.description}
            </div>
            <div style="font-size: var(--fs-2xs); color: var(--text-tertiary); margin-top: 4px;">
              📋 ${tpl.tasks.length} 项任务
            </div>
          </div>
        `;
      });

      list.innerHTML = html;
    },

    /** 应用模板到当天 */
    _applyTemplate(templateId) {
      const template = TEMPLATES.find(t => t.id === templateId);
      if (!template) return;

      // 确认
      const existingTasks = FlowDay.Store.getTasks();
      if (existingTasks.length > 0) {
        if (!confirm(`当前已有 ${existingTasks.length} 个任务，确定要导入模板吗？\n（不会删除现有任务，会追加新任务）`)) {
          return;
        }
      }

      // 导入每个任务
      template.tasks.forEach(task => {
        FlowDay.Store.addTask({
          title: task.title,
          startTime: task.startTime,
          endTime: task.endTime,
          category: task.category,
          priority: task.priority,
          notes: '',
          repeat: 'none',
          subtasks: [],
        });
      });

      this._close();

      if (FlowDay.Notifications) {
        FlowDay.Notifications.toast(`📋 已导入「${template.name}」的 ${template.tasks.length} 个任务`, 'success', 4000);
      }
    },
  };

  FlowDay.Templates = Templates;
})();
