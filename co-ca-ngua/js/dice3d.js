'use strict';

/* =======================================================================
   REALISTIC 3D RIGID-BODY DICE PHYSICS, EXPRESSIVE 2000s HAND CHOREOGRAPHY
   (GRAB -> REACH CENTER -> SHAKE-SHAKE -> OPEN FINGERS & DROP -> ROLL TO RANDOM SPOT)
   & SYNCHRONIZED CSS 3D DOCK CUBE CONTROLLER FOR CỜ CÁ NGỰA XÓM TRỌ
   ======================================================================= */
const LudoDice3D = (function () {
  const CHAMFER = 0.78; // Main face extent; 0.22 bevel width looks like a real glossy rounded die

  // Choreography phase timestamps (seconds)
  const T_REACH_END = 0.24;     // Hand glides from player's corner into board center
  const T_RELEASE   = 0.68;     // Hand shakes (0.24 -> 0.68), then opens fingers & drops die!
  const T_OPEN_DUR  = 0.11;     // Crisp finger-open duration
  const T_RETRACT_END = 1.06;   // Hand pulls smoothly back off the board

  // Shake peak timestamps when palm-rattle audio triggers ("lọc cọc!")
  const SHAKE_TICKS = [0.28, 0.39, 0.50, 0.61];

  // Standard right-handed casino/Vietnamese die layout (opposite faces sum to 7; 1->2->3 CCW)
  const MAIN_FACES = [
    { val: 1, n: [0, 0, 1],  u: [1, 0, 0],  v: [0, 1, 0] },
    { val: 6, n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
    { val: 2, n: [0, -1, 0], u: [1, 0, 0],  v: [0, 0, 1] },
    { val: 5, n: [0, 1, 0],  u: [-1, 0, 0], v: [0, 0, 1] },
    { val: 3, n: [1, 0, 0],  u: [0, 1, 0],  v: [0, 0, 1] },
    { val: 4, n: [-1, 0, 0], u: [0, -1, 0], v: [0, 0, 1] }
  ];

  // Pip positions in normalized face coordinates [-1, 1] (scaled inside CHAMFER)
  const FACE_PIPS = {
    1: [[0, 0]],
    2: [[-0.48, 0.48], [0.48, -0.48]],
    3: [[-0.50, 0.50], [0, 0], [0.50, -0.50]],
    4: [[-0.48, 0.48], [0.48, 0.48], [-0.48, -0.48], [0.48, -0.48]],
    5: [[-0.50, 0.50], [0.50, 0.50], [0, 0], [-0.50, -0.50], [0.50, -0.50]],
    6: [[-0.48, 0.52], [0.48, 0.52], [-0.48, 0], [0.48, 0], [-0.48, -0.52], [0.48, -0.52]]
  };

  // Precompute all 26 convex facets of the chamfered die (6 main faces + 12 edge bevels + 8 corners)
  const GEOM_FACETS = (function buildGeometry() {
    const facets = [];
    const c = CHAMFER;

    // 1. 6 Main Square Faces
    for (let i = 0; i < MAIN_FACES.length; i++) {
      const f = MAIN_FACES[i];
      const [nx, ny, nz] = f.n;
      const [ux, uy, uz] = f.u;
      const [vx, vy, vz] = f.v;
      const verts = [
        [nx - c * ux - c * vx, ny - c * uy - c * vy, nz - c * uz - c * vz],
        [nx + c * ux - c * vx, ny + c * uy - c * vy, nz + c * uz - c * vz],
        [nx + c * ux + c * vx, ny + c * uy + c * vy, nz + c * uz + c * vz],
        [nx - c * ux + c * vx, ny - c * uy + c * vy, nz - c * uz + c * vz]
      ];
      facets.push({ kind: 'main', val: f.val, n: f.n, u: f.u, v: f.v, center: [nx, ny, nz], verts });
    }

    // 2. 12 Edge Bevels (all orthogonal unordered face pairs)
    const invS2 = 1 / Math.SQRT2;
    for (let i = 0; i < MAIN_FACES.length; i++) {
      for (let j = i + 1; j < MAIN_FACES.length; j++) {
        const a = MAIN_FACES[i].n;
        const b = MAIN_FACES[j].n;
        if (a[0] * b[0] + a[1] * b[1] + a[2] * b[2] !== 0) continue;

        const nx = (a[0] + b[0]) * invS2;
        const ny = (a[1] + b[1]) * invS2;
        const nz = (a[2] + b[2]) * invS2;

        const tx = a[1] * b[2] - a[2] * b[1];
        const ty = a[2] * b[0] - a[0] * b[2];
        const tz = a[0] * b[1] - a[1] * b[0];

        const v0 = [a[0] + c * b[0] - c * tx, a[1] + c * b[1] - c * ty, a[2] + c * b[2] - c * tz];
        const v1 = [b[0] + c * a[0] - c * tx, b[1] + c * a[1] - c * ty, b[2] + c * a[2] - c * tz];
        const v2 = [b[0] + c * a[0] + c * tx, b[1] + c * a[1] + c * ty, b[2] + c * a[2] + c * tz];
        const v3 = [a[0] + c * b[0] + c * tx, a[1] + c * b[1] + c * ty, a[2] + c * b[2] + c * tz];

        facets.push({
          kind: 'bevel',
          n: [nx, ny, nz],
          center: [(a[0] + b[0]) * (0.5 + 0.5 * c), (a[1] + b[1]) * (0.5 + 0.5 * c), (a[2] + b[2]) * (0.5 + 0.5 * c)],
          verts: [v0, v1, v2, v3]
        });
      }
    }

    // 3. 8 Triangular Corner Facets
    const invS3 = 1 / Math.sqrt(3);
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const px = [sx, sy * c, sz * c];
          const py = [sx * c, sy, sz * c];
          const pz = [sx * c, sy * c, sz];
          const verts = (sx * sy * sz > 0) ? [px, py, pz] : [px, pz, py];
          const avg = (1 + 2 * c) / 3;
          facets.push({
            kind: 'corner',
            n: [sx * invS3, sy * invS3, sz * invS3],
            center: [sx * avg, sy * avg, sz * avg],
            verts
          });
        }
      }
    }

    return facets;
  })();

  // Exact 24 chamfered vertices used for 1-to-1 floor collision with rendered geometry
  const COLLISION_VERTS = [];
  for (let i = 0; i < MAIN_FACES.length; i++) {
    const f = MAIN_FACES[i];
    const [nx, ny, nz] = f.n;
    const [ux, uy, uz] = f.u;
    const [vx, vy, vz] = f.v;
    const c = CHAMFER;
    COLLISION_VERTS.push(
      [nx - c * ux - c * vx, ny - c * uy - c * vy, nz - c * uz - c * vz],
      [nx + c * ux - c * vx, ny + c * uy - c * vy, nz + c * uz - c * vz],
      [nx + c * ux + c * vx, ny + c * uy + c * vy, nz + c * uz + c * vz],
      [nx - c * ux + c * vx, ny - c * uy + c * vy, nz - c * uz + c * vz]
    );
  }

  // Lighting & Camera Constants (Right-Handed World Space: +X right, +Y up, +Z out of board)
  const LIGHT_LEN = Math.hypot(-0.30, 0.38, 0.875);
  const LIGHT_DIR = [-0.30 / LIGHT_LEN, 0.38 / LIGHT_LEN, 0.875 / LIGHT_LEN];
  const CAM_Y = -2.1;
  const CAM_Z = 18.5;

  /* =====================================================================
     QUATERNION & 3x3 MATRIX MATH HELPERS
     ===================================================================== */
  function quatNormalize(q) {
    const len = Math.hypot(q[0], q[1], q[2], q[3]) || 1;
    return [q[0] / len, q[1] / len, q[2] / len, q[3] / len];
  }

  function quatMul(a, b) {
    const aw = a[0], ax = a[1], ay = a[2], az = a[3];
    const bw = b[0], bx = b[1], by = b[2], bz = b[3];
    return [
      aw * bw - ax * bx - ay * by - az * bz,
      aw * bx + ax * bw + ay * bz - az * by,
      aw * by - ax * bz + ay * bw + az * bx,
      aw * bz + ax * by - ay * bx + az * bw
    ];
  }

  function quatFromAxisAngle(ax, ay, az, angle) {
    const half = angle * 0.5;
    const s = Math.sin(half);
    const len = Math.hypot(ax, ay, az) || 1;
    return [Math.cos(half), (ax / len) * s, (ay / len) * s, (az / len) * s];
  }

  function quatSlerp(a, b, t) {
    let dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
    let bw = b[0], bx = b[1], by = b[2], bz = b[3];
    if (dot < 0) {
      dot = -dot;
      bw = -bw; bx = -bx; by = -by; bz = -bz;
    }
    if (dot > 0.9995) {
      return quatNormalize([
        a[0] + (bw - a[0]) * t,
        a[1] + (bx - a[1]) * t,
        a[2] + (by - a[2]) * t,
        a[3] + (bz - a[3]) * t
      ]);
    }
    const theta0 = Math.acos(Math.min(1, Math.max(-1, dot)));
    const sin0 = Math.sin(theta0);
    const s0 = Math.sin((1 - t) * theta0) / sin0;
    const s1 = Math.sin(t * theta0) / sin0;
    return [
      s0 * a[0] + s1 * bw,
      s0 * a[1] + s1 * bx,
      s0 * a[2] + s1 * by,
      s0 * a[3] + s1 * bz
    ];
  }

  function quatToMat3(q) {
    const w = q[0], x = q[1], y = q[2], z = q[3];
    const xx = x * x, yy = y * y, zz = z * z;
    const xy = x * y, xz = x * z, yz = y * z;
    const wx = w * x, wy = w * y, wz = w * z;
    return [
      1 - 2 * (yy + zz), 2 * (xy - wz),     2 * (xz + wy),
      2 * (xy + wz),     1 - 2 * (xx + zz), 2 * (yz - wx),
      2 * (xz - wy),     2 * (yz + wx),     1 - 2 * (xx + yy)
    ];
  }

  function mat3MulVec(m, v) {
    return [
      m[0] * v[0] + m[1] * v[1] + m[2] * v[2],
      m[3] * v[0] + m[4] * v[1] + m[5] * v[2],
      m[6] * v[0] + m[7] * v[1] + m[8] * v[2]
    ];
  }

  function mat3ToQuat(m) {
    const tr = m[0] + m[4] + m[8];
    let w, x, y, z;
    if (tr > 0) {
      const s = Math.sqrt(tr + 1.0) * 2;
      w = 0.25 * s;
      x = (m[7] - m[5]) / s;
      y = (m[2] - m[6]) / s;
      z = (m[3] - m[1]) / s;
    } else if (m[0] > m[4] && m[0] > m[8]) {
      const s = Math.sqrt(1.0 + m[0] - m[4] - m[8]) * 2;
      w = (m[7] - m[5]) / s;
      x = 0.25 * s;
      y = (m[1] + m[3]) / s;
      z = (m[2] + m[6]) / s;
    } else if (m[4] > m[8]) {
      const s = Math.sqrt(1.0 + m[4] - m[0] - m[8]) * 2;
      w = (m[2] - m[6]) / s;
      x = (m[1] + m[3]) / s;
      y = 0.25 * s;
      z = (m[5] + m[7]) / s;
    } else {
      const s = Math.sqrt(1.0 + m[8] - m[0] - m[4]) * 2;
      w = (m[3] - m[1]) / s;
      x = (m[2] + m[6]) / s;
      y = (m[5] + m[7]) / s;
      z = 0.25 * s;
    }
    return quatNormalize([w, x, y, z]);
  }

  function buildCubeSymmetryQuat(fromAxis, toAxis) {
    const dot = fromAxis[0] * toAxis[0] + fromAxis[1] * toAxis[1] + fromAxis[2] * toAxis[2];
    let qBase;
    if (dot > 0.5) {
      qBase = [1, 0, 0, 0];
    } else if (dot < -0.5) {
      const perp = Math.abs(fromAxis[0]) < 0.5 ? [1, 0, 0] : [0, 1, 0];
      qBase = quatFromAxisAngle(perp[0], perp[1], perp[2], Math.PI);
    } else {
      const cx = fromAxis[1] * toAxis[2] - fromAxis[2] * toAxis[1];
      const cy = fromAxis[2] * toAxis[0] - fromAxis[0] * toAxis[2];
      const cz = fromAxis[0] * toAxis[1] - fromAxis[1] * toAxis[0];
      qBase = quatFromAxisAngle(cx, cy, cz, Math.PI * 0.5);
    }
    const qSpin = quatFromAxisAngle(toAxis[0], toAxis[1], toAxis[2], (Math.floor(Math.random() * 4) * Math.PI) * 0.5);
    return quatNormalize(quatMul(qSpin, qBase));
  }

  function getRestingQuatForValue(val) {
    const face = MAIN_FACES.find(f => f.val === val) || MAIN_FACES[0];
    const n = face.n;
    const u = face.u;
    const v = face.v;
    return mat3ToQuat([
      u[0], u[1], u[2],
      v[0], v[1], v[2],
      n[0], n[1], n[2]
    ]);
  }

  /* =====================================================================
     DETERMINISTIC RIGID-BODY CENTER-DROP & RANDOM-SPOT ROLL SIMULATION
     ===================================================================== */
  // Player corner entry origins in board-centered world space (+X right, +Y up, in cells)
  const SEAT_ENTRY = [
    { x: -8.6, y: -7.8, flipY:  1 }, // Seat 0: Red (Bottom-Left)
    { x: -8.6, y:  7.8, flipY: -1 }, // Seat 1: Green (Top-Left)
    { x:  8.6, y:  7.8, flipY:  1 }, // Seat 2: Yellow (Top-Right)
    { x:  8.6, y: -7.8, flipY: -1 }  // Seat 3: Blue (Bottom-Right)
  ];

  function createRollSimulation(seatId, finalValue, customThrow = null) {
    const R = 0.72; // Half-size of die in board cells
    const entry = SEAT_ENTRY[seatId] || SEAT_ENTRY[0];
    const hasCustom = Boolean(customThrow && typeof customThrow === 'object');

    // Hand brings the gripped die right near the center (or exact live-shake release position!)
    const dropX = hasCustom && Number.isFinite(customThrow.dropX)
      ? Math.max(-3.2, Math.min(3.2, customThrow.dropX))
      : (Math.random() - 0.5) * 1.1;
    const dropY = hasCustom && Number.isFinite(customThrow.dropY)
      ? Math.max(-3.2, Math.min(3.2, customThrow.dropY))
      : (Math.random() - 0.5) * 1.1;

    const power = hasCustom && Number.isFinite(customThrow.power)
      ? Math.max(0, Math.min(1, customThrow.power))
      : 0.55;

    // Seamless release: if player already held & shook, fingers open IMMEDIATELY (releaseTime = 0)!
    // If quick tap, give a snappy 0.30s mini-shake so the animation still feels lively.
    const seamless = Boolean(hasCustom && customThrow.seamlessRelease);
    const reachEnd = seamless ? 0 : T_REACH_END;
    const releaseTime = seamless
      ? Math.max(0, Number(customThrow.extraShakeDur) || 0)
      : T_RELEASE;
    const retractEnd = releaseTime + (T_RETRACT_END - T_RELEASE);

    const shakeTicks = seamless
      ? (releaseTime > 0.14 ? [0.07, 0.19] : [])
      : SHAKE_TICKS;

    // Rollout direction & vigor driven by real hand flick + charge power (or random for Bot)
    const rollAngle = hasCustom && Number.isFinite(customThrow.rollAngle)
      ? customThrow.rollAngle
      : Math.random() * Math.PI * 2;
    const rollSpeed = hasCustom && Number.isFinite(customThrow.rollSpeed)
      ? Math.max(4.0, Math.min(13.5, customThrow.rollSpeed))
      : (5.4 + Math.random() * 6.2);
    const spinBoost = 0.85 + power * 0.75;

    // Initial physical state at the exact instant fingers open (t_phys = 0, total elapsed = releaseTime)
    let x = dropX;
    let y = dropY;
    let z = 2.38 + power * 0.65 + Math.random() * 0.22;

    let vx = Math.cos(rollAngle) * rollSpeed;
    let vy = Math.sin(rollAngle) * rollSpeed;
    let vz = -1.0 + power * 2.6 + Math.random() * 1.2;

    // Initial 3D orientation (inherits live-shake orientation if provided!) & lively multi-axis spin
    const randAxis = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5];
    let q = (hasCustom && Array.isArray(customThrow.startQ) && customThrow.startQ.length === 4)
      ? quatNormalize(customThrow.startQ)
      : quatFromAxisAngle(randAxis[0], randAxis[1], randAxis[2], Math.random() * Math.PI * 2);

    const rollAxisX = Math.sin(rollAngle);
    const rollAxisY = -Math.cos(rollAngle);
    let wx = rollAxisX * (13 + Math.random() * 7) * spinBoost + (Math.random() - 0.5) * 11 * spinBoost;
    let wy = rollAxisY * (13 + Math.random() * 7) * spinBoost + (Math.random() - 0.5) * 11 * spinBoost;
    let wz = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 9) * spinBoost;

    const G = -78; // Crisp realistic tabletop gravity (cells/s^2)
    const dt = 1 / 120;
    const maxSteps = 126; // Max ~1.05s post-release; settles naturally ~0.72..0.94s
    const frames = [];
    const bounces = [];
    let lastBounceTime = -1;
    let bounceCount = 0;
    let settledStep = -1;

    for (let step = 0; step <= maxSteps; step++) {
      const tPhys = step * dt;
      frames.push({ t: tPhys, x, y, z, q: q.slice() });

      // Integrate translation & rotation
      vz += G * dt;
      x += vx * dt;
      y += vy * dt;
      z += vz * dt;

      // Soft board-edge rebound rim so die stays cleanly inside the playable board frame
      const maxReach = 5.35;
      if (x > maxReach && vx > 0) { x = maxReach; vx *= -0.52; wz += 4; }
      else if (x < -maxReach && vx < 0) { x = -maxReach; vx *= -0.52; wz -= 4; }
      if (y > maxReach && vy > 0) { y = maxReach; vy *= -0.52; wz -= 4; }
      else if (y < -maxReach && vy < 0) { y = -maxReach; vy *= -0.52; wz += 4; }

      const wMag = Math.hypot(wx, wy, wz);
      if (wMag > 1e-5) {
        const dq = quatFromAxisAngle(wx / wMag, wy / wMag, wz / wMag, wMag * dt);
        q = quatNormalize(quatMul(dq, q));
      }

      // Check collision of all 24 chamfered vertices against table plane (z = 0)
      const m = quatToMat3(q);
      let minCornerZ = Infinity;
      let cxSum = 0, cySum = 0, czSum = 0, contactCount = 0;

      for (let i = 0; i < 24; i++) {
        const c = COLLISION_VERTS[i];
        const rx = (m[0] * c[0] + m[1] * c[1] + m[2] * c[2]) * R;
        const ry = (m[3] * c[0] + m[4] * c[1] + m[5] * c[2]) * R;
        const rz = (m[6] * c[0] + m[7] * c[1] + m[8] * c[2]) * R;
        const worldZ = z + rz;
        if (worldZ < minCornerZ) minCornerZ = worldZ;
        if (worldZ <= 0.03) {
          cxSum += rx; cySum += ry; czSum += rz;
          contactCount++;
        }
      }

      if (minCornerZ < 0) {
        z -= minCornerZ;

        const rx = contactCount > 0 ? cxSum / contactCount : 0;
        const ry = contactCount > 0 ? cySum / contactCount : 0;
        const rz = contactCount > 0 ? czSum / contactCount : -R;

        const vcx = vx + (wy * rz - wz * ry);
        const vcy = vy + (wz * rx - wx * rz);

        if (vz < -0.65) {
          const comImpact = Math.abs(vz);
          const restitution = bounceCount === 0 ? 0.48 : (bounceCount === 1 ? 0.35 : 0.19);

          if (tPhys - lastBounceTime > 0.06 && comImpact > 1.5) {
            bounceCount++;
            lastBounceTime = tPhys;
            bounces.push({
              t: releaseTime + tPhys, // Absolute timeline timestamp!
              x,
              y,
              strength: Math.min(1, Math.max(0.20, comImpact / 15.0)),
              index: bounceCount,
              isSettleTap: bounceCount >= 4 || comImpact < 2.6
            });
          }

          vz = -vz * restitution;

          // Off-center corner torque kick (r x normalImpulse)
          const jNorm = Math.min(11, comImpact * 0.38);
          wx += (ry * jNorm) * 1.2;
          wy += (-rx * jNorm) * 1.2;

          // Sliding friction slows horizontal slide and couples into natural rolling spin
          vx *= 0.68;
          vy *= 0.68;
          wx += (vcy * 0.44);
          wy += (-vcx * 0.44);
          wz *= 0.66;

          const angDamp = bounceCount >= 3 ? 0.56 : 0.74;
          wx *= angDamp;
          wy *= angDamp;
          wz *= angDamp;
        } else {
          if (vz < 0) vz = 0;
          vx *= 0.89;
          vy *= 0.89;
        }
      }

      // Gravity-restoring face-settling torque once energy drops (cube rocks & slaps flat!)
      const settlingPhase = (bounceCount >= 2 && tPhys > 0.38) || tPhys > 0.50;
      if (settlingPhase && minCornerZ <= 0.18) {
        let bestDot = -2;
        let bestWorldN = [0, 0, 1];
        for (let fi = 0; fi < MAIN_FACES.length; fi++) {
          const wn = mat3MulVec(m, MAIN_FACES[fi].n);
          if (wn[2] > bestDot) {
            bestDot = wn[2];
            bestWorldN = wn;
          }
        }
        const kSettle = tPhys > 0.64 ? 245 : 160;
        wx += bestWorldN[1] * kSettle * dt;
        wy += -bestWorldN[0] * kSettle * dt;

        const damp = bestDot > 0.97 ? 0.84 : 0.915;
        wx *= damp;
        wy *= damp;
        wz *= 0.86;
        vx *= 0.89;
        vy *= 0.89;

        if (tPhys > 0.58 && Math.abs(vz) < 0.35 && Math.hypot(wx, wy, wz) < 1.15 && bestDot > 0.994) {
          settledStep = step;
          break;
        }
      }
    }

    if (settledStep < 0) settledStep = frames.length - 1;

    // Identify which local face normal ended up pointing straight up (+Z)
    const lastFrame = frames[settledStep];
    const mEnd = quatToMat3(lastFrame.q);
    let settledFace = MAIN_FACES[0];
    let bestZ = -2;
    for (let i = 0; i < MAIN_FACES.length; i++) {
      const wn = mat3MulVec(mEnd, MAIN_FACES[i].n);
      if (wn[2] > bestZ) {
        bestZ = wn[2];
        settledFace = MAIN_FACES[i];
      }
    }

    // Build exact flat-aligned final orientation preserving natural horizontal yaw
    const settledWorldU = mat3MulVec(mEnd, settledFace.u);
    const yaw = Math.atan2(settledWorldU[1], settledWorldU[0]);
    const qYaw = quatFromAxisAngle(0, 0, 1, yaw);
    const qFaceBase = getRestingQuatForValue(settledFace.val);
    const qFlatEnd = quatNormalize(quatMul(qYaw, qFaceBase));

    // Append 10 ultra-smooth micro-settle frames (~83ms) so top face sits 100% flush
    const settleFrames = 10;
    const baseT = lastFrame.t;
    const baseX = lastFrame.x;
    const baseY = lastFrame.y;
    const baseZ = lastFrame.z;
    const baseQ = lastFrame.q;
    for (let k = 1; k <= settleFrames; k++) {
      const frac = k / settleFrames;
      const ease = 1 - Math.pow(1 - frac, 3);
      frames.push({
        t: baseT + k * dt,
        x: baseX + vx * dt * k * (1 - ease) * 0.25,
        y: baseY + vy * dt * k * (1 - ease) * 0.25,
        z: baseZ + (R - baseZ) * ease,
        q: quatSlerp(baseQ, qFlatEnd, ease)
      });
    }

    const physDur = frames[frames.length - 1].t;
    const totalRollDur = releaseTime + physDur;

    if (bounces.length === 0 || totalRollDur - bounces[bounces.length - 1].t > 0.14) {
      bounces.push({
        t: releaseTime + Math.max(0.1, baseT + 0.02),
        x: baseX,
        y: baseY,
        strength: 0.22,
        index: bounces.length + 1,
        isSettleTap: true
      });
    }

    // Exact octahedral symmetry R_sym maps finalValue -> settledFace without altering physics!
    const targetFace = MAIN_FACES.find(f => f.val === finalValue) || MAIN_FACES[0];
    const qSym = buildCubeSymmetryQuat(targetFace.n, settledFace.n);
    for (let i = 0; i < frames.length; i++) {
      frames[i].q = quatNormalize(quatMul(frames[i].q, qSym));
    }

    const dockRestQ = getRestingQuatForValue(finalValue);

    return {
      seatId,
      finalValue,
      R,
      entry,
      dropPos: { x: dropX, y: dropY },
      rollAngle,
      power,
      seamless,
      releaseWristRot: hasCustom && Number.isFinite(customThrow.wristRot) ? customThrow.wristRot : 0,
      frames,
      bounces,
      shakeTicks,
      nextBounceIdx: 0,
      nextShakeIdx: 0,
      released: false,
      reachEnd,
      releaseTime,
      retractEnd,
      physDur,
      rollDur: totalRollDur,
      holdDur: 0.68,
      fadeDur: 0.28,
      startTime: performance.now(),
      landed: false,
      dismissAt: null,
      landPos: { x: frames[frames.length - 1].x, y: frames[frames.length - 1].y },
      dockRestQ,
      rings: [],
      shakePower: 0
    };
  }

  function sampleSimFrame(sim, physElapsed) {
    const frames = sim.frames;
    if (physElapsed <= 0) return frames[0];
    const last = frames[frames.length - 1];
    if (physElapsed >= last.t) return last;

    const dt = 1 / 120;
    const idx = Math.min(frames.length - 2, Math.max(0, Math.floor(physElapsed / dt)));
    const f0 = frames[idx];
    const f1 = frames[idx + 1];
    const span = f1.t - f0.t || dt;
    const frac = Math.min(1, Math.max(0, (physElapsed - f0.t) / span));

    return {
      x: f0.x + (f1.x - f0.x) * frac,
      y: f0.y + (f1.y - f0.y) * frac,
      z: f0.z + (f1.z - f0.z) * frac,
      q: quatSlerp(f0.q, f1.q, frac)
    };
  }

  /* =====================================================================
     EXPRESSIVE 2000s CARTOON HAND (GRAB -> REACH -> SHAKE -> DROP -> RETRACT)
     ===================================================================== */
  function computeHandPose(sim, elapsed) {
    const reachEnd = sim.reachEnd;
    const releaseTime = sim.releaseTime;
    const retractEnd = sim.retractEnd;
    if (elapsed > retractEnd) return null;

    const entry = sim.entry;
    const dropX = sim.dropPos.x;
    const dropY = sim.dropPos.y;
    const baseAngle = Math.atan2(-(dropY - entry.y), dropX - entry.x); // Canvas screen angle (+Y down!)

    let wx = dropX;
    let wy = dropY;
    let wz = 3.1;
    let wristRot = 0;
    let openFactor = 0; // 0 = cupped fist gripping die, 1 = fingers splayed open!
    let shakeWave = 0;  // For comic shake motion lines & peeking die rattle
    let alpha = 1;

    if (reachEnd > 0 && elapsed < reachEnd) {
      // Phase 1: Glide smoothly from active player's corner to center of board
      const u = elapsed / reachEnd;
      const ease = 1 - Math.pow(1 - u, 3);
      wx = entry.x + (dropX - entry.x) * ease;
      wy = entry.y + (dropY - entry.y) * ease;
      wz = 4.1 - 1.0 * ease;
      wristRot = (1 - ease) * -0.18 * entry.flipY;
      alpha = Math.min(1, u * 3.2);
    } else if (elapsed < releaseTime) {
      // Phase 2: Energetic Shake-Shake! ("Lắc Lắc!") right over the center of the board
      const span = Math.max(0.01, releaseTime - reachEnd);
      const st = (elapsed - reachEnd) / span; // 0..1
      const env = Math.sin(Math.min(1, st * 4.5) * Math.PI * 0.5) * (1 - Math.max(0, (st - 0.84) / 0.16) * 0.25);
      const cycles = sim.seamless ? 4 : 7;
      const osc = Math.sin(st * Math.PI * cycles);
      const osc2 = Math.cos(st * Math.PI * cycles);
      shakeWave = osc * env;

      const perpX = Math.sin(baseAngle);
      const perpY = Math.cos(baseAngle);
      const amp = 0.62 * env;
      wx = dropX + perpX * osc * amp + Math.cos(baseAngle) * osc2 * 0.18 * env;
      wy = dropY + perpY * osc * amp - Math.sin(baseAngle) * osc2 * 0.18 * env;
      wz = 3.1 + Math.abs(osc) * 0.42 * env;
      wristRot = osc * 0.28 * env;
      openFactor = 0;
    } else {
      // Phase 3: Snap fingers open to drop die, flick slightly, then pull back smoothly!
      const post = elapsed - releaseTime;
      const openT = Math.min(1, post / T_OPEN_DUR);
      openFactor = 1 - Math.pow(1 - openT, 3);

      const retStart = 0.055;
      const retDur = Math.max(0.12, retractEnd - releaseTime - retStart);
      const retT = Math.max(0, Math.min(1, (post - retStart) / retDur));
      const retEase = retT * retT * (3 - 2 * retT);

      // Lively forward release follow-through toward exact throw direction before retracting
      const flick = Math.sin(openT * Math.PI) * (0.42 + (sim.power || 0.5) * 0.45);
      wx = dropX + Math.cos(sim.rollAngle) * flick + (entry.x - dropX) * retEase;
      wy = dropY + Math.sin(sim.rollAngle) * flick + (entry.y - dropY) * retEase;
      wz = 3.15 + openFactor * 0.62 + retEase * 1.4;
      const initRot = (sim.releaseWristRot || 0) * (1 - openT);
      wristRot = initRot + (0.20 * openFactor - 0.12 * retEase) * entry.flipY;
      alpha = retT > 0.55 ? Math.max(0, 1 - (retT - 0.55) / 0.45) : 1;
    }

    return {
      wx, wy, wz,
      angle: baseAngle + wristRot,
      flipY: entry.flipY,
      openFactor,
      shakeWave,
      alpha
    };
  }

  /* =====================================================================
     LIVE INTERACTIVE HOLD & SHAKE SESSION (HOLD -> SHAKE -> RELEASE TO THROW)
     ===================================================================== */
  function createLiveShakeSession(seatId, startClientX = null, startClientY = null) {
    const entry = SEAT_ENTRY[seatId] || SEAT_ENTRY[0];
    const randAxis = [Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5];
    return {
      seatId,
      entry,
      startTime: performance.now(),
      wx: entry.x * 0.72,
      wy: entry.y * 0.72,
      wz: 3.8,
      vx: 0,
      vy: 0,
      targetX: 0,
      targetY: 0,
      anchorClientX: startClientX,
      anchorClientY: startClientY,
      lastClientX: startClientX,
      lastClientY: startClientY,
      lastMoveAt: performance.now(),
      flickVx: 0,
      flickVy: 0,
      manualShakeEnergy: 0,
      shakeWave: 0,
      wristRot: 0,
      power: 0.08,
      autoPhase: 0,
      lastOscSign: 0,
      lastTickAt: 0,
      tickCount: 0,
      sparkCooldown: 0,
      q: quatFromAxisAngle(randAxis[0], randAxis[1], randAxis[2], Math.random() * Math.PI * 2),
      waitingHost: false,
      dockShiftX: 0,
      dockShiftY: 0,
      dockTiltDeg: 0
    };
  }

  function feedLiveShakePointer(shake, clientX, clientY, cellPx) {
    if (!shake || shake.waitingHost) return;
    const now = performance.now();
    if (shake.anchorClientX === null) {
      shake.anchorClientX = clientX;
      shake.anchorClientY = clientY;
      shake.lastClientX = clientX;
      shake.lastClientY = clientY;
      shake.lastMoveAt = now;
      return;
    }

    const dxPx = clientX - shake.lastClientX;
    const dyPx = clientY - shake.lastClientY;
    const dtSec = Math.max(0.008, Math.min(0.08, (now - shake.lastMoveAt) / 1000));
    shake.lastClientX = clientX;
    shake.lastClientY = clientY;
    shake.lastMoveAt = now;

    const scale = Math.max(22, cellPx || 36);
    // Offset relative to grab origin maps directly onto board center zone [-2.5, +2.5] cells
    const offX = (clientX - shake.anchorClientX) / (scale * 0.85);
    const offY = -(clientY - shake.anchorClientY) / (scale * 0.85); // +Y is UP in world space!
    const dist = Math.hypot(offX, offY);
    const maxR = 2.55;
    if (dist > maxR) {
      shake.targetX = (offX / dist) * maxR;
      shake.targetY = (offY / dist) * maxR;
    } else {
      shake.targetX = offX;
      shake.targetY = offY;
    }

    const moveDistPx = Math.hypot(dxPx, dyPx);
    if (moveDistPx > 0.5) {
      // Smooth flick velocity in world units/sec for realistic throw direction on release
      const instVx = (dxPx / scale) / dtSec;
      const instVy = -(dyPx / scale) / dtSec;
      shake.flickVx = shake.flickVx * 0.52 + instVx * 0.48;
      shake.flickVy = shake.flickVy * 0.52 + instVy * 0.48;

      const speedNorm = Math.min(1.4, (moveDistPx / dtSec) / 900);
      shake.manualShakeEnergy = Math.min(1.25, shake.manualShakeEnergy + speedNorm * 0.48);
      // Shaking vigorously charges power super fast!
      shake.power = Math.min(1, shake.power + Math.min(0.11, moveDistPx * 0.0022));
    }
  }

  function updateLiveShakeSession(shake, now, dt, callbacks) {
    if (!shake) return;
    const stepDt = Math.max(0.001, Math.min(0.05, dt || 1 / 60));
    const holdSec = Math.max(0, (now - shake.startTime) / 1000);
    const cb = callbacks || {};

    // Natural smooth power buildup while holding (holding still also charges & shakes energetically!)
    const passiveRate = holdSec < 0.14 ? 0.35 : 0.52;
    shake.power = Math.min(1, shake.power + passiveRate * stepDt);

    // Decay instantaneous manual shake & flick velocity smoothly when pointer stops moving
    shake.manualShakeEnergy *= Math.pow(0.015, stepDt);
    shake.flickVx *= Math.pow(0.008, stepDt);
    shake.flickVy *= Math.pow(0.008, stepDt);

    // Energetic wrist oscillation rhythm scales up smoothly with power
    const freq = 13.5 + shake.power * 13.5;
    shake.autoPhase += freq * stepDt;
    const osc = Math.sin(shake.autoPhase);
    const osc2 = Math.cos(shake.autoPhase);

    const entry = shake.entry;
    const baseAngle = Math.atan2(-(shake.targetY - entry.y), shake.targetX - entry.x);
    const perpX = Math.sin(baseAngle);
    const perpY = Math.cos(baseAngle);

    // Auto-shake amplitude increases with hold power, blended with live pointer offset
    const reachT = Math.min(1, holdSec / 0.18);
    const autoAmp = reachT * (0.24 + shake.power * 0.46);
    const goalX = shake.targetX + perpX * osc * autoAmp + Math.cos(baseAngle) * osc2 * 0.10 * shake.power;
    const goalY = shake.targetY + perpY * osc * autoAmp - Math.sin(baseAngle) * osc2 * 0.10 * shake.power;

    // Snappy damped spring pulls hand smoothly from player's corner to pointer + shake rhythm
    const stiffness = 210;
    const damping = 18;
    const ax = (goalX - shake.wx) * stiffness - shake.vx * damping;
    const ay = (goalY - shake.wy) * stiffness - shake.vy * damping;
    shake.vx += ax * stepDt;
    shake.vy += ay * stepDt;
    shake.wx += shake.vx * stepDt;
    shake.wy += shake.vy * stepDt;

    const targetZ = 3.0 + Math.abs(osc) * (0.28 + shake.power * 0.34) + (1 - reachT) * 0.9;
    shake.wz += (targetZ - shake.wz) * Math.min(1, stepDt * 18);

    const velMag = Math.hypot(shake.vx, shake.vy);
    const intensity = Math.min(1, Math.max(shake.manualShakeEnergy, 0.25 + shake.power * 0.75));
    shake.shakeWave = osc * intensity;

    // Expressive wrist tilt reacts to horizontal flick + shake oscillation
    const targetRot = Math.max(-0.42, Math.min(0.42, osc * (0.18 + shake.power * 0.18) + shake.flickVx * 0.015));
    shake.wristRot += (targetRot - shake.wristRot) * Math.min(1, stepDt * 20);

    // Spin the internal 3D die quaternion energetically while rattling in palm
    const spinSpeed = 6 + intensity * 18 + velMag * 0.55;
    const dq = quatFromAxisAngle(0.45 + osc * 0.35, 0.55 - osc2 * 0.3, 0.72, spinSpeed * stepDt);
    shake.q = quatNormalize(quatMul(dq, shake.q));

    // Synchronized motion values for Dock Hand Pad & 3D Cube
    shake.dockShiftX = Math.max(-14, Math.min(14, shake.targetX * 3.8 + osc * (4 + shake.power * 6)));
    shake.dockShiftY = Math.max(-12, Math.min(12, -shake.targetY * 3.2 - Math.abs(osc) * (3 + shake.power * 5)));
    shake.dockTiltDeg = Math.max(-24, Math.min(24, shake.wristRot * 52 + osc * (6 + shake.power * 10)));

    // Trigger crisp muffled "lọc cọc!" palm-rattle audio on shake reversals / vigorous movement
    const curSign = osc >= 0 ? 1 : -1;
    const minInterval = 115 - shake.power * 38;
    if (
      holdSec > 0.09 &&
      now - shake.lastTickAt >= minInterval &&
      (curSign !== shake.lastOscSign || shake.manualShakeEnergy > 0.65)
    ) {
      shake.lastOscSign = curSign;
      shake.lastTickAt = now;
      const idx = shake.tickCount++;
      if (cb.onShakeTick) cb.onShakeTick(idx, shake.power, shake.wx, shake.wy);
    }

    // Spawn golden charge sparks around the fist when shaking vigorously!
    shake.sparkCooldown -= stepDt;
    if (shake.power > 0.55 && shake.sparkCooldown <= 0 && cb.onSpark) {
      shake.sparkCooldown = 0.11 - shake.power * 0.045;
      cb.onSpark(shake.wx, shake.wy, shake.power);
    }
  }

  function buildThrowParamsFromShake(shake) {
    if (!shake) return null;
    const holdSec = (performance.now() - shake.startTime) / 1000;
    const quickTap = holdSec < 0.16 && shake.manualShakeEnergy < 0.25;

    const flickMag = Math.hypot(shake.flickVx, shake.flickVy);
    const hasFlickDir = flickMag > 2.4;
    const rollAngle = hasFlickDir
      ? Math.atan2(shake.flickVy, shake.flickVx)
      : Math.random() * Math.PI * 2;

    const effPower = quickTap ? (0.45 + Math.random() * 0.28) : Math.max(0.22, shake.power);
    const speedFromFlick = hasFlickDir ? Math.min(4.2, flickMag * 0.24) : 0;
    const rollSpeed = Math.min(12.8, 4.6 + effPower * 6.4 + speedFromFlick + Math.random() * 1.1);

    return {
      seamlessRelease: true,
      extraShakeDur: quickTap ? 0.30 : 0,
      dropX: Math.max(-2.9, Math.min(2.9, shake.wx)),
      dropY: Math.max(-2.9, Math.min(2.9, shake.wy)),
      rollAngle,
      rollSpeed,
      power: effPower,
      wristRot: shake.wristRot,
      startQ: shake.q.slice()
    };
  }

  function renderLiveShakeOnCanvas(ctx, shake, now, dt, boardX, boardY, cell, skinId) {
    if (!shake) return;
    const cxBoard = boardX + cell * 7.5;
    const cyBoard = boardY + cell * 7.5;
    const entry = shake.entry;
    const baseAngle = Math.atan2(-(shake.wy - entry.y), shake.wx - entry.x);
    const pwr = shake.power;

    const pose = {
      wx: shake.wx,
      wy: shake.wy,
      wz: shake.wz,
      angle: baseAngle + shake.wristRot,
      flipY: entry.flipY,
      openFactor: 0,
      shakeWave: shake.shakeWave,
      alpha: 1
    };

    // 1. Pulsing Drop Zone Ring + Flick Direction Preview on board surface
    const dropPt = projectPoint(shake.wx, shake.wy, 0, cxBoard, cyBoard, cell);
    const pulse = 0.5 + 0.5 * Math.sin(now * 0.014);
    const ringR = cell * (0.95 + pwr * 0.42 + pulse * 0.14);
    const ringColor = pwr > 0.78 ? '#ef4444' : (pwr > 0.42 ? '#f59e0b' : '#22c55e');

    ctx.save();
    ctx.globalAlpha = 0.28 + pwr * 0.32;
    const rg = ctx.createRadialGradient(dropPt.x, dropPt.y, cell * 0.15, dropPt.x, dropPt.y, ringR);
    rg.addColorStop(0, ringColor);
    rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(dropPt.x, dropPt.y, ringR, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = 0.72;
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = Math.max(2, cell * 0.07);
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(dropPt.x, dropPt.y, ringR * 0.82, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Flick velocity direction arrow when player swings the hand!
    const flickMag = Math.hypot(shake.flickVx, shake.flickVy);
    if (flickMag > 2.4) {
      const fAng = Math.atan2(-shake.flickVy, shake.flickVx); // Screen angle (+Y down)
      const arrowLen = Math.min(cell * 2.2, cell * (0.9 + flickMag * 0.09));
      const ax = dropPt.x + Math.cos(fAng) * arrowLen;
      const ay = dropPt.y + Math.sin(fAng) * arrowLen;
      ctx.globalAlpha = Math.min(0.88, (flickMag - 2.4) * 0.14);
      ctx.strokeStyle = '#1b2234';
      ctx.lineWidth = Math.max(6, cell * 0.18);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(dropPt.x, dropPt.y); ctx.lineTo(ax, ay); ctx.stroke();
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = Math.max(3.2, cell * 0.10);
      ctx.beginPath(); ctx.moveTo(dropPt.x, dropPt.y); ctx.lineTo(ax, ay); ctx.stroke();
    }
    ctx.restore();

    // 2. Ground Shadow + Expressive Shaking Fist gripping the die
    drawHandGraphic(ctx, pose, shake.seatId, skinId, cxBoard, cyBoard, cell, true);
    drawHandGraphic(ctx, pose, shake.seatId, skinId, cxBoard, cyBoard, cell, false);

    // 3. Lively Comic Shout Pill floating above the shaking fist!
    const handScreen = projectPoint(shake.wx, shake.wy, shake.wz, cxBoard, cyBoard, cell);
    const labelText = !shake.isLocal
      ? 'ĐANG LẮC XÚC XẮC! 🎲'
      : shake.waitingHost
        ? 'ĐANG TUNG...'
        : (pwr > 0.86 ? 'MAX LỰC! THẢ TAY! 🔥' : (pwr > 0.52 ? 'LẮC CỰC CĂNG!! ⚡' : 'LẮC LẮC... THẢ ĐỂ TUNG!'));
    const pillY = Math.max(boardY + 26, handScreen.y - cell * 1.85);
    const pillX = Math.max(boardX + 95, Math.min(boardX + cell * 15 - 95, handScreen.x));

    ctx.save();
    ctx.font = `800 ${Math.max(11, Math.min(14, Math.floor(cell * 0.36)))}px "Coiny", "Baloo 2", sans-serif`;
    const tw = ctx.measureText(labelText).width;
    const pw = tw + 22;
    const ph = Math.max(24, cell * 0.68);
    const wobble = shake.shakeWave * 0.06;

    ctx.translate(pillX, pillY);
    ctx.rotate(wobble);
    ctx.fillStyle = pwr > 0.86 ? '#ef4444' : (pwr > 0.52 ? '#f59e0b' : '#fef08a');
    ctx.strokeStyle = '#1b2234';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(-pw * 0.5, -ph * 0.5, pw, ph, ph * 0.5);
    else ctx.rect(-pw * 0.5, -ph * 0.5, pw, ph);
    ctx.fill();
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(10, 20, 42, 0.35)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = pwr > 0.52 ? '#ffffff' : '#1b2234';
    ctx.fillText(labelText, 0, 1);
    ctx.restore();
  }

  function updateDockCubeFromLiveShake(shake, now) {
    if (!dockCubeEl || !shake) return;
    const inner = dockCubeEl.firstElementChild;
    if (!inner) return;
    const m = quatToMat3(shake.q);
    const liftY = -8 - shake.power * 9 + shake.dockShiftY * 0.4;
    const shiftX = shake.dockShiftX * 0.55;
    inner.style.transform = physMatToCssMatrix3d(m, shiftX, liftY, 10 + shake.power * 8);
    dockCubeEl.classList.add('rolling');
    dockCubeEl.classList.toggle('hot-roll', shake.power > 0.82);
    if (dockShadowEl) {
      const shScale = Math.max(0.62, 0.86 - shake.power * 0.18);
      dockShadowEl.style.transform = `translateX(${(shiftX * 0.65).toFixed(1)}px) scale(${shScale.toFixed(3)})`;
      dockShadowEl.style.opacity = (0.30 - shake.power * 0.10).toFixed(3);
    }
  }

  function traceCapsule(ctx, x1, y1, x2, y2, r1, r2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.arc(x1, y1, r1, ang + Math.PI * 0.5, ang - Math.PI * 0.5, false);
    ctx.arc(x2, y2, r2, ang - Math.PI * 0.5, ang + Math.PI * 0.5, false);
    ctx.closePath();
  }

  function drawHandGraphic(ctx, pose, seatId, skinId, cxBoard, cyBoard, cell, isShadow) {
    const pm = (typeof PLAYERS_META !== 'undefined' && PLAYERS_META[seatId])
      ? PLAYERS_META[seatId]
      : { color: '#ef4444', dark: '#991b1b', soft: '#fecaca' };

    const ink = '#1b2234';
    const open = pose.openFactor;

    let pt;
    let scalePx;
    if (isShadow) {
      const shX = pose.wx - pose.wz * (LIGHT_DIR[0] / LIGHT_DIR[2]);
      const shY = pose.wy - pose.wz * (LIGHT_DIR[1] / LIGHT_DIR[2]);
      pt = projectPoint(shX, shY, 0, cxBoard, cyBoard, cell);
      scalePx = Math.max(22, cell * 0.96) * (1 + pose.wz * 0.045);
    } else {
      pt = projectPoint(pose.wx, pose.wy, pose.wz, cxBoard, cyBoard, cell);
      scalePx = Math.max(22, cell * 0.96) * pt.persp;
    }

    const u = scalePx; // 1.0 unit ≈ 1 cell in screen space

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(pose.angle);
    ctx.scale(1, pose.flipY);

    if (isShadow) {
      ctx.globalAlpha = pose.alpha * Math.max(0.10, 0.27 - pose.wz * 0.032);
      ctx.fillStyle = '#0a1224';
      // Soft continuous arm + hand shadow silhouette extending past canvas edge
      traceCapsule(ctx, -18 * u, 0, -0.8 * u, 0, 0.92 * u, 0.54 * u);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0.15 * u, 0, (1.05 + open * 0.55) * u, (0.85 + open * 0.35) * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.globalAlpha = pose.alpha;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    const lw = Math.max(2.1, u * 0.085);

    // -----------------------------------------------------------------
    // 1. FOREARM & TEAM-COLORED SLEEVE CUFF (connects cleanly to edge)
    // -----------------------------------------------------------------
    // Warm skin wrist
    const wristG = ctx.createLinearGradient(0, -0.58 * u, 0, 0.58 * u);
    wristG.addColorStop(0, '#ffe6c7');
    wristG.addColorStop(0.55, '#ffdbac');
    wristG.addColorStop(1, '#e8ae72');
    ctx.fillStyle = wristG;
    ctx.strokeStyle = ink;
    ctx.lineWidth = lw;
    traceCapsule(ctx, -2.1 * u, 0, -0.6 * u, 0, 0.52 * u, 0.46 * u);
    ctx.fill();
    ctx.stroke();

    // Team-colored sleeve extending cleanly past the board/canvas edge (never a floating stump!)
    const sleeveG = ctx.createLinearGradient(0, -1.05 * u, 0, 1.05 * u);
    sleeveG.addColorStop(0, pm.soft);
    sleeveG.addColorStop(0.45, pm.color);
    sleeveG.addColorStop(1, pm.dark);
    ctx.fillStyle = sleeveG;
    ctx.beginPath();
    ctx.moveTo(-18 * u, -1.10 * u);
    ctx.lineTo(-1.72 * u, -0.66 * u);
    ctx.quadraticCurveTo(-1.55 * u, 0, -1.72 * u, 0.66 * u);
    ctx.lineTo(-18 * u, 1.10 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sporty / Royal cuff band
    ctx.fillStyle = skinId === 'royal' ? '#fde047' : '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-2.05 * u, -0.67 * u);
    ctx.lineTo(-1.72 * u, -0.66 * u);
    ctx.quadraticCurveTo(-1.55 * u, 0, -1.72 * u, 0.66 * u);
    ctx.lineTo(-2.05 * u, 0.67 * u);
    ctx.quadraticCurveTo(-1.88 * u, 0, -2.05 * u, -0.67 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // -----------------------------------------------------------------
    // 2. PALM & EXPRESSIVE FINGERS (MORPHS SMOOTHLY CLOSED <-> OPEN!)
    // -----------------------------------------------------------------
    const skinG = ctx.createRadialGradient(-0.15 * u, -0.22 * u, 0.1 * u, 0.1 * u, 0.1 * u, 1.3 * u);
    skinG.addColorStop(0, '#ffebd2');
    skinG.addColorStop(0.6, '#ffdbac');
    skinG.addColorStop(1, '#e8ae72');

    if (open < 0.22) {
      // === CLOSED CUPPED FIST GRIPPING THE DICE ===
      // Back of hand / main palm mound
      ctx.fillStyle = skinG;
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.ellipse(-0.08 * u, 0.04 * u, 0.92 * u, 0.82 * u, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Tiny realistic peek of the gripped ivory 3D die nestled inside fingers!
      const rattleOff = pose.shakeWave * 0.09 * u;
      ctx.save();
      ctx.translate(0.56 * u + rattleOff, 0.12 * u - rattleOff * 0.5);
      ctx.rotate(0.25 + pose.shakeWave * 0.2);
      ctx.fillStyle = '#fffef8';
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw * 0.85;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-0.34 * u, -0.34 * u, 0.68 * u, 0.68 * u, 0.15 * u)
        : ctx.rect(-0.34 * u, -0.34 * u, 0.68 * u, 0.68 * u);
      ctx.fill();
      ctx.stroke();
      // Cute red & dark pips peeking out of the fist
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0.06 * u, -0.02 * u, 0.12 * u, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 4 Curled fingers gripping tightly around the front of the die
      const fingerYs = [-0.46, -0.14, 0.18, 0.48];
      const fingerLens = [0.76, 0.86, 0.80, 0.66];
      const fingerRads = [0.22, 0.23, 0.22, 0.19];
      for (let i = 3; i >= 0; i--) {
        const fy = fingerYs[i] * u;
        const fl = fingerLens[i] * u;
        const fr = fingerRads[i] * u;
        ctx.fillStyle = i === 3 ? '#f3bd84' : skinG;
        ctx.strokeStyle = ink;
        ctx.lineWidth = lw;
        traceCapsule(ctx, 0.10 * u, fy, fl, fy + 0.04 * u, fr, fr * 0.88);
        ctx.fill();
        ctx.stroke();

        // Knuckle gloss highlight
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.ellipse(0.34 * u, fy - fr * 0.22, 0.14 * u, 0.065 * u, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Expressive wrapped thumb locking over the top edge of the fist
      ctx.fillStyle = '#ffe2be';
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw;
      traceCapsule(ctx, -0.25 * u, -0.58 * u, 0.56 * u, -0.44 * u, 0.26 * u, 0.22 * u);
      ctx.fill();
      ctx.stroke();

      // Thumbnail shine on thumb tip
      ctx.fillStyle = '#fff5ea';
      ctx.beginPath();
      ctx.ellipse(0.57 * u, -0.46 * u, 0.10 * u, 0.08 * u, 0.18, 0, Math.PI * 2);
      ctx.fill();

      // Comic 2000s Shake Motion Lines ("((  ))") during active shaking!
      if (Math.abs(pose.shakeWave) > 0.22) {
        const str = Math.min(1, Math.abs(pose.shakeWave));
        ctx.save();
        ctx.globalAlpha = pose.alpha * str * 0.88;
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = Math.max(2.4, u * 0.10);
        // Inner dark outline behind yellow comic arcs for high contrast
        for (const pass of [0, 1]) {
          ctx.strokeStyle = pass === 0 ? ink : '#fde047';
          ctx.lineWidth = pass === 0 ? Math.max(4.4, u * 0.18) : Math.max(2.2, u * 0.09);
          for (const side of [-1, 1]) {
            const baseR = 1.24 * u;
            const angMid = side * Math.PI * 0.5;
            ctx.beginPath();
            ctx.arc(0.1 * u, 0, baseR, angMid - 0.36, angMid + 0.36);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0.1 * u, 0, baseR + 0.26 * u, angMid - 0.24, angMid + 0.24);
            ctx.stroke();
          }
        }
        ctx.restore();
      }
    } else {
      // === OPENING / SPLAYED RELEASING HAND (SEAMLESS 2-PASS FLASH 2000 SILHOUETTE!) ===
      const fSpecs = [
        { y0: -0.44, ang: -0.32, len: 1.48, r: 0.21 },  // Index
        { y0: -0.15, ang: -0.07, len: 1.66, r: 0.215 }, // Middle
        { y0:  0.15, ang:  0.16, len: 1.54, r: 0.205 }, // Ring
        { y0:  0.42, ang:  0.40, len: 1.24, r: 0.18 }   // Pinky
      ];
      const tAng = -0.75 - 0.38 * open;
      const tLen = (0.95 + 0.32 * open) * u;
      const tx0 = -0.20 * u;
      const ty0 = -0.48 * u;
      const tx1 = tx0 + Math.cos(tAng) * tLen;
      const ty1 = ty0 + Math.sin(tAng) * tLen;

      // Pass 1: Crisp outer ink outline for palm + all 5 fingers (no dark seam across knuckles!)
      ctx.strokeStyle = ink;
      ctx.lineWidth = lw * 2;
      for (let i = 3; i >= 0; i--) {
        const fs = fSpecs[i];
        const ext = (0.72 + 0.28 * open) * fs.len * u;
        const spreadAng = fs.ang * (0.45 + 0.55 * open);
        traceCapsule(ctx, 0.22 * u, fs.y0 * u, 0.22 * u + Math.cos(spreadAng) * ext, fs.y0 * u + Math.sin(spreadAng) * ext, fs.r * u, fs.r * 0.80 * u);
        ctx.stroke();
      }
      traceCapsule(ctx, tx0, ty0, tx1, ty1, 0.24 * u, 0.19 * u);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(-0.08 * u, 0, 0.88 * u, 0.72 * u, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Pass 2: Seamless continuous skin fill for fingers, thumb & back-of-hand
      ctx.fillStyle = skinG;
      for (let i = 3; i >= 0; i--) {
        const fs = fSpecs[i];
        const ext = (0.72 + 0.28 * open) * fs.len * u;
        const spreadAng = fs.ang * (0.45 + 0.55 * open);
        traceCapsule(ctx, 0.22 * u, fs.y0 * u, 0.22 * u + Math.cos(spreadAng) * ext, fs.y0 * u + Math.sin(spreadAng) * ext, fs.r * u, fs.r * 0.80 * u);
        ctx.fill();
      }
      ctx.fillStyle = '#ffe2be';
      traceCapsule(ctx, tx0, ty0, tx1, ty1, 0.24 * u, 0.19 * u);
      ctx.fill();
      ctx.fillStyle = skinG;
      ctx.beginPath();
      ctx.ellipse(-0.08 * u, 0, 0.88 * u, 0.72 * u, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle finger-web shadow ticks between fingers for anatomical depth
      ctx.strokeStyle = 'rgba(27, 34, 52, 0.45)';
      ctx.lineWidth = Math.max(1.4, lw * 0.55);
      for (let i = 0; i < 3; i++) {
        const midY = (fSpecs[i].y0 + fSpecs[i + 1].y0) * 0.5 * u;
        ctx.beginPath();
        ctx.moveTo(0.54 * u, midY);
        ctx.lineTo(0.76 * u, midY);
        ctx.stroke();
      }

      // Subtle glossy highlight on back of hand
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.beginPath();
      ctx.ellipse(-0.18 * u, -0.22 * u, 0.42 * u, 0.18 * u, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  /* =====================================================================
     CANVAS 2D PERSPECTIVE PROJECTION & 26-FACET CHAMFERED DIE RENDERER
     ===================================================================== */
  function projectPoint(wx, wy, wz, boardCenterX, boardCenterY, cell) {
    const depth = Math.max(2, CAM_Z - wz);
    const persp = CAM_Z / depth;
    return {
      x: boardCenterX + (wx * persp) * cell,
      y: boardCenterY - ((wy - CAM_Y) * persp + CAM_Y) * cell,
      persp
    };
  }

  function drawPipRecessed(ctx, isRed, isBigOne) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.arc(0, 0, 1.15, 0, Math.PI * 2);
    ctx.fill();

    const g = ctx.createRadialGradient(-0.28, -0.28, 0.12, 0, 0, 1.05);
    if (isRed) {
      g.addColorStop(0, '#7f1d1d');
      g.addColorStop(0.55, '#dc2626');
      g.addColorStop(1, '#ef4444');
    } else {
      g.addColorStop(0, '#090d16');
      g.addColorStop(0.62, '#1b2234');
      g.addColorStop(1, '#334155');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 1.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = isRed ? 'rgba(255, 235, 235, 0.45)' : 'rgba(255, 255, 255, 0.32)';
    ctx.beginPath();
    ctx.arc(0.32, 0.32, isBigOne ? 0.25 : 0.22, 0, Math.PI * 2);
    ctx.fill();
  }

  function renderDieOnCanvas(ctx, sim, now, dt, boardX, boardY, cell, skinId, callbacks) {
    if (!sim) return false;
    const stepDt = Math.max(0.001, Math.min(0.05, dt || 1 / 60));
    const elapsed = Math.max(0, (now - sim.startTime) / 1000);
    const cb = callbacks || {};

    // 1. Fire synced palm-rattle audio ticks while hand is shaking ("lắc lắc!")
    const sTicks = sim.shakeTicks || SHAKE_TICKS;
    while (sim.nextShakeIdx < sTicks.length && elapsed >= sTicks[sim.nextShakeIdx]) {
      const idx = sim.nextShakeIdx++;
      if (cb.onShakeTick) cb.onShakeTick(idx);
    }

    // 2. Fire release callback at the exact moment fingers open & drop the die
    if (!sim.released && elapsed >= sim.releaseTime) {
      sim.released = true;
      if (cb.onRelease) cb.onRelease(sim);
    }

    // 3. Fire exact physical bounce events after release
    while (sim.nextBounceIdx < sim.bounces.length && elapsed >= sim.bounces[sim.nextBounceIdx].t) {
      const b = sim.bounces[sim.nextBounceIdx++];
      sim.rings.push({
        x: b.x,
        y: b.y,
        strength: b.strength,
        age: 0,
        dur: 0.30 + b.strength * 0.14
      });
      if (!b.isSettleTap) {
        sim.shakePower = Math.max(sim.shakePower, b.strength * 3.2);
      }
      if (cb.onBounce) cb.onBounce(b);
    }

    // 4. Fire landing callback at the exact instant the die finishes settling flat!
    if (!sim.landed && elapsed >= sim.rollDur) {
      sim.landed = true;
      if (cb.onLand) cb.onLand(sim);
    }

    // Compute fade-out after settling so board remains unobstructed
    let alpha = 1;
    let fadeScale = 1;
    const fadeStart = sim.dismissAt !== null ? sim.dismissAt : (sim.rollDur + sim.holdDur);
    if (elapsed > fadeStart) {
      const ft = Math.min(1, (elapsed - fadeStart) / sim.fadeDur);
      if (ft >= 1) return false;
      alpha = 1 - ft * ft;
      fadeScale = 1 - ft * 0.18;
    }

    const boardCenterX = boardX + cell * 7.5;
    const boardCenterY = boardY + cell * 7.5;

    sim.shakePower *= Math.pow(0.00008, stepDt);
    const shX = sim.shakePower > 0.08 ? (Math.random() - 0.5) * sim.shakePower : 0;
    const shY = sim.shakePower > 0.08 ? (Math.random() - 0.5) * sim.shakePower : 0;
    const cxBoard = boardCenterX + shX;
    const cyBoard = boardCenterY + shY;

    const handPose = computeHandPose(sim, elapsed);

    // LAYER A: Hand ground shadow on board surface (z = 0)
    if (handPose) {
      drawHandGraphic(ctx, handPose, sim.seatId, skinId, cxBoard, cyBoard, cell, true);
    }

    // LAYER B: 3D Physical Die (visible from exact moment hand opens & drops it!)
    if (elapsed >= sim.releaseTime) {
      const physElapsed = Math.min(elapsed - sim.releaseTime, sim.physDur);
      const pose = sampleSimFrame(sim, physElapsed);
      const effR = Math.max(sim.R, (17 / Math.max(12, cell))) * fadeScale;
      const m = quatToMat3(pose.q);

      ctx.save();
      ctx.globalAlpha = alpha;

      // Expanding bounce impact ripples on board surface
      for (let i = sim.rings.length - 1; i >= 0; i--) {
        const rg = sim.rings[i];
        rg.age += stepDt;
        if (rg.age >= rg.dur) { sim.rings.splice(i, 1); continue; }
        const rt = rg.age / rg.dur;
        const p = projectPoint(rg.x, rg.y, 0, cxBoard, cyBoard, cell);
        const rad = cell * (0.45 + rt * (0.85 + rg.strength * 0.75));
        ctx.save();
        ctx.globalAlpha = alpha * (1 - rt) * (0.55 * rg.strength);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.8, (1 - rt) * 3.8);
        ctx.beginPath();
        ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Celebratory golden halo after landing 1 or 6
      if (sim.landed && (sim.finalValue === 1 || sim.finalValue === 6)) {
        const postT = Math.min(1, (elapsed - sim.rollDur) / 0.35);
        const pCenter = projectPoint(pose.x, pose.y, 0.05, cxBoard, cyBoard, cell);
        const haloR = cell * (0.95 + Math.sin(postT * Math.PI) * 0.45);
        const hg = ctx.createRadialGradient(pCenter.x, pCenter.y, cell * 0.2, pCenter.x, pCenter.y, haloR);
        hg.addColorStop(0, 'rgba(254, 240, 138, 0.68)');
        hg.addColorStop(0.55, 'rgba(250, 204, 21, 0.32)');
        hg.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(pCenter.x, pCenter.y, haloR, 0, Math.PI * 2);
        ctx.fill();
      }

      // Dynamic ground shadow of the die
      const heightAboveTable = Math.max(0, pose.z - effR);
      const shadowShiftX = -pose.z * (LIGHT_DIR[0] / LIGHT_DIR[2]);
      const shadowShiftY = -pose.z * (LIGHT_DIR[1] / LIGHT_DIR[2]);
      const shadowPt = projectPoint(pose.x + shadowShiftX, pose.y + shadowShiftY, 0, cxBoard, cyBoard, cell);
      const shadowSpread = 1 + heightAboveTable * 0.22;
      const shadowAlpha = Math.max(0.11, 0.42 - heightAboveTable * 0.085);
      const shadowRad = effR * cell * 1.18 * shadowSpread;

      const sg = ctx.createRadialGradient(shadowPt.x, shadowPt.y, shadowRad * 0.18, shadowPt.x, shadowPt.y, shadowRad);
      sg.addColorStop(0, `rgba(10, 18, 36, ${shadowAlpha})`);
      sg.addColorStop(0.65, `rgba(10, 18, 36, ${shadowAlpha * 0.55})`);
      sg.addColorStop(1, 'rgba(10, 18, 36, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(shadowPt.x, shadowPt.y, shadowRad * 1.06, shadowRad * 0.94, 0, 0, Math.PI * 2);
      ctx.fill();

      // Backface cull & project visible chamfered facets
      const visibleFacets = [];
      for (let i = 0; i < GEOM_FACETS.length; i++) {
        const f = GEOM_FACETS[i];
        const wn = mat3MulVec(m, f.n);
        const wc = mat3MulVec(m, f.center);
        const fwx = pose.x + wc[0] * effR;
        const fwy = pose.y + wc[1] * effR;
        const fwz = pose.z + wc[2] * effR;

        const vx = -fwx;
        const vy = CAM_Y - fwy;
        const vz = CAM_Z - fwz;
        const vLen = Math.hypot(vx, vy, vz) || 1;
        const facing = (wn[0] * vx + wn[1] * vy + wn[2] * vz) / vLen;

        if (facing <= -0.02) continue;

        const pts = [];
        for (let k = 0; k < f.verts.length; k++) {
          const lv = f.verts[k];
          const wv = mat3MulVec(m, lv);
          pts.push(projectPoint(pose.x + wv[0] * effR, pose.y + wv[1] * effR, pose.z + wv[2] * effR, cxBoard, cyBoard, cell));
        }

        visibleFacets.push({ f, wn, facing, pts, depth: fwz, vx: vx / vLen, vy: vy / vLen, vz: vz / vLen });
      }

      visibleFacets.sort((a, b) => a.depth - b.depth);

      // Pass 1: Crisp outer ink rim
      const rimW = Math.max(3.6, effR * cell * 0.17);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(27, 34, 52, 0.92)';
      ctx.lineWidth = rimW;
      for (let i = 0; i < visibleFacets.length; i++) {
        const pts = visibleFacets[i].pts;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.stroke();
      }

      // Pass 2: Blinn-Phong lit ivory facets + recessed 3D pips
      for (let i = 0; i < visibleFacets.length; i++) {
        const item = visibleFacets[i];
        const { f, wn, pts, vx, vy, vz } = item;

        const ndl = Math.max(0, wn[0] * LIGHT_DIR[0] + wn[1] * LIGHT_DIR[1] + wn[2] * LIGHT_DIR[2]);
        const hx = LIGHT_DIR[0] + vx;
        const hy = LIGHT_DIR[1] + vy;
        const hz = LIGHT_DIR[2] + vz;
        const hLen = Math.hypot(hx, hy, hz) || 1;
        const ndh = Math.max(0, (wn[0] * hx + wn[1] * hy + wn[2] * hz) / hLen);
        const spec = Math.pow(ndh, f.kind === 'main' ? 28 : 16);

        const lit = 0.62 + ndl * 0.38;
        const specBoost = spec * (f.kind === 'main' ? 26 : 44);
        const rCol = Math.min(255, Math.round(252 * lit + specBoost));
        const gCol = Math.min(255, Math.round(248 * lit + specBoost));
        const bCol = Math.min(255, Math.round(238 * lit + specBoost * 0.92));
        const fillCol = `rgb(${rCol},${gCol},${bCol})`;

        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.fillStyle = fillCol;
        ctx.fill();
        ctx.strokeStyle = fillCol;
        ctx.lineWidth = 0.85;
        ctx.stroke();

        if (f.kind === 'main' && item.facing > 0.06) {
          const wu = mat3MulVec(m, f.u);
          const wv = mat3MulVec(m, f.v);
          const pips = FACE_PIPS[f.val] || FACE_PIPS[1];
          const isRed = f.val === 1 || f.val === 6;
          const isBigOne = f.val === 1;
          const pipRadLocal = (isBigOne ? 0.30 : 0.185) * CHAMFER;

          if (spec > 0.25) {
            ctx.fillStyle = `rgba(255, 255, 255, ${(spec * 0.16).toFixed(3)})`;
            ctx.fill();
          }

          for (let pIdx = 0; pIdx < pips.length; pIdx++) {
            const pu = pips[pIdx][0] * CHAMFER;
            const pv = pips[pIdx][1] * CHAMFER;

            const px = pose.x + (wn[0] * 1.004 + wu[0] * pu + wv[0] * pv) * effR;
            const py = pose.y + (wn[1] * 1.004 + wu[1] * pu + wv[1] * pv) * effR;
            const pz = pose.z + (wn[2] * 1.004 + wu[2] * pu + wv[2] * pv) * effR;

            const s0 = projectPoint(px, py, pz, cxBoard, cyBoard, cell);
            const su = projectPoint(px + wu[0] * pipRadLocal * effR, py + wu[1] * pipRadLocal * effR, pz + wu[2] * pipRadLocal * effR, cxBoard, cyBoard, cell);
            const sv = projectPoint(px + wv[0] * pipRadLocal * effR, py + wv[1] * pipRadLocal * effR, pz + wv[2] * pipRadLocal * effR, cxBoard, cyBoard, cell);

            ctx.save();
            ctx.transform(su.x - s0.x, su.y - s0.y, sv.x - s0.x, sv.y - s0.y, s0.x, s0.y);
            drawPipRecessed(ctx, isRed, isBigOne);
            ctx.restore();
          }
        }
      }

      // Gleam sweep across top face upon landing
      if (sim.landed) {
        const post = elapsed - sim.rollDur;
        if (post >= 0 && post < 0.32) {
          const gt = post / 0.32;
          const pCenter = projectPoint(pose.x, pose.y, pose.z + effR, cxBoard, cyBoard, cell);
          const halfPx = effR * cell * 0.9;
          ctx.save();
          ctx.globalAlpha = alpha * Math.sin(gt * Math.PI) * 0.55;
          ctx.translate(pCenter.x, pCenter.y);
          ctx.rotate(-0.55);
          const sweepX = (gt * 2 - 1) * halfPx * 1.35;
          const sheenG = ctx.createLinearGradient(sweepX - halfPx * 0.45, 0, sweepX + halfPx * 0.45, 0);
          sheenG.addColorStop(0, 'rgba(255,255,255,0)');
          sheenG.addColorStop(0.5, 'rgba(255,255,255,0.95)');
          sheenG.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = sheenG;
          ctx.fillRect(-halfPx * 0.85, -halfPx * 0.85, halfPx * 1.7, halfPx * 1.7);
          ctx.restore();
        }
      }

      ctx.restore();
    }

    // LAYER C: Expressive Hand drawn ABOVE the falling die (accurate Z occlusion!)
    if (handPose) {
      drawHandGraphic(ctx, handPose, sim.seatId, skinId, cxBoard, cyBoard, cell, false);
    }

    return true;
  }

  /* =====================================================================
     SYNCHRONIZED TRUE CSS 3D DOCK CUBE (GPU-COMPOSITED 6-FACE CUBE)
     ===================================================================== */
  const DOCK_PIP_GRID = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };

  let dockCubeEl = null;
  let dockShadowEl = null;

  function initDockCube(cubeEl, shadowEl) {
    dockCubeEl = cubeEl;
    dockShadowEl = shadowEl || null;
    if (!dockCubeEl) return;

    const faces = [1, 6, 2, 5, 3, 4];
    let html = '<div class="dice-cube-3d" id="diceCube3D">';
    // 3 internal solid ivory core planes seal rounded corner seams cleanly from any 3D angle
    html += '<div class="dice-core core-xy" aria-hidden="true"></div>';
    html += '<div class="dice-core core-xz" aria-hidden="true"></div>';
    html += '<div class="dice-core core-yz" aria-hidden="true"></div>';
    for (let fIdx = 0; fIdx < faces.length; fIdx++) {
      const val = faces[fIdx];
      const pips = DOCK_PIP_GRID[val];
      const isHot = val === 1 || val === 6;
      const isBigOne = val === 1;
      html += `<div class="dice-face face-${val}${isHot ? ' face-hot' : ''}">`;
      for (let i = 0; i < 9; i++) {
        const on = pips.includes(i);
        html += `<span class="pip3d${on ? ' on' : ''}${on && isHot ? ' hot' : ''}${on && isBigOne ? ' big-one' : ''}"></span>`;
      }
      html += '</div>';
    }
    html += '</div>';
    dockCubeEl.innerHTML = html;
  }

  function physMatToCssMatrix3d(m, tx = 0, ty = 0, tz = 0) {
    const c00 =  m[0], c01 = -m[1], c02 =  m[2];
    const c10 = -m[3], c11 =  m[4], c12 = -m[5];
    const c20 =  m[6], c21 = -m[7], c22 =  m[8];
    return `matrix3d(${c00.toFixed(4)},${c10.toFixed(4)},${c20.toFixed(4)},0,${c01.toFixed(4)},${c11.toFixed(4)},${c21.toFixed(4)},0,${c02.toFixed(4)},${c12.toFixed(4)},${c22.toFixed(4)},0,${tx.toFixed(1)},${ty.toFixed(1)},${tz.toFixed(1)},1)`;
  }

  const REST_TILT_Q = quatNormalize(
    quatMul(quatFromAxisAngle(1, 0, 0, 0.22), quatFromAxisAngle(0, 1, 0, -0.24))
  );

  function setDockCubeStatic(val, isHot = false) {
    if (!dockCubeEl) return;
    const inner = dockCubeEl.firstElementChild;
    if (!inner) return;
    const q = quatNormalize(quatMul(REST_TILT_Q, getRestingQuatForValue(val)));
    const m = quatToMat3(q);
    inner.style.transform = physMatToCssMatrix3d(m, 0, 0, 0);
    dockCubeEl.classList.remove('rolling');
    dockCubeEl.classList.toggle('hot-roll', isHot || val === 1 || val === 6);
    if (dockShadowEl) {
      dockShadowEl.style.transform = 'scale(1)';
      dockShadowEl.style.opacity = '0.42';
    }
  }

  function updateDockCubeFromSim(sim, now) {
    if (!dockCubeEl || !sim) return;
    const inner = dockCubeEl.firstElementChild;
    if (!inner) return;

    const elapsed = Math.max(0, (now - sim.startTime) / 1000);

    // Pre-release: rattle enthusiastically in sync with the hand shaking!
    if (elapsed < sim.releaseTime) {
      const f0 = sim.frames[0];
      const span = Math.max(0.01, sim.releaseTime - sim.reachEnd);
      const st = Math.max(0, (elapsed - sim.reachEnd) / span);
      const shaking = elapsed >= sim.reachEnd;
      const osc = shaking ? Math.sin(st * Math.PI * 7) : 0;
      const qRattle = shaking
        ? quatNormalize(quatMul(quatFromAxisAngle(0.4, 0.3, 0.85, osc * 0.65), f0.q))
        : f0.q;
      const m = quatToMat3(qRattle);
      const liftY = -10 - Math.abs(osc) * 7;
      const shiftX = osc * 7;
      inner.style.transform = physMatToCssMatrix3d(m, shiftX, liftY, 8);
      dockCubeEl.classList.add('rolling');
      dockCubeEl.classList.remove('hot-roll');
      if (dockShadowEl) {
        dockShadowEl.style.transform = `translateX(${(shiftX * 0.6).toFixed(1)}px) scale(0.76)`;
        dockShadowEl.style.opacity = '0.24';
      }
      return;
    }

    // Post-release: tumble & bounce in 1-to-1 lockstep with the 3D board die!
    const physElapsed = Math.min(elapsed - sim.releaseTime, sim.physDur);
    const pose = sampleSimFrame(sim, physElapsed);
    const lift = Math.max(0, pose.z - sim.R);

    let displayQ = pose.q;
    const targetRestQ = quatNormalize(quatMul(REST_TILT_Q, sim.dockRestQ));
    const alignStart = Math.max(sim.releaseTime, sim.rollDur - 0.18);
    if (elapsed > alignStart) {
      const bt = Math.min(1, (elapsed - alignStart) / 0.22);
      const ease = 1 - Math.pow(1 - bt, 3);
      displayQ = quatSlerp(pose.q, targetRestQ, ease);
    }

    const m = quatToMat3(displayQ);
    const bounceY = -Math.min(24, lift * 7.2);
    const bounceZ = Math.min(18, lift * 5.2);
    inner.style.transform = physMatToCssMatrix3d(m, 0, bounceY, bounceZ);

    const rollingNow = elapsed < sim.rollDur;
    dockCubeEl.classList.toggle('rolling', rollingNow);
    dockCubeEl.classList.toggle('hot-roll', !rollingNow && (sim.finalValue === 1 || sim.finalValue === 6));

    if (dockShadowEl) {
      const shScale = Math.max(0.62, 1 - lift * 0.085);
      const shOp = Math.max(0.14, 0.44 - lift * 0.075);
      dockShadowEl.style.transform = `scale(${shScale.toFixed(3)})`;
      dockShadowEl.style.opacity = shOp.toFixed(3);
    }
  }

  return {
    createRollSimulation,
    createLiveShakeSession,
    feedLiveShakePointer,
    updateLiveShakeSession,
    buildThrowParamsFromShake,
    renderLiveShakeOnCanvas,
    updateDockCubeFromLiveShake,
    renderDieOnCanvas,
    initDockCube,
    setDockCubeStatic,
    updateDockCubeFromSim
  };
})();
