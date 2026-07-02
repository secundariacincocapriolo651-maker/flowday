/* ============================================================
   FlowDay — 庆祝烟花特效 (Celebrations)
   ============================================================
   说明：
   - 当用户完成一个任务时，触发彩色烟花爆炸动画
   - 使用 Canvas 2D API 绘制
   - 烟花从屏幕底部升起，在顶部爆炸成多彩粒子
   - 粒子受重力影响自然下落，逐渐消失
   - 自动在动画结束后清理画布
   ============================================================ */

window.FlowDay = window.FlowDay || {};

(function () {
  'use strict';

  const Celebrations = {
    _canvas: null,
    _ctx: null,
    _particles: [],  // 喷出的礼花与彩带粒子
    _cannons: [],    // 礼花桶
    _animationId: null,
    _isAnimating: false,

    /** 礼花彩带调色板 */
    _palette: [
      '#7c3aed', // 紫色
      '#06d6a0', // 青绿
      '#f59e0b', // 金色
      '#ef4444', // 红色
      '#3b82f6', // 蓝色
      '#ec4899', // 粉色
      '#22c55e', // 绿色
      '#f97316', // 橙色
      '#a855f7', // 亮紫
      '#eab308', // 明黄
    ],

    /**
     * 初始化庆祝模块
     */
    init() {
      this._canvas = document.getElementById('celebration-canvas');
      if (!this._canvas) return;
      this._ctx = this._canvas.getContext('2d');
      this._resize();
      window.addEventListener('resize', () => this._resize());

      // 点击画布任意位置立即关闭礼花，返回原界面
      this._canvas.addEventListener('click', () => this._dismiss());

      console.log('[Celebrations] 初始化完成（礼花彩带模式）');
    },

    /** 立即关闭礼花动画，恢复界面 */
    _dismiss() {
      if (!this._isAnimating) return;

      // 停止动画循环
      this._isAnimating = false;
      if (this._animationId) {
        cancelAnimationFrame(this._animationId);
        this._animationId = null;
      }

      // 清空所有粒子和炮筒
      this._particles = [];
      this._cannons = [];

      // 清除画布并隐藏
      const w = window.innerWidth;
      const h = window.innerHeight;
      this._ctx.clearRect(0, 0, w, h);
      this._canvas.classList.remove('active');
    },

    _resize() {
      if (!this._canvas) return;
      const dpr = window.devicePixelRatio || 1;
      this._canvas.width = window.innerWidth * dpr;
      this._canvas.height = window.innerHeight * dpr;
      this._canvas.style.width = window.innerWidth + 'px';
      this._canvas.style.height = window.innerHeight + 'px';
      this._ctx.scale(dpr, dpr);
    },

    /**
     * 触发庆祝动画！
     * 在完成任务时调用
     * @param {number} intensity - 强度 1-3（1=普通任务，3=重要任务）
     */
    celebrate(intensity = 1) {
      if (!this._canvas) return;

      // 显示画布
      this._canvas.classList.add('active');

      // 根据任务优先级确定发射彩带数量
      const countPerCorner = intensity === 3 ? 90 : intensity === 2 ? 60 : 40;

      // 初始化左右两个礼花桶 (放置在角落外侧，准备滑入)
      const w = window.innerWidth;
      const h = window.innerHeight;
      this._cannons = [
        { side: 'left', x: 10, y: h + 10, angle: -Math.PI * 0.28, progress: 0, recoil: 0, fired: false, intensity: countPerCorner },
        { side: 'right', x: w - 10, y: h + 10, angle: -Math.PI * 0.72, progress: 0, recoil: 0, fired: false, intensity: countPerCorner }
      ];

      // 启动动画
      if (!this._isAnimating) {
        this._isAnimating = true;
        this._animate();
      }
    },

    /** 强力喷射礼花彩带 (更窄的角度、更高的速度) */
    _shootParticles(startX, startY, baseAngle, count) {
      for (let i = 0; i < count; i++) {
        // 极窄的角度范围：集中爆发 (±12度左右)
        const angleSpread = (Math.random() - 0.5) * Math.PI * 0.14;
        const angle = baseAngle + angleSpread;

        // 强力初速度 (爆发力极强，喷射更高)
        const speed = 45 + Math.random() * 35; 
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;

        // 随机选择形状
        const types = ['rect', 'rect', 'circle', 'ribbon', 'ribbon'];
        const type = types[Math.floor(Math.random() * types.length)];
        const color = this._palette[Math.floor(Math.random() * this._palette.length)];

        this._particles.push({
          x: startX,
          y: startY,
          vx,
          vy,
          color,
          type,
          size: 6 + Math.random() * 8,          
          length: 20 + Math.random() * 30,      
          angle: Math.random() * Math.PI * 2,   
          spin: (Math.random() - 0.5) * 0.4,    
          wobble: Math.random() * Math.PI * 2,  
          wobbleSpeed: 0.1 + Math.random() * 0.1, 
          life: 1,
          decay: 0.008 + Math.random() * 0.006, // 存活时间
          gravity: 0.45 + Math.random() * 0.35, // 稍微降低重力，让它们飞得更高更久
          drag: 0.94 + Math.random() * 0.03,    // 空气阻力
        });
      }
    },

    /** 动画主循环 */
    _animate() {
      if (!this._isAnimating) return;

      const ctx = this._ctx;
      const w = window.innerWidth;
      const h = window.innerHeight;

      // 干净清空画布
      ctx.clearRect(0, 0, w, h);

      // ==========================================
      // 1. 绘制并更新礼花炮筒
      // ==========================================
      for (let i = 0; i < this._cannons.length; i++) {
        const cannon = this._cannons[i];

        // 进场动画
        if (cannon.progress < 1 && !cannon.fired) {
          cannon.progress += 0.06;
          if (cannon.progress > 1) cannon.progress = 1;
        }

        // 发射判定
        if (cannon.progress >= 0.8 && !cannon.fired) {
          cannon.fired = true;
          cannon.recoil = 45; // 强烈的后坐力
          
          // 计算炮口位置并喷射彩带
          const tipX = cannon.x + Math.cos(cannon.angle) * 140;
          const tipY = cannon.y + Math.sin(cannon.angle) * 140;
          this._shootParticles(tipX, tipY, cannon.angle, cannon.intensity);
        }

        // 恢复后坐力
        if (cannon.recoil > 0) {
          cannon.recoil *= 0.8;
          if (cannon.recoil < 0.5) cannon.recoil = 0;
        }

        // 退场动画 (所有粒子消失后，炮筒缩回)
        if (this._particles.length === 0 && cannon.fired && cannon.recoil === 0) {
           cannon.progress -= 0.08;
           if (cannon.progress < 0) cannon.progress = 0;
        }

        // 绘制炮筒
        if (cannon.progress > 0) {
          ctx.save();
          
          // 平滑进场缓动函数 (Ease Out Cubic)
          const eased = 1 - Math.pow(1 - cannon.progress, 3);
          const offset = (1 - eased) * 150; // 从画面外滑入
          
          ctx.translate(cannon.x, cannon.y);
          // 沿着发射角度的反方向进行位移和后坐力退缩
          ctx.translate(-Math.cos(cannon.angle) * (offset + cannon.recoil), -Math.sin(cannon.angle) * (offset + cannon.recoil));
          
          ctx.rotate(cannon.angle);

          // 阴影
          ctx.shadowColor = 'rgba(0,0,0,0.5)';
          ctx.shadowBlur = 12;
          ctx.shadowOffsetY = 6;

          // 炮管主体 (稍微锥形，尺寸更大)
          ctx.beginPath();
          ctx.moveTo(0, -25);
          ctx.lineTo(140, -40);
          ctx.lineTo(140, 40);
          ctx.lineTo(0, 25);
          ctx.closePath();
          
          ctx.save();
          ctx.clip(); // 限制后续绘制在炮管范围内
          
          // 基础底色渐变
          const grad = ctx.createLinearGradient(0, -40, 0, 40);
          if (cannon.side === 'left') {
            grad.addColorStop(0, '#60a5fa');
            grad.addColorStop(0.5, '#2563eb');
            grad.addColorStop(1, '#1e3a8a');
          } else {
            grad.addColorStop(0, '#f472b6');
            grad.addColorStop(0.5, '#db2777');
            grad.addColorStop(1, '#831843');
          }
          ctx.fillStyle = grad;
          ctx.fill();

          // 绘制多彩斜条纹，充满节日气息
          const stripes = ['#fde047', '#22c55e', '#a855f7', '#f97316', '#06b6d4'];
          for (let s = 0; s < 5; s++) {
            ctx.fillStyle = stripes[s];
            ctx.beginPath();
            const xOffset = 20 + s * 25; // 条纹间距
            ctx.moveTo(xOffset, -50);
            ctx.lineTo(xOffset + 15, -50);
            ctx.lineTo(xOffset - 15, 50);
            ctx.lineTo(xOffset - 30, 50);
            ctx.closePath();
            ctx.fill();
          }

          ctx.restore(); // 结束 clip

          // 金色炮口高光边
          ctx.shadowColor = 'transparent';
          ctx.beginPath();
          ctx.moveTo(125, -38);
          ctx.lineTo(140, -40);
          ctx.lineTo(140, 40);
          ctx.lineTo(125, 38);
          ctx.closePath();
          ctx.fillStyle = '#fbbf24';
          ctx.fill();

          ctx.restore();
        }
      }

      // ==========================================
      // 2. 更新并绘制喷射出的粒子
      // ==========================================
      for (let i = this._particles.length - 1; i >= 0; i--) {
        const p = this._particles[i];

        // 物理更新
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.vx *= p.drag;
        p.vy *= p.drag;
        p.wobble += p.wobbleSpeed;
        p.angle += p.spin;
        p.life -= p.decay;

        // 超出屏幕底部或寿命终结则移除
        if (p.life <= 0 || p.y > h + 50) {
          this._particles.splice(i, 1);
          continue;
        }

        // 绘制粒子（利用 wobble 模拟真实的纸片和彩带在空中 3D 翻转）
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        const scaleX = Math.cos(p.wobble);
        ctx.scale(scaleX, 1);

        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;

        if (p.type === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.7);
        } else if (p.type === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.type === 'ribbon') {
          ctx.fillRect(-3, -p.length / 2, 6, p.length);
        }

        ctx.restore();
      }

      ctx.globalAlpha = 1;

      // 检查是否所有动画及炮筒退场均结束
      const isFinished = this._particles.length === 0 && this._cannons.every(c => c.progress <= 0 && c.fired);
      if (isFinished) {
        this._isAnimating = false;
        ctx.clearRect(0, 0, w, h);
        this._canvas.classList.remove('active');
        return;
      }

      this._animationId = requestAnimationFrame(() => this._animate());
    },
  };

  FlowDay.Celebrations = Celebrations;
})();
