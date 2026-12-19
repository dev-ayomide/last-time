// The figure: every report is one dot, placed on the part of the body that was hurt.
import { ZONES } from '../shared/zones.js';
// Tapered capsules [x1,y1,r1,x2,y2,r2], drawn facing us. Limbs are given for one side and mirrored.
const MID = {
  head: [[0, 52, 35, 0, 66, 34]],
  face: [[0, 78, 25, 0, 92, 19]],
  neck: [[0, 116, 15, 0, 136, 18]],
  chest: [
    [-30, 190, 38, 30, 190, 38],
    [-24, 238, 36, 24, 238, 36],
  ],
  back: [[0, 160, 13, 0, 322, 15]],
  abdomen: [[-18, 292, 37, 18, 292, 37]],
  pelvis: [[-28, 346, 39, 28, 346, 39]],
};
const SIDE = {
  shoulder: [[40, 164, 23, 72, 174, 23]],
  upperarm: [[80, 190, 21, 101, 262, 17]],
  elbow: [[104, 272, 17, 107, 284, 17]],
  forearm: [[110, 298, 17, 129, 362, 12]],
  wrist: [[131, 374, 11, 134, 386, 11]],
  hand: [[138, 406, 18, 141, 422, 18]],
  finger: [
    [123, 408, 7, 103, 432, 6],
    [129, 436, 6.5, 121, 478, 5],
    [139, 440, 6.5, 137, 488, 5],
    [149, 438, 6.5, 154, 482, 5],
    [157, 430, 6, 170, 464, 4.5],
  ],
  thigh: [[34, 386, 34, 41, 486, 26]],
  knee: [[42, 508, 24, 42, 524, 23]],
  shin: [[43, 544, 24, 43, 636, 15]],
  ankle: [[43, 654, 14, 43, 668, 14]],
  foot: [[45, 686, 15, 54, 702, 14]],
  toe: [[46, 716, 6, 70, 718, 6]],
};
SIDE.arm = [...SIDE.upperarm, ...SIDE.forearm];
SIDE.leg = [...SIDE.thigh, ...SIDE.shin];
const ANY = [
  ...['head', 'chest', 'abdomen', 'pelvis'].flatMap((z) => MID[z]),
  ...['shoulder', 'arm', 'thigh', 'shin'].flatMap((z) => SIDE[z]),
];
export const BOX = { x: -215, y: 4, w: 430, h: 740 };
const rnd = (i, k) => {
  let x = Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(k + 7, 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};
const area = (c) => Math.hypot(c[3] - c[0], c[4] - c[1]) * (c[2] + c[5]) + Math.PI * c[2] * c[5];
const pick = (list, u) => {
  const a = list.map(area);
  let t = u * a.reduce((x, y) => x + y, 0);
  for (let k = 0; k < list.length; k++) if ((t -= a[k]) <= 0) return list[k];
  return list[0];
};
/** A stable position for report i. side: the person's own left is on our right. */
export function place(i, zone, side, spread = 1) {
  const z = ZONES[zone];
  const mid = MID[z];
  const c = pick(z === 'whole' ? ANY : mid || SIDE[z], rnd(i, 1));
  const L = Math.hypot(c[3] - c[0], c[4] - c[1]);
  const cap = L / (L + c[2] + c[5]);
  const u = rnd(i, 2);
  let x, y;
  const ang = rnd(i, 3) * Math.PI * 2;
  const r0 = Math.sqrt(rnd(i, 4));
  const t = Math.min(1, Math.max(0, (u - (1 - cap) / 2) / cap));
  const r = (c[2] + (c[5] - c[2]) * t) * r0 * spread;
  x = c[0] + (c[3] - c[0]) * t + Math.cos(ang) * r;
  y = c[1] + (c[4] - c[1]) * t + Math.sin(ang) * r;
  if (!mid && z !== 'whole') {
    const left = side === 1 || (side === 0 && rnd(i, 5) < 0.5);
    if (!left) x = -x;
  } else if (z === 'whole' && c[0] > 30 && rnd(i, 5) < 0.5) x = -x;
  return [x, y];
}
export function field(dots, n) {
  const pos = new Float32Array(n * 2); // Fingers take nearly a third of all reports, so their dots are allowed to burst out of the hand.
  for (let i = 0; i < n; i++) {
    const z = dots[i] & 31;
    const crowd =
      ZONES[z] === 'finger' ? 1 + 2.6 * Math.pow(rnd(i, 6), 5) : 1 + 0.25 * Math.pow(rnd(i, 6), 6);
    const [x, y] = place(i, z, dots[i] >> 5, crowd);
    pos[2 * i] = x;
    pos[2 * i + 1] = y;
  }
  return pos;
}
/** Push highlighted dots apart so each person can be seen and touched. */
export function settle(pts, r) {
  const home = pts.map((p) => [p.x, p.y]);
  const min = r * 2 + 1.2;
  for (let k = 0; k < 90; k++) {
    for (let a = 0; a < pts.length; a++)
      for (let b = a + 1; b < pts.length; b++) {
        let dx = pts[b].x - pts[a].x,
          dy = pts[b].y - pts[a].y;
        let d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 0.01) {
          dx = (a % 3) - 1 || 0.5;
          dy = (b % 3) - 1 || 0.5;
          d = 1;
        }
        const m = (min - d) / 2 / d;
        pts[a].x -= dx * m;
        pts[a].y -= dy * m;
        pts[b].x += dx * m;
        pts[b].y += dy * m;
      }
    if (k < 70)
      pts.forEach((p, j) => {
        p.x += (home[j][0] - p.x) * 0.03;
        p.y += (home[j][1] - p.y) * 0.03;
      });
  }
  for (const p of pts) {
    p.x = Math.max(BOX.x + r, Math.min(BOX.x + BOX.w - r, p.x));
    p.y = Math.max(BOX.y + r, Math.min(BOX.y + BOX.h - r, p.y));
  }
  return pts;
}
const VS =
  'attribute vec2 p;attribute vec2 q;uniform float t,s;uniform vec4 b;uniform vec2 f;void main(){float d=clamp(t*1.6-fract(q.x*7.3)*.6,0.,1.);d=1.-pow(1.-d,3.);vec2 w=mix(q,p,d);vec2 c=((w-b.xy)/b.zw*2.-1.)*f;gl_Position=vec4(c.x,-c.y,0.,1.);gl_PointSize=s;}';
const FS =
  'precision mediump float;uniform float a;void main(){vec2 d=gl_PointCoord-.5;if(dot(d,d)>.25)discard;gl_FragColor=vec4(vec3(.07)*a,a);}';
export class Figure {
  constructor(root, { onPick, small }) {
    this.root = root;
    this.small = small;
    this.onPick = onPick;
    this.base = document.createElement('canvas');
    this.top = document.createElement('canvas');
    root.append(this.base, this.top);
    this.people = [];
    this.active = -1;
    this.alpha = 0.5;
    this.goal = 0.5;
    this.t = 0;
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.top.addEventListener('pointermove', (e) => {
      const k = this.hit(e);
      this.top.style.cursor = k >= 0 ? 'pointer' : 'default';
    });
    this.top.addEventListener('click', (e) => {
      const k = this.hit(e);
      if (k >= 0) onPick(k);
    });
    new ResizeObserver(() => this.size()).observe(root);
  }
  setField(dots, n) {
    this.n = n;
    this.pos = field(dots, n);
    const gl = (this.gl = this.base.getContext('webgl', {
      premultipliedAlpha: true,
      antialias: false,
      preserveDrawingBuffer: true,
    }));
    if (gl) {
      const mk = (k, s) => {
        const h = gl.createShader(k);
        gl.shaderSource(h, s);
        gl.compileShader(h);
        return h;
      };
      const g = (this.prog = gl.createProgram());
      gl.attachShader(g, mk(gl.VERTEX_SHADER, VS));
      gl.attachShader(g, mk(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(g);
      gl.useProgram(g);
      const from = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        from[2 * i] = BOX.x + (rnd(i, 8) * 1.6 - 0.3) * BOX.w;
        from[2 * i + 1] = BOX.y + rnd(i, 9) * BOX.h;
      }
      for (const [name, data] of [
        ['p', this.pos],
        ['q', from],
      ]) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        const a = gl.getAttribLocation(g, name);
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      }
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (this.calm) this.t = 1;
    this.size();
    this.run();
  }
  size() {
    const d = Math.min(2, devicePixelRatio || 1),
      w = this.root.clientWidth,
      h = this.root.clientHeight;
    if (!w || !h) return;
    this.d = d;
    this.w = w;
    this.h = h;
    for (const c of [this.base, this.top]) {
      c.width = w * d;
      c.height = h * d;
    }
    this.k = Math.min(w / BOX.w, h / BOX.h);
    this.layout();
    this.draw();
  }
  xy(p) {
    return [(p.x - BOX.x - BOX.w / 2) * this.k + this.w / 2, (p.y - BOX.y - BOX.h / 2) * this.k + this.h / 2];
  }
  layout() {
    const n = this.people.length;
    this.r = n > 150 ? 4.2 : n > 70 ? 5.2 : n > 25 ? 6.6 : 8.5;
    if (n)
      this.pts = settle(
        this.people.map((p) => {
          const [x, y] = place(
            p.i,
            ZONES.indexOf(p.zone),
            p.side === 'left' ? 1 : p.side === 'right' ? 2 : 0,
          );
          return { x, y };
        }),
        this.r,
      );
    else this.pts = [];
  }
  show(people) {
    this.people = people;
    this.active = people.length ? 0 : -1;
    this.goal = people.length ? 0.1 : 0.5;
    this.grow = this.calm ? 1 : 0;
    this.layout();
    this.run();
  }
  focus(k) {
    this.active = k;
    this.draw();
  }
  hit(e) {
    const b = this.top.getBoundingClientRect();
    const x = e.clientX - b.left,
      y = e.clientY - b.top;
    let best = -1,
      d = Math.max(12, this.r * this.k + 5);
    this.pts?.forEach((p, i) => {
      const [a, c] = this.xy(p);
      const q = Math.hypot(a - x, c - y);
      if (q < d) {
        d = q;
        best = i;
      }
    });
    return best;
  }
  run() {
    if (this.going) return;
    this.going = true;
    let last = performance.now();
    const step = (now) => {
      const dt = Math.max(0, (now - last) / 1000);
      last = now;
      this.t = Math.min(1, this.t + dt / 1.9);
      this.alpha += (this.goal - this.alpha) * (this.calm ? 1 : Math.min(1, dt * 7));
      this.grow = Math.min(1, (this.grow ?? 1) + dt * 1.7);
      this.draw();
      if (this.t < 1 || Math.abs(this.alpha - this.goal) > 0.004 || this.grow < 1)
        requestAnimationFrame(step);
      else this.going = false;
    };
    requestAnimationFrame(step);
  }
  draw() {
    if (!this.w) return;
    const gl = this.gl;
    if (gl) {
      gl.viewport(0, 0, this.base.width, this.base.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const u = (x) => gl.getUniformLocation(this.prog, x);
      gl.uniform1f(u('t'), this.t);
      gl.uniform1f(u('s'), Math.max(1.4, this.k * 1.35 * this.d));
      gl.uniform1f(u('a'), this.alpha);
      gl.uniform4f(u('b'), BOX.x, BOX.y, BOX.w, BOX.h);
      gl.uniform2f(u('f'), (BOX.w * this.k) / this.w, (BOX.h * this.k) / this.h);
      gl.drawArrays(gl.POINTS, 0, this.n);
    }
    const c = this.top.getContext('2d');
    c.setTransform(this.d, 0, 0, this.d, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    if (!gl && this.pos) {
      c.fillStyle = `rgba(18,18,18,${this.alpha})`;
      for (let i = 0; i < this.n; i += 4) {
        const [x, y] = this.xy({ x: this.pos[2 * i], y: this.pos[2 * i + 1] });
        c.fillRect(x, y, 1.2, 1.2);
      }
    }
    const g = this.grow ?? 1;
    const order = this.pts?.map((_, i) => i) || [];
    if (this.active >= 0) order.push(...order.splice(this.active, 1));
    for (const i of order) {
      const [x, y] = this.xy(this.pts[i]);
      const e = Math.min(1, Math.max(0, g * 1.7 - (i / order.length) * 0.7));
      const on = i === this.active;
      const r = this.r * this.k * (1 - Math.pow(1 - e, 3)) * (on ? 1.75 : 1);
      if (r <= 0) continue;
      c.beginPath();
      c.arc(x, y, r, 0, 7);
      c.fillStyle = on ? '#C8102E' : '#121212';
      c.fill();
      if (on) {
        c.lineWidth = 2.5;
        c.strokeStyle = '#fff';
        c.stroke();
      }
    }
  }
}
