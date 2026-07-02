/* ============================================================
   FlowDay — 每日随笔 (Journal)
   ============================================================
   说明：
   - 管理可折叠的「每日随笔」区域
   - 自动加载/保存当天的日记内容
   - 点击头部展开/折叠
   - 支持自动保存（失去焦点时）和手动保存
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Journal = {
    _els: {},

    /**
     * 初始化每日随笔模块
     */
    init() {
      this._els = {
        section: document.getElementById('journal-section'),
        toggle: document.getElementById('journal-toggle'),
        body: document.getElementById('journal-body'),
        textarea: document.getElementById('journal-textarea'),
        btnSave: document.getElementById('btn-save-journal'),
      };

      // 加载当天内容
      this._loadContent();

      // 绑定事件
      this._bindEvents();

      // 监听日期变化
      FlowDay.Store.on('dateChange', () => this._loadContent());

      console.log('[Journal] 初始化完成');
    },

    _bindEvents() {
      const els = this._els;

      // 折叠/展开
      els.toggle?.addEventListener('click', () => this._toggleExpand());
      els.toggle?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this._toggleExpand();
        }
      });

      // 手动保存
      els.btnSave?.addEventListener('click', () => this._save());

      // 自动保存（失去焦点时）
      els.textarea?.addEventListener('blur', () => this._save());

      // Ctrl+S 保存
      els.textarea?.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 's') {
          e.preventDefault();
          this._save();
        }
      });
    },

    /** 切换展开/折叠 */
    _toggleExpand() {
      const section = this._els.section;
      if (!section) return;

      const isExpanded = section.classList.toggle('expanded');
      
      // 更新 ARIA
      this._els.toggle?.setAttribute('aria-expanded', isExpanded);
      
      // 展开时聚焦到文本框
      if (isExpanded) {
        setTimeout(() => this._els.textarea?.focus(), 400);
      }
    },

    /** 加载当天的日记内容 */
    _loadContent() {
      const content = FlowDay.Store.getJournal();
      if (this._els.textarea) {
        this._els.textarea.value = content;
      }
    },

    /** 保存日记内容 */
    _save() {
      const content = this._els.textarea?.value || '';
      FlowDay.Store.setJournal(content);

      // 显示保存成功提示
      if (FlowDay.Notifications && FlowDay.Notifications.toast) {
        FlowDay.Notifications.toast('💾 随笔已保存');
      }
    },
  };

  FlowDay.Journal = Journal;
})();
