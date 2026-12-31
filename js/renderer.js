import { PALETTE, PHYSICS } from './config.js';

export class GameRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.camX = 0;
    this.camY = 0;
    this.zoom = 1;
    this.particles = [];
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawnDust(x, y, count = 2) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 3.5,
        vy: -Math.random() * 2.2 - 0.5,
        life: 1,
        size: 3 + Math.random() * 3
      });
    }
  }

  render(physics) {
    const ctx = this.ctx;
    const car = physics.car;

    // Smooth predictive camera framing
    if (car) {
      const targetX = car.chassis.position.x + Math.min(180, car.chassis.velocity.x * 16);
      const targetY = car.chassis.position.y - 45;
      this.camX += (targetX - this.camX) * 0.12;
      this.camY += (targetY - this.camY) * 0.1;

      const speed = physics.getSpeed();
      const desiredZoom = Math.max(0.72, Math.min(1.05, 1.0 - speed * 0.015));
      this.zoom += (desiredZoom - this.zoom) * 0.08;
    }

    this._drawBackdrop(ctx);

    ctx.save();
    ctx.translate(this.width * 0.38, this.height * 0.56);
    ctx.scale(this.zoom, this.zoom);
    ctx.translate(-this.camX, -this.camY);

    this._drawGoalBeacon(ctx, physics.goalX, 390);
    this._drawTerrain(ctx, physics.groundBodies);
    this._drawBridges(ctx, physics.bridgePlanks, physics.bridgeConstraints);
    this._drawObstacles(ctx, physics.obstacles);
    if (car) {
      this._drawVehicle(ctx, car);
    }
    this._drawParticles(ctx);

    ctx.restore();
  }

  _drawBackdrop(ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.55, PALETTE.skyMid);
    grad.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Dusk sun glow
    const sunX = this.width * 0.72;
    const sunY = this.height * 0.44;
    const radial = ctx.createRadialGradient(sunX, sunY, 16, sunX, sunY, 210);
    radial.addColorStop(0, PALETTE.sunCore);
    radial.addColorStop(0.28, PALETTE.sunGlow);
    radial.addColorStop(1, 'transparent');
    ctx.fillStyle = radial;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 210, 0, Math.PI * 2);
    ctx.fill();

    // Parallax mountain silhouettes
    this._drawMountainLayer(ctx, 0.08, this.height * 0.68, 95, PALETTE.mountainFar);
    this._drawMountainLayer(ctx, 0.16, this.height * 0.76, 70, PALETTE.mountainNear);
  }

  _drawMountainLayer(ctx, parallax, baseY, amp, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, this.height);
    const step = 120;
    const offset = -(this.camX * parallax) % step;
    for (let x = offset - step; x <= this.width + step; x += step) {
      const idx = Math.floor((x - offset + this.camX * parallax) / step);
      const h = Math.sin(idx * 1.3) * amp * 0.6 + Math.cos(idx * 0.7) * amp * 0.4;
      ctx.lineTo(x, baseY - Math.abs(h));
    }
    ctx.lineTo(this.width, this.height);
    ctx.closePath();
    ctx.fill();
  }

  _drawTerrain(ctx, bodies) {
    for (const slab of bodies) {
      const verts = slab.vertices;
      ctx.fillStyle = PALETTE.terrainFill;
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
      ctx.closePath();
      ctx.fill();

      if (slab.renderMeta) {
        const { p1, p2 } = slab.renderMeta;
        ctx.strokeStyle = PALETTE.terrainTop;
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        ctx.strokeStyle = PALETTE.terrainHighlight;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y - 4);
        ctx.lineTo(p2.x, p2.y - 4);
        ctx.stroke();
      }
    }
  }

  _drawBridges(ctx, planks, constraints) {
    // Draw cyan suspension joints
    ctx.strokeStyle = PALETTE.bridgeJoint;
    ctx.lineWidth = 3;
    for (const c of constraints) {
      const pa = c.bodyA
        ? { x: c.bodyA.position.x + c.pointA.x, y: c.bodyA.position.y + c.pointA.y }
        : c.pointA;
      const pb = c.bodyB
        ? { x: c.bodyB.position.x + c.pointB.x, y: c.bodyB.position.y + c.pointB.y }
        : c.pointB;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }

    // Draw titanium planks
    for (const plank of planks) {
      ctx.save();
      ctx.translate(plank.position.x, plank.position.y);
      ctx.rotate(plank.angle);
      const w = plank.bounds.max.x - plank.bounds.min.x;
      ctx.fillStyle = PALETTE.bridgePlank;
      ctx.strokeStyle = PALETTE.bridgeEdge;
      ctx.lineWidth = 1.5;
      ctx.fillRect(-28, -8, 56, 16);
      ctx.strokeRect(-28, -8, 56, 16);
      ctx.restore();
    }
  }

  _drawObstacles(ctx, obstacles) {
    for (const obs of obstacles) {
      const verts = obs.vertices;
      ctx.fillStyle = '#B45309';
      ctx.strokeStyle = '#FDE68A';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(verts[0].x, verts[0].y);
      for (let i = 1; i < verts.length; i++) ctx.lineTo(verts[i].x, verts[i].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  _drawGoalBeacon(ctx, gx, gy) {
    const grad = ctx.createLinearGradient(gx, gy - 260, gx, gy);
    grad.addColorStop(0, 'transparent');
    grad.addColorStop(1, PALETTE.goalGlow);
    ctx.fillStyle = grad;
    ctx.fillRect(gx - 22, gy - 260, 44, 260);

    ctx.strokeStyle = PALETTE.goalBase;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx, gy - 140);
    ctx.stroke();

    ctx.fillStyle = PALETTE.goalBase;
    ctx.beginPath();
    ctx.moveTo(gx, gy - 140);
    ctx.lineTo(gx + 34, gy - 122);
    ctx.lineTo(gx, gy - 104);
    ctx.closePath();
    ctx.fill();
  }

  _drawVehicle(ctx, car) {
    const { chassis, wheelRear, wheelFront, rearSpring, frontSpring } = car;

    // Suspension coil struts
    this._drawSpring(ctx, chassis, rearSpring.pointA, wheelRear.position);
    this._drawSpring(ctx, chassis, frontSpring.pointA, wheelFront.position);

    // Chassis + headlight cone + roll cage
    ctx.save();
    ctx.translate(chassis.position.x, chassis.position.y);
    ctx.rotate(chassis.angle);

    // Headlight beam
    ctx.fillStyle = PALETTE.headlight;
    ctx.beginPath();
    ctx.moveTo(PHYSICS.chassisWidth * 0.45, -4);
    ctx.lineTo(PHYSICS.chassisWidth * 0.45 + 150, -38);
    ctx.lineTo(PHYSICS.chassisWidth * 0.45 + 150, 42);
    ctx.closePath();
    ctx.fill();

    // Body hull
    ctx.fillStyle = PALETTE.chassis;
    ctx.strokeStyle = '#64748B';
    ctx.lineWidth = 2;
    this._roundRect(
      ctx,
      -PHYSICS.chassisWidth * 0.5,
      -PHYSICS.chassisHeight * 0.5,
      PHYSICS.chassisWidth,
      PHYSICS.chassisHeight,
      8
    );
    ctx.fill();
    ctx.stroke();

    // Roll cage
    ctx.strokeStyle = PALETTE.rollCage;
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-34, -12);
    ctx.lineTo(-14, -36);
    ctx.lineTo(20, -36);
    ctx.lineTo(36, -12);
    ctx.stroke();

    ctx.restore();

    // Wheels
    this._drawWheel(ctx, wheelRear);
    this._drawWheel(ctx, wheelFront);
  }

  _drawSpring(ctx, chassis, localAnchor, wheelPos) {
    const cos = Math.cos(chassis.angle);
    const sin = Math.sin(chassis.angle);
    const ax = chassis.position.x + localAnchor.x * cos - localAnchor.y * sin;
    const ay = chassis.position.y + localAnchor.x * sin + localAnchor.y * cos;
    ctx.strokeStyle = PALETTE.suspension;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(wheelPos.x, wheelPos.y);
    ctx.stroke();
  }

  _drawWheel(ctx, wheel) {
    ctx.save();
    ctx.translate(wheel.position.x, wheel.position.y);
    ctx.rotate(wheel.angle);

    ctx.fillStyle = PALETTE.wheelTire;
    ctx.beginPath();
    ctx.arc(0, 0, PHYSICS.wheelRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = PALETTE.wheelRim;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, PHYSICS.wheelRadius * 0.55, 0, Math.PI * 2);
    ctx.stroke();

    // Spokes to visualize angular velocity clearly
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * PHYSICS.wheelRadius * 0.55, Math.sin(a) * PHYSICS.wheelRadius * 0.55);
      ctx.stroke();
    }

    ctx.restore();
  }

  _drawParticles(ctx) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.life -= 0.04;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      ctx.globalAlpha = p.life;
      ctx.fillStyle = PALETTE.particleDirt;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  _roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
