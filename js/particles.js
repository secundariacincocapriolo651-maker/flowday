/* ============================================================
   FlowDay — 粒子背景动画 (Particles)
   ============================================================
   说明：
   - 使用 Canvas 2D API 绘制动态粒子流效果
   - 粒子会随机浮动，相近粒子之间绘制连线
   - 自动适配主题颜色变化
   - 性能优化：使用 requestAnimationFrame，
     屏幕不可见时自动暂停（节省资源）
   
   原理：
   1. 生成 N 个随机粒子（位置、速度、大小）
   2. 每帧更新位置，到达边界时反弹
   3. 计算粒子间距离，距离近的画半透明连线
   4. 不断循环形成流动效果
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Particles = {
    /** Canvas 元素和上下文 */
    _canvas: null,
    _ctx: null,

    /** 粒子数组 */
    _particles: [],

    /** 动画帧 ID（用于取消） */
    _animationId: null,

    /** 是否正在运行 */
    _running: false,

    /** 配置参数 */
    _config: {
      particleCount: 50,      // 粒子数量
      maxSpeed: 0.5,           // 最大移动速度
      particleSize: 2,         // 粒子半径
      linkDistance: 150,        // 连线最大距离
      linkOpacity: 0.15,       // 连线透明度
      colors: {
        dark: {
          particle: 'rgba(124, 58, 237, 0.6)',    // 紫色粒子
          link: 'rgba(124, 58, 237, 0.1)',          // 紫色连线
        },
        light: {
          particle: 'rgba(99, 102, 241, 0.4)',     // 靛蓝粒子
          link: 'rgba(99, 102, 241, 0.08)',         // 靛蓝连线
        },
      },
    },

    /** 当前使用的颜色（跟随主题） */
    _currentColors: null,

    /**
     * 初始化粒子系统
     * 1. 获取 Canvas
     * 2. 设置尺寸
     * 3. 生成粒子
     * 4. 启动动画
     */
    init() {
      this._canvas = document.getElementById('particles-canvas');
      if (!this._canvas) return;

      this._ctx = this._canvas.getContext('2d');
      this._currentColors = this._config.colors.dark;

      // 设置 Canvas 尺寸
      this._resize();

      // 生成初始粒子
      this._createParticles();

      // 监听窗口大小变化
      window.addEventListener('resize', () => this._resize());

      // 监听页面可见性变化（切换标签页时暂停）
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          this._stop();
        } else {
          this._start();
        }
      });

      // 启动动画
      this._start();

      console.log('[Particles] 初始化完成，粒子数量:', this._config.particleCount);
    },

    /**
     * 主题变化时更新粒子颜色
     * 由 ThemeToggle 调用
     */
    onThemeChange(theme) {
      this._currentColors = this._config.colors[theme] || this._config.colors.dark;
    },

    /** 调整 Canvas 大小以匹配窗口 */
    _resize() {
      if (!this._canvas) return;

      // 使用 devicePixelRatio 确保高清屏清晰
      const dpr = window.devicePixelRatio || 1;
      this._canvas.width = window.innerWidth * dpr;
      this._canvas.height = window.innerHeight * dpr;
      this._canvas.style.width = window.innerWidth + 'px';
      this._canvas.style.height = window.innerHeight + 'px';
      this._ctx.scale(dpr, dpr);

      // 重新生成粒子（适配新尺寸）
      if (this._particles.length > 0) {
        this._createParticles();
      }
    },

    /** 生成随机粒子 */
    _createParticles() {
      this._particles = [];
      const w = window.innerWidth;
      const h = window.innerHeight;

      // 根据屏幕大小动态调整粒子数量
      const count = Math.min(
        this._config.particleCount,
        Math.floor((w * h) / 15000)  // 小屏幕减少粒子
      );

      for (let i = 0; i < count; i++) {
        this._particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * this._config.maxSpeed * 2,
          vy: (Math.random() - 0.5) * this._config.maxSpeed * 2,
          size: Math.random() * this._config.particleSize + 1,
          opacity: Math.random() * 0.5 + 0.3,
        });
      }
    },

    /** 启动动画循环 */
    _start() {
      if (this._running) return;
      this._running = true;
      this._animate();
    },

    /** 停止动画循环 */
    _stop() {
      this._running = false;
      if (this._animationId) {
        cancelAnimationFrame(this._animationId);
        this._animationId = null;
      }
    },

    /** 动画主循环（每帧执行一次） */
    _animate() {
      if (!this._running) return;

      this._update();   // 更新粒子位置
      this._draw();     // 绘制到 Canvas

      this._animationId = requestAnimationFrame(() => this._animate());
    },

    /** 更新所有粒子的位置 */
    _update() {
      const w = window.innerWidth;
      const h = window.innerHeight;

      for (const p of this._particles) {
        // 移动
        p.x += p.vx;
        p.y += p.vy;

        // 边界反弹
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        // 确保在范围内
        p.x = Math.max(0, Math.min(w, p.x));
        p.y = Math.max(0, Math.min(h, p.y));
      }
    },

    /** 绘制所有粒子和连线 */
    _draw() {
      const ctx = this._ctx;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // 清空画布
      ctx.clearRect(0, 0, w, h);

      const particles = this._particles;
      const linkDist = this._config.linkDistance;
      const colors = this._currentColors;

      // 绘制连线（粒子间距离小于 linkDistance 时连线）
      ctx.strokeStyle = colors.link;
      ctx.lineWidth = 0.5;

      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < linkDist) {
            // 距离越近线越不透明
            const opacity = (1 - dist / linkDist) * this._config.linkOpacity;
            ctx.globalAlpha = opacity;
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }

      // 绘制粒子
      for (const p of particles) {
        ctx.globalAlpha = p.opacity;
        ctx.fillStyle = colors.particle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    },
  };

  FlowDay.Particles = Particles;
})();
