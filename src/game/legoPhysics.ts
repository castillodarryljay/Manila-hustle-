import { PlayerEntity, VehicleEntity } from './types';
import { LANDMARKS, TILE_SIZE, isWorldPointSolid } from './manilaMap';

/**
 * Pure, deterministic 3D Rigid-Body LEGO Physics Simulation!
 * Powers interactive scatterable LEGO street props (traffic cones, wooden/plastic cargo crates,
 * blue barrels, bouncing campus basketballs, and collectible gold/blue LEGO studs) across Metro Manila
 * and U-Belt Campus, plus tumbling 1x1 LEGO brick debris bursts on high-impact hits!
 */

export type PhysicsPropKind =
  | 'cone'
  | 'crate'
  | 'barrel'
  | 'stud_coin'
  | 'basketball';

export interface LegoPhysicsProp {
  id: string;
  kind: PhysicsPropKind;
  map: 'manila' | 'school';
  x: number; // world px (TILE_SIZE = 24px -> 3.0m)
  y: number; // world px (maps to Three.js Z)
  z: number; // vertical height in world px (0 = resting on ground)
  vx: number; // world px/s
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  vRotZ: number;
  radius: number; // collision radius in world px
  height: number; // visual height in world px
  mass: number;
  restitution: number; // bounce factor 0..0.9
  color: string;
  homeX: number;
  homeY: number;
  hitCooldown: number;
  collected: boolean;
  respawnTimer: number;
}

export interface LegoBrickDebris {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface LegoPhysicsStepEvents {
  studsCollected: number;
  cashEarned: number;
  clatterIntensity: number; // > 0 when a LEGO prop gets knocked or bounces hard
  cameraShake: number;
}

const GRAVITY_PX = 420;
const GROUND_FRICTION = 0.86;
const AIR_DRAG = 0.992;

export function createInitialManilaPhysicsProps(): LegoPhysicsProp[] {
  const props: LegoPhysicsProp[] = [];
  let idx = 0;

  const pushProp = (
    kind: PhysicsPropKind,
    tileX: number,
    tileY: number,
    color: string
  ) => {
    const x = tileX * TILE_SIZE;
    const y = tileY * TILE_SIZE;
    const radius = kind === 'stud_coin' ? 8 : kind === 'cone' ? 7 : 10;
    const height = kind === 'stud_coin' ? 8 : kind === 'cone' ? 14 : 16;
    const mass = kind === 'cone' ? 0.55 : kind === 'barrel' ? 1.45 : 1.0;
    const restitution = kind === 'cone' ? 0.54 : kind === 'barrel' ? 0.45 : 0.38;
    props.push({
      id: `prop_m_${idx++}`,
      kind,
      map: 'manila',
      x,
      y,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotY: (idx * 1.1) % (Math.PI * 2),
      rotZ: 0,
      vRotX: 0,
      vRotY: 0,
      vRotZ: 0,
      radius,
      height,
      mass,
      restitution,
      color,
      homeX: x,
      homeY: y,
      hitCooldown: 0,
      collected: false,
      respawnTimer: 0,
    });
  };

  // Curated street-side LEGO cones, crates, barrels & collectible studs right outside Sampaloc Dorm & along key Manila avenues!
  const starterProps: Array<[PhysicsPropKind, number, number, string]> = [
    // Right outside Sampaloc Dorm & España Blvd (visible ahead of spawn without instant auto-pickup!)
    ['cone', 64.9, 12.3, '#f97316'],
    ['cone', 65.8, 12.3, '#f97316'],
    ['cone', 68.4, 12.3, '#f97316'],
    ['crate', 58.6, 9.7, '#b45309'],
    ['crate', 59.3, 9.7, '#d97706'],
    ['barrel', 63.4, 9.5, '#2563eb'],
    ['stud_coin', 64.6, 10.2, '#facc15'],
    ['stud_coin', 66.2, 10.2, '#facc15'],
    ['stud_coin', 68.0, 10.2, '#facc15'],
    ['stud_coin', 59.5, 11.2, '#38bdf8'],
    // España -> U-Belt Campus stretch
    ['cone', 55.2, 12.4, '#f97316'],
    ['cone', 53.8, 12.4, '#f97316'],
    ['crate', 54.5, 13.4, '#92400e'],
    ['stud_coin', 56.0, 12.8, '#facc15'],
    ['stud_coin', 52.5, 13.2, '#facc15'],
    // Recto & Divisoria market crates & barrels
    ['crate', 40.5, 16.3, '#b45309'],
    ['crate', 41.3, 16.3, '#d97706'],
    ['barrel', 26.5, 25.4, '#0284c7'],
    ['cone', 28.0, 25.4, '#f97316'],
    ['stud_coin', 32.0, 15.5, '#facc15'],
    ['stud_coin', 25.0, 24.8, '#facc15'],
    // Quiapo & Taft
    ['cone', 35.8, 24.4, '#f97316'],
    ['barrel', 37.2, 24.4, '#dc2626'],
    ['stud_coin', 38.5, 32.0, '#facc15'],
    // Baywalk & Luneta studs & cones
    ['cone', 15.5, 58.0, '#f97316'],
    ['stud_coin', 15.5, 60.0, '#facc15'],
    ['stud_coin', 15.5, 62.0, '#38bdf8'],
    ['crate', 23.0, 44.5, '#b45309'],
    // Makati & BGC delivery corridor props
    ['cone', 69.5, 55.2, '#f97316'],
    ['cone', 71.2, 55.2, '#f97316'],
    ['barrel', 76.2, 55.2, '#2563eb'],
    ['crate', 91.0, 55.2, '#b45309'],
    ['stud_coin', 74.0, 54.5, '#facc15'],
    ['stud_coin', 88.0, 54.5, '#facc15'],
    // Cubao & UP Diliman corridor
    ['cone', 84.5, 16.5, '#f97316'],
    ['crate', 82.0, 16.5, '#d97706'],
    ['stud_coin', 93.0, 16.5, '#facc15'],
  ];

  for (const [kind, tx, ty, color] of starterProps) {
    pushProp(kind, tx, ty, color);
  }

  // Sprinkle a shiny gold LEGO stud near every landmark entrance (clear of player spawn at Sampaloc Dorm)!
  for (const lm of LANDMARKS) {
    if (lm.id === 'sampaloc_dorm') continue;
    pushProp('stud_coin', (lm.interactX + 22) / TILE_SIZE, (lm.interactY + 12) / TILE_SIZE, '#facc15');
  }

  return props;
}

export function createInitialSchoolPhysicsProps(): LegoPhysicsProp[] {
  const props: LegoPhysicsProp[] = [];
  let idx = 0;

  const pushSchoolProp = (
    kind: PhysicsPropKind,
    tileX: number,
    tileY: number,
    color: string
  ) => {
    const x = tileX * TILE_SIZE;
    const y = tileY * TILE_SIZE;
    const isBall = kind === 'basketball';
    props.push({
      id: `prop_s_${idx++}`,
      kind,
      map: 'school',
      x,
      y,
      z: isBall ? 14 : 0,
      vx: 0,
      vy: 0,
      vz: 0,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
      vRotX: 0,
      vRotY: 0,
      vRotZ: 0,
      radius: isBall ? 8 : 7,
      height: isBall ? 14 : 14,
      mass: isBall ? 0.45 : 0.7,
      restitution: isBall ? 0.8 : 0.48,
      color,
      homeX: x,
      homeY: y,
      hitCooldown: 0,
      collected: false,
      respawnTimer: 0,
    });
  };

  // Bouncing LEGO basketballs on the U-Belt half-court (tiles x=46..52, y=31..40) + quad cones & studs!
  pushSchoolProp('basketball', 48.5, 34.5, '#ea580c');
  pushSchoolProp('basketball', 50.2, 36.2, '#ea580c');
  pushSchoolProp('cone', 45.2, 33.0, '#f97316');
  pushSchoolProp('cone', 45.2, 36.5, '#f97316');
  pushSchoolProp('crate', 25.0, 36.0, '#b45309');
  pushSchoolProp('crate', 25.8, 36.0, '#d97706');
  pushSchoolProp('stud_coin', 28.0, 38.0, '#facc15');
  pushSchoolProp('stud_coin', 28.0, 31.0, '#facc15');
  pushSchoolProp('stud_coin', 21.0, 25.0, '#38bdf8');
  pushSchoolProp('stud_coin', 35.0, 25.0, '#facc15');

  return props;
}

export function spawnBrickBurst(
  debris: LegoBrickDebris[],
  x: number,
  y: number,
  z: number,
  color: string,
  count = 6
): void {
  const palette = [color, '#facc15', '#f8fafc', '#dc2626'];
  for (let i = 0; i < count; i++) {
    if (debris.length > 90) debris.shift();
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const spd = 48 + Math.random() * 115;
    debris.push({
      x,
      y,
      z: z + 3,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      vz: 54 + Math.random() * 64,
      rotX: Math.random() * Math.PI,
      rotY: Math.random() * Math.PI,
      rotZ: Math.random() * Math.PI,
      vRotX: (Math.random() - 0.5) * 12,
      vRotY: (Math.random() - 0.5) * 12,
      color: palette[i % palette.length],
      life: 1.15,
      maxLife: 1.15,
    });
  }
}

/**
 * Advances all LEGO physics props + brick debris by `dt` seconds.
 * Handles player foot/jump collisions, vehicle ramming impulses, gravity,
 * elastic ground bounce, solid wall bounce, prop-to-prop scattering, and stud pickups!
 */
export function stepLegoPhysics(
  props: LegoPhysicsProp[],
  debris: LegoBrickDebris[],
  dt: number,
  map: 'manila' | 'school',
  player: PlayerEntity,
  vehicles: VehicleEntity[],
  checkSolid?: (x: number, y: number) => boolean
): LegoPhysicsStepEvents {
  const events: LegoPhysicsStepEvents = {
    studsCollected: 0,
    cashEarned: 0,
    clatterIntensity: 0,
    cameraShake: 0,
  };

  const solidFn =
    checkSolid ?? ((x: number, y: number) => map === 'manila' && isWorldPointSolid(x, y, 6));
  const activeVehicles = map === 'manila' ? vehicles : [];

  for (let i = 0; i < props.length; i++) {
    const p = props[i];
    if (p.map !== map) continue;

    if (p.hitCooldown > 0) p.hitCooldown = Math.max(0, p.hitCooldown - dt);

    // Collectible gold/blue LEGO studs spin gently and award pocket cash on touch!
    if (p.kind === 'stud_coin') {
      if (p.collected) {
        p.respawnTimer -= dt;
        if (p.respawnTimer <= 0) {
          p.collected = false;
          p.x = p.homeX;
          p.y = p.homeY;
          p.z = 0;
        }
        continue;
      }
      p.rotY += dt * 3.1;
      const distPlayer = Math.hypot(player.x - p.x, player.y - p.y);
      if (distPlayer < (player.inVehicleId ? 34 : 24)) {
        p.collected = true;
        p.respawnTimer = 75;
        events.studsCollected++;
        events.cashEarned += p.color === '#38bdf8' ? 15 : 5;
        spawnBrickBurst(debris, p.x, p.y, 10, p.color, 5);
      }
      continue;
    }

    // 1. Player collision impulse (running or jumping into LEGO cones/crates/basketballs!)
    if (!player.inVehicleId && p.hitCooldown <= 0) {
      const dx = p.x - player.x;
      const dy = p.y - player.y;
      const dist = Math.hypot(dx, dy);
      const minDist = p.radius + 11;
      if (dist > 0.01 && dist < minDist && player.zHeight < p.height + 16) {
        const nx = dx / dist;
        const ny = dy / dist;
        const playerSpd = Math.hypot(player.vx, player.vy);
        const kick = Math.max(92, playerSpd * 1.45) / p.mass;
        p.vx += nx * kick + player.vx * 0.4;
        p.vy += ny * kick + player.vy * 0.4;
        p.vz = Math.max(p.vz, (p.kind === 'basketball' ? 175 : 108) / p.mass);
        p.vRotX = (Math.random() - 0.5) * 11;
        p.vRotY = (Math.random() - 0.5) * 9;
        p.vRotZ = (Math.random() - 0.5) * 11;
        p.hitCooldown = 0.16;
        events.clatterIntensity = Math.max(events.clatterIntensity, 0.55);
        if (playerSpd > 80 || p.kind === 'basketball') {
          spawnBrickBurst(debris, p.x, p.y, p.z + 4, p.color, 4);
        }
      }
    }

    // 2. Vehicle collision impulse (driving Grab motorbike, jeepney, trike through cones & crates!)
    if (p.hitCooldown <= 0) {
      for (let vIdx = 0; vIdx < activeVehicles.length; vIdx++) {
        const v = activeVehicles[vIdx];
        if (!v.isPlayerDriven && Math.abs(v.speed) < 25) continue;
        const dx = p.x - v.x;
        const dy = p.y - v.y;
        const hitR = (v.kind === 'motorbike' ? 20 : 30) + p.radius;
        if (Math.abs(dx) > hitR || Math.abs(dy) > hitR) continue;
        const dist = Math.hypot(dx, dy);
        if (dist > 0.01 && dist < hitR) {
          const nx = dx / dist;
          const ny = dy / dist;
          const vSpd = Math.max(95, Math.abs(v.speed));
          const launch = (vSpd * 1.65) / p.mass;
          p.vx = nx * launch + v.vx * 0.55;
          p.vy = ny * launch + v.vy * 0.55;
          p.vz = Math.min(285, (120 + vSpd * 0.55) / p.mass);
          p.vRotX = (Math.random() - 0.5) * 18;
          p.vRotY = (Math.random() - 0.5) * 14;
          p.vRotZ = (Math.random() - 0.5) * 18;
          p.hitCooldown = 0.24;
          if (v.isPlayerDriven) {
            events.clatterIntensity = Math.max(events.clatterIntensity, Math.min(1, vSpd / 180));
            events.cameraShake = Math.max(events.cameraShake, Math.min(0.28, vSpd / 650));
            spawnBrickBurst(debris, p.x, p.y, p.z + 6, p.color, 7);
          }
          break;
        }
      }
    }

    // 3. Integrate 3D rigid-body kinematics (gravity, drag, bounce, angular spin)
    const moving =
      Math.abs(p.vx) > 0.5 ||
      Math.abs(p.vy) > 0.5 ||
      Math.abs(p.vz) > 0.5 ||
      p.z > 0.05;

    if (moving) {
      p.vz -= GRAVITY_PX * dt;
      const nextX = p.x + p.vx * dt;
      const nextY = p.y + p.vy * dt;

      if (!solidFn(nextX, p.y)) {
        p.x = nextX;
      } else {
        p.vx = -p.vx * p.restitution;
      }
      if (!solidFn(p.x, nextY)) {
        p.y = nextY;
      } else {
        p.vy = -p.vy * p.restitution;
      }

      p.z += p.vz * dt;
      p.rotX += p.vRotX * dt;
      p.rotY += p.vRotY * dt;
      p.rotZ += p.vRotZ * dt;

      if (p.z <= 0) {
        p.z = 0;
        if (Math.abs(p.vz) > 36) {
          p.vz = -p.vz * p.restitution;
          events.clatterIntensity = Math.max(events.clatterIntensity, Math.min(0.7, Math.abs(p.vz) / 260));
        } else {
          p.vz = 0;
          if (p.kind !== 'basketball') {
            p.rotX *= Math.max(0, 1 - dt * 5);
            p.rotZ *= Math.max(0, 1 - dt * 5);
          }
        }
        const damp = Math.pow(GROUND_FRICTION, dt * 60);
        p.vx *= damp;
        p.vy *= damp;
        p.vRotX *= damp;
        p.vRotY *= damp;
        p.vRotZ *= damp;
      } else {
        const drag = Math.pow(AIR_DRAG, dt * 60);
        p.vx *= drag;
        p.vy *= drag;
      }
    }
  }

  // 4. Prop-to-prop elastic bounce scattering!
  for (let i = 0; i < props.length; i++) {
    const a = props[i];
    if (a.map !== map || a.kind === 'stud_coin') continue;
    for (let j = i + 1; j < props.length; j++) {
      const b = props[j];
      if (b.map !== map || b.kind === 'stud_coin') continue;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const minD = a.radius + b.radius;
      if (Math.abs(dx) > minD || Math.abs(dy) > minD) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.01 && dist < minD && Math.abs(a.z - b.z) < 16) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minD - dist) * 0.5;
        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const sepVel = rvx * nx + rvy * ny;
        if (sepVel < 0) {
          const jImp = (-(1 + 0.5) * sepVel) / (1 / a.mass + 1 / b.mass);
          a.vx -= (jImp * nx) / a.mass;
          a.vy -= (jImp * ny) / a.mass;
          b.vx += (jImp * nx) / b.mass;
          b.vy += (jImp * ny) / b.mass;
          if (Math.abs(sepVel) > 45) {
            a.vz = Math.max(a.vz, 40);
            b.vz = Math.max(b.vz, 40);
          }
        }
      }
    }
  }

  // 5. Update tumbling 1x1 LEGO brick burst debris!
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i];
    d.life -= dt;
    if (d.life <= 0) {
      debris.splice(i, 1);
      continue;
    }
    d.vz -= GRAVITY_PX * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    d.z += d.vz * dt;
    d.rotX += d.vRotX * dt;
    d.rotY += d.vRotY * dt;
    if (d.z <= 0) {
      d.z = 0;
      d.vz = -d.vz * 0.45;
      d.vx *= 0.78;
      d.vy *= 0.78;
    }
  }

  return events;
}
