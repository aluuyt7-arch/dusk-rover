import { PHYSICS } from './config.js';

export class PhysicsWorld {
  constructor() {
    this.engine = null;
    this.world = null;
    this.car = null;
    this.groundBodies = [];
    this.bridgePlanks = [];
    this.bridgeConstraints = [];
    this.obstacles = [];
    this.goalX = 2500;
    this.wheelContacts = 0;
    this.flipCounter = 0;
    this.crashed = false;
    this.won = false;
  }

  loadLevel(level) {
    const { Engine, World, Bodies, Body, Constraint, Events } = window.Matter;
    this.engine = Engine.create({
      gravity: { x: 0, y: PHYSICS.gravityY },
      positionIterations: 10,
      velocityIterations: 8
    });
    this.world = this.engine.world;
    this.groundBodies = [];
    this.bridgePlanks = [];
    this.bridgeConstraints = [];
    this.obstacles = [];
    this.goalX = level.goalX;
    this.wheelContacts = 0;
    this.flipCounter = 0;
    this.crashed = false;
    this.won = false;

    this._buildTerrainChain(level.segments);
    if (level.secondTerrain) {
      this._buildTerrainChain(level.secondTerrain);
    }

    for (const bridge of level.bridges || []) {
      this._buildBridge(bridge);
    }

    for (const obs of level.obstacles || []) {
      const box = Bodies.rectangle(obs.x, obs.y, obs.w, obs.h, {
        isStatic: !!obs.isStatic,
        density: 0.0014,
        friction: 0.55,
        frictionStatic: 0.6,
        restitution: 0.12,
        label: 'obstacle'
      });
      this.obstacles.push(box);
      World.add(this.world, box);
    }

    this.car = this._buildVehicle(level.spawn.x, level.spawn.y);

    Events.on(this.engine, 'collisionActive', (event) => {
      let contacts = 0;
      for (const pair of event.pairs) {
        const a = pair.bodyA;
        const b = pair.bodyB;
        const wheelHit = a.label === 'wheel' || b.label === 'wheel';
        const surfaceHit =
          a.label === 'terrain' || b.label === 'terrain' ||
          a.label === 'bridge' || b.label === 'bridge' ||
          a.label === 'obstacle' || b.label === 'obstacle';
        if (wheelHit && surfaceHit) contacts++;
      }
      this.wheelContacts = Math.min(2, contacts);
    });
  }

  _buildTerrainChain(points) {
    const { Bodies, World } = window.Matter;
    const thickness = 260;

    for (let i = 0; i < points.length - 1; i++) {
      const p1 = points[i];
      const p2 = points[i + 1];
      const dx = p2.x - p1.x;
      const dy = p2.y - p1.y;
      const length = Math.hypot(dx, dy);
      if (length < 2) continue;

      const angle = Math.atan2(dy, dx);
      const midX = (p1.x + p2.x) * 0.5;
      const midY = (p1.y + p2.y) * 0.5;

      const nx = -Math.sin(angle);
      const ny = Math.cos(angle);
      const cx = midX + nx * (thickness * 0.5);
      const cy = midY + ny * (thickness * 0.5);

      const slab = Bodies.rectangle(cx, cy, length + 4, thickness, {
        isStatic: true,
        angle,
        friction: 0.95,
        restitution: 0.04,
        label: 'terrain'
      });
      slab.renderMeta = { p1, p2 };
      this.groundBodies.push(slab);
      World.add(this.world, slab);
    }
  }

  _buildBridge(bridge) {
    const { Bodies, Constraint, World } = window.Matter;
    const { startX, startY, endX, endY, planks } = bridge;
    const totalLen = Math.hypot(endX - startX, endY - startY);
    const plankW = totalLen / planks;
    const plankH = 16;
    const group = window.Matter.Body.nextGroup(true);

    const prevPlanks = [];
    for (let i = 0; i < planks; i++) {
      const t = (i + 0.5) / planks;
      const px = startX + (endX - startX) * t;
      const py = startY + (endY - startY) * t;
      const plank = Bodies.rectangle(px, py, plankW + 4, plankH, {
        collisionFilter: { group },
        density: 0.0045,
        friction: 0.95,
        restitution: 0.02,
        label: 'bridge'
      });
      prevPlanks.push(plank);
      this.bridgePlanks.push(plank);
      World.add(this.world, plank);

      if (i === 0) {
        const anchorLeft = Constraint.create({
          pointA: { x: startX, y: startY },
          bodyB: plank,
          pointB: { x: -plankW * 0.45, y: 0 },
          stiffness: 0.95,
          length: 2
        });
        this.bridgeConstraints.push(anchorLeft);
        World.add(this.world, anchorLeft);
      } else {
        const link = Constraint.create({
          bodyA: prevPlanks[i - 1],
          pointA: { x: plankW * 0.45, y: 0 },
          bodyB: plank,
          pointB: { x: -plankW * 0.45, y: 0 },
          stiffness: 0.92,
          damping: 0.12,
          length: 2
        });
        this.bridgeConstraints.push(link);
        World.add(this.world, link);
      }

      if (i === planks - 1) {
        const anchorRight = Constraint.create({
          bodyA: plank,
          pointA: { x: plankW * 0.45, y: 0 },
          pointB: { x: endX, y: endY },
          stiffness: 0.95,
          length: 2
        });
        this.bridgeConstraints.push(anchorRight);
        World.add(this.world, anchorRight);
      }
    }
  }

  _buildVehicle(x, y) {
    const { Bodies, Body, Constraint, World } = window.Matter;
    const group = Body.nextGroup(true);

    const chassis = Bodies.rectangle(x, y, PHYSICS.chassisWidth, PHYSICS.chassisHeight, {
      collisionFilter: { group },
      density: 0.0028,
      friction: 0.5,
      chamfer: { radius: 8 },
      label: 'chassis'
    });

    const wheelOffsetX = PHYSICS.wheelBase * 0.5;
    const wheelOffsetY = 26;

    const wheelRear = Bodies.circle(x - wheelOffsetX, y + wheelOffsetY, PHYSICS.wheelRadius, {
      collisionFilter: { group },
      density: 0.004,
      friction: 1.0,
      frictionStatic: 1.2,
      restitution: 0.1,
      label: 'wheel'
    });

    const wheelFront = Bodies.circle(x + wheelOffsetX, y + wheelOffsetY, PHYSICS.wheelRadius, {
      collisionFilter: { group },
      density: 0.004,
      friction: 1.0,
      frictionStatic: 1.2,
      restitution: 0.1,
      label: 'wheel'
    });

    const rearSpring = Constraint.create({
      bodyA: chassis,
      pointA: { x: -wheelOffsetX, y: 8 },
      bodyB: wheelRear,
      stiffness: Math.max(PHYSICS.suspensionStiffness, 0.42),
      damping: Math.max(PHYSICS.suspensionDamping, 0.3),
      length: 22
    });

    const frontSpring = Constraint.create({
      bodyA: chassis,
      pointA: { x: wheelOffsetX, y: 8 },
      bodyB: wheelFront,
      stiffness: Math.max(PHYSICS.suspensionStiffness, 0.42),
      damping: Math.max(PHYSICS.suspensionDamping, 0.3),
      length: 22
    });

    World.add(this.world, [chassis, wheelRear, wheelFront, rearSpring, frontSpring]);

    return {
      chassis,
      wheelRear,
      wheelFront,
      rearSpring,
      frontSpring
    };
  }

  step(input) {
    if (!this.engine || !this.car || this.crashed || this.won) return;

    const { Body, Engine } = window.Matter;
    const { chassis, wheelRear, wheelFront } = this.car;

    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);

    if (dir !== 0) {
      const target = dir * Math.max(PHYSICS.maxWheelAngularSpeed, 0.78);
      if (this.wheelContacts > 0) {
        Body.setAngularVelocity(wheelRear, wheelRear.angularVelocity + (target - wheelRear.angularVelocity) * 0.28);
        Body.setAngularVelocity(wheelFront, wheelFront.angularVelocity + (target - wheelFront.angularVelocity) * 0.28);
        Body.applyForce(chassis, chassis.position, { x: dir * 0.0085, y: -0.0012 });
      }
      chassis.torque += dir * (this.wheelContacts > 0 ? PHYSICS.airPitchTorque * 0.55 : PHYSICS.airPitchTorque * 1.15);
    }

    this.wheelContacts = 0;
    Engine.update(this.engine, PHYSICS.fixedDeltaMs);

    const angle = Math.abs(Math.atan2(Math.sin(chassis.angle), Math.cos(chassis.angle)));
    if (angle > PHYSICS.flipAngleThreshold) {
      this.flipCounter++;
      if (this.flipCounter >= PHYSICS.flipHoldFrames) {
        this.crashed = true;
      }
    } else {
      this.flipCounter = Math.max(0, this.flipCounter - 2);
    }

    if (chassis.position.y > 1050) {
      this.crashed = true;
    }

    if (chassis.position.x >= this.goalX) {
      this.won = true;
    }
  }

  getSpeed() {
    if (!this.car) return 0;
    const v = this.car.chassis.velocity;
    return Math.hypot(v.x, v.y);
  }
}
