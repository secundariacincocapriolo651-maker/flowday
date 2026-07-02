/* ============================================================
   FlowDay — 主应用入口 (App)
   ============================================================
   说明：
   - 这是整个应用的启动入口
   - 按正确顺序初始化所有模块
   - 管理置顶事项的加载/保存
   - 设置全局快捷键
   - 应用加载完成后的首屏动画
   
   初始化顺序很重要：
   1. Store（数据层，所有模块依赖它）
   2. ThemeToggle（主题，影响后续模块的颜色）
   3. Particles（背景动画）
   4. Celebrations（庆祝动画）
   5. DateNav（日期导航）
   6. TaskManager（任务管理 UI）
   7. Timeline（时间轴）
   8. DragDrop（拖拽排序）
   9. Statistics（统计数据）
   10. Journal（日记）
   11. RecycleBin（回收站）
   12. Notifications（通知）
   13. Pomodoro（番茄钟）
   14. Templates（模板）
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const App = {
    /**
     * 启动应用
     * 在 DOM 加载完成后调用
     */
    init() {
      console.log('🚀 FlowDay 启动中...');
      const startTime = performance.now();

      // 1. 初始化数据层
      FlowDay.Store.init();

      // 2. 主题切换
      FlowDay.ThemeToggle.init();

      // 3. 粒子背景
      FlowDay.Particles.init();

      // 4. 庆祝动画
      FlowDay.Celebrations.init();

      // 5. 日期导航
      FlowDay.DateNav.init();

      // 6. 任务管理
      FlowDay.TaskManager.init();

      // 7. 时间轴
      FlowDay.Timeline.init();

      // 8. 拖拽排序
      FlowDay.DragDrop.init();

      // 9. 统计数据
      FlowDay.Statistics.init();

      // 10. 每日随笔
      FlowDay.Journal.init();

      // 11. 回收站
      FlowDay.RecycleBin.init();

      // 12. 通知系统
      FlowDay.Notifications.init();

      // 13. 番茄钟
      FlowDay.Pomodoro.init();

      // 14. 模板导入
      FlowDay.Templates.init();

      // 15. 置顶事项
      this._initPinnedItem();

      // 完成！
      const elapsed = Math.round(performance.now() - startTime);
      console.log(`✅ FlowDay 启动完成！耗时 ${elapsed}ms`);

      // 首屏加载动画
      this._playEntryAnimation();
    },

    /** 初始化置顶事项 */
    _initPinnedItem() {
      const input = document.getElementById('pinned-input');
      if (!input) return;

      // 加载保存的置顶内容
      input.value = FlowDay.Store.getPinnedItem();

      // 实时保存（输入时）
      let saveTimer = null;
      input.addEventListener('input', () => {
        // 防抖：停止输入 500ms 后保存
        clearTimeout(saveTimer);
        saveTimer = setTimeout(() => {
          FlowDay.Store.setPinnedItem(input.value.trim());
        }, 500);
      });

      // 失去焦点时立即保存
      input.addEventListener('blur', () => {
        clearTimeout(saveTimer);
        FlowDay.Store.setPinnedItem(input.value.trim());
      });

      // 日期变化时更新内容
      FlowDay.Store.on('dateChange', () => {
        input.value = FlowDay.Store.getPinnedItem();
      });
    },

    /** 首屏入场动画 */
    _playEntryAnimation() {
      // 给各区域添加交错入场动画
      const sections = document.querySelectorAll('.main-content > section');
      sections.forEach((section, index) => {
        section.style.opacity = '0';
        section.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
          section.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
          section.style.opacity = '1';
          section.style.transform = 'translateY(0)';
        }, 100 + index * 100);
      });
    },
  };

  // DOM 加载完成后启动
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
  } else {
    // DOM 已经加载完成
    App.init();
  }

  FlowDay.App = App;
})();
