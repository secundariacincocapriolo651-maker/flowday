/* ============================================================
   FlowDay — 主题切换 (Theme Toggle)
   ============================================================
   说明：
   - 控制暗色 / 亮色主题的切换
   - 通过修改 <html> 元素的 data-theme 属性实现
   - 主题选择保存在 Store 中，刷新后记住
   - 切换时更新 theme-color meta 标签（影响浏览器地址栏颜色）
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const ThemeToggle = {
    /** 当前主题 */
    _currentTheme: 'dark',

    /** DOM 元素引用 */
    _switchEl: null,
    _thumbEl: null,

    /**
     * 初始化主题切换模块
     * 1. 从 Store 读取保存的主题
     * 2. 应用主题到页面
     * 3. 绑定切换按钮事件
     */
    init() {
      this._switchEl = document.getElementById('theme-switch');
      this._thumbEl = this._switchEl?.querySelector('.theme-switch__thumb');

      // 从 Store 读取保存的主题偏好
      const settings = FlowDay.Store.getSettings();
      this._currentTheme = settings.theme || 'dark';

      // 应用主题
      this._apply(this._currentTheme);

      // 绑定点击事件
      if (this._switchEl) {
        this._switchEl.addEventListener('click', () => this.toggle());
        
        // 支持键盘操作（无障碍）
        this._switchEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            this.toggle();
          }
        });
      }

      console.log('[ThemeToggle] 初始化完成，当前主题:', this._currentTheme);
    },

    /**
     * 切换主题
     * dark ↔ light
     */
    toggle() {
      this._currentTheme = this._currentTheme === 'dark' ? 'light' : 'dark';
      this._apply(this._currentTheme);

      // 保存到 Store
      FlowDay.Store.updateSettings({ theme: this._currentTheme });
    },

    /**
     * 获取当前主题
     * @returns {'dark' | 'light'}
     */
    getTheme() {
      return this._currentTheme;
    },

    /**
     * 应用主题到页面
     * @param {'dark' | 'light'} theme
     */
    _apply(theme) {
      // 设置 data-theme 属性（触发 CSS 变量切换）
      document.documentElement.setAttribute('data-theme', theme);

      // 更新切换按钮的图标
      if (this._thumbEl) {
        this._thumbEl.textContent = theme === 'dark' ? '🌙' : '☀️';
      }

      // 更新 ARIA 状态
      if (this._switchEl) {
        this._switchEl.setAttribute('aria-checked', theme === 'light');
      }

      // 更新浏览器地址栏颜色
      const metaThemeColor = document.querySelector('meta[name="theme-color"]');
      if (metaThemeColor) {
        metaThemeColor.setAttribute('content', theme === 'dark' ? '#0a0e27' : '#f8fafc');
      }

      // 通知粒子系统更新颜色（如果已初始化）
      if (FlowDay.Particles && FlowDay.Particles.onThemeChange) {
        FlowDay.Particles.onThemeChange(theme);
      }
    },
  };

  FlowDay.ThemeToggle = ThemeToggle;
})();
