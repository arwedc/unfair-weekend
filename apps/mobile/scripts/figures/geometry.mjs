/**
 * Kleine Geometrie-Werkstatt für die Figuren: Gliedmaßen aus Gelenkpunkten, weiche Formen
 * aus Punkten und gemeinsame Umrisse. Alle Pfade nutzen nur die absoluten Befehle M L C Z.
 */

const fmt = (n) => {
  const value = Math.round(n * 10) / 10;
  return Object.is(value, -0) ? '0' : String(value);
};
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];
const mul = (a, k) => [a[0] * k, a[1] * k];
const len = (a) => Math.hypot(a[0], a[1]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l];
};
const lerp = (a, b, t) => a + (b - a) * t;
export const lerpPoint = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];

/**
 * Punktlisten stehen kurz als Text: „x y, x y c, …“ (`c` = harte Ecke statt weicher Kurve).
 * Berechnete Punkte gehen weiter als Liste `[[x, y], …]`.
 */
export function toPoints(input) {
  if (typeof input !== 'string') return input;
  return input.split(',').map((point) => {
    const [x, y, corner] = point.trim().split(/\s+/);
    return corner ? [Number(x), Number(y), corner] : [Number(x), Number(y)];
  });
}

/** Mittellinie eines Glieds: gerundete Knicke, dazu der Fortschritt `u` (0 bis Gelenke − 1). */
function centerline(points, bend, step = 9) {
  const out = [];
  const push = (p, u) => {
    const last = out[out.length - 1];
    if (!last || len(sub(last.p, p)) > 0.6) out.push({ p, u });
  };
  push(points[0], 0);
  for (let i = 1; i < points.length; i++) {
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const la = len(sub(b, a));
    const wanted = Array.isArray(bend) ? bend[i - 1] : bend;
    const r = c ? Math.min(wanted, la * 0.48, len(sub(c, b)) * 0.48) : 0;
    const start = out[out.length - 1];
    const end = c ? add(b, mul(norm(sub(a, b)), r)) : b;
    const straight = Math.max(1, Math.round(len(sub(end, start.p)) / (step * 3)));
    const u0 = start.u;
    const u1 = c ? i - (r / la) * 0.5 : i;
    for (let j = 1; j <= straight; j++) {
      push(lerpPoint(start.p, end, j / straight), lerp(u0, u1, j / straight));
    }
    if (c && r > 0) {
      const exit = add(b, mul(norm(sub(c, b)), r));
      const steps = Math.max(3, Math.round(r / (step * 0.7)));
      const u2 = i + (r / len(sub(c, b))) * 0.5;
      for (let j = 1; j <= steps; j++) {
        const t = j / steps;
        const q = add(add(mul(end, (1 - t) ** 2), mul(b, 2 * t * (1 - t))), mul(exit, t * t));
        push(q, lerp(u1, u2, t));
      }
    }
  }
  return out;
}

function widthAt(widths, u) {
  const i = Math.min(Math.floor(u), widths.length - 2);
  const t = Math.min(1, Math.max(0, u - i));
  return lerp(widths[i], widths[i + 1], t * t * (3 - 2 * t) * 0.5 + t * 0.5);
}

const curveTo = (c1, c2, p) => `C${[c1, c2, p].flat().map(fmt).join(' ')}`;
const lineTo = (p) => `L${p.map(fmt).join(' ')}`;

/** Weiche Kurve (Catmull-Rom) durch eine offene Punktfolge. */
function smooth(points, k = 1 / 6) {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i];
    const p2 = points[i + 1];
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;
    d += curveTo(add(p1, mul(sub(p2, p0), k)), sub(p2, mul(sub(p3, p1), k)), p2);
  }
  return d;
}

/**
 * Verjüngtes Glied (Arm, Bein, Ärmel, Stiel).
 * `widths` sind die halben Breiten je Gelenk, `bend` rundet die Knicke,
 * `start`/`end`: „round“ für runde Enden, sonst gerade abgeschnitten.
 */
export function limb(input, widths, { bend = 16, start = 'flat', end = 'flat' } = {}) {
  const line = centerline(toPoints(input), bend);
  const left = [];
  const right = [];
  line.forEach(({ p, u }, i) => {
    const t = norm(sub(line[i + 1]?.p ?? p, line[i - 1]?.p ?? p));
    const normal = [-t[1], t[0]];
    const w = widthAt(widths, u);
    left.push(add(p, mul(normal, w)));
    right.push(sub(p, mul(normal, w)));
  });
  const n = line.length - 1;
  const cap = (from, to, dir, kind) => {
    if (kind !== 'round') return lineTo(to);
    const h = (len(sub(to, from)) / 2) * 1.33;
    return curveTo(add(from, mul(dir, h)), add(to, mul(dir, h)), to);
  };
  const forward = norm(sub(line[n].p, line[n - 1].p));
  const backward = norm(sub(line[0].p, line[1].p));
  return (
    `M${left[0].map(fmt).join(' ')}` +
    smooth(left) +
    cap(left[n], right[n], forward, end) +
    smooth([...right].reverse()) +
    (start === 'round' ? cap(right[0], left[0], backward, 'round') : '') +
    'Z'
  );
}

/** Weiche geschlossene Form durch die Punkte, Ecken mit `c` bleiben hart. */
export function shape(input, k = 1 / 6) {
  const points = toPoints(input);
  const n = points.length;
  let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const end = [p2[0], p2[1]];
    if (p1[2] && p2[2]) {
      d += lineTo(end);
      continue;
    }
    const c1 = p1[2] ? lerpPoint(p1, p2, 0.33) : add(p1, mul(sub(p2, p0), k));
    const c2 = p2[2] ? lerpPoint(p2, p1, 0.33) : sub(p2, mul(sub(p3, p1), k));
    d += curveTo(c1, c2, end);
  }
  return `${d}Z`;
}

/** Kreis oder Ellipse, `rotate` in Grad. */
export function circle(cx, cy, rx, ry = rx, rotate = 0) {
  const k = 0.5523;
  const d =
    `M${-rx} 0C${-rx} ${-ry * k} ${-rx * k} ${-ry} 0 ${-ry}` +
    `C${rx * k} ${-ry} ${rx} ${-ry * k} ${rx} 0` +
    `C${rx} ${ry * k} ${rx * k} ${ry} 0 ${ry}` +
    `C${-rx * k} ${ry} ${-rx} ${ry * k} ${-rx} 0Z`;
  return place(d, { x: cx, y: cy, rotate });
}

/** Zerlegt einen Pfad in Befehle mit Zahlen. */
function parse(d) {
  return [...d.matchAll(/([MLCZ])([^MLCZ]*)/g)].map(([, command, args]) => [
    command,
    (args.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number),
  ]);
}

/** Verschiebt, dreht, skaliert und spiegelt einen Pfad (in dieser Reihenfolge rückwärts). */
export function place(
  d,
  { x = 0, y = 0, rotate = 0, scale = 1, scaleX = scale, scaleY = scale, flip = false } = {},
) {
  const angle = (rotate * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const kx = flip ? -scaleX : scaleX;
  return parse(d)
    .map(([command, values]) => {
      const out = [];
      for (let i = 0; i < values.length; i += 2) {
        const px = values[i] * kx;
        const py = values[i + 1] * scaleY;
        out.push(fmt(px * cos - py * sin + x), fmt(px * sin + py * cos + y));
      }
      return command + out.join(' ');
    })
    .join('');
}

/** Teilpfade mit Eckpunkten, um ihre Drehrichtung zu bestimmen. */
function subpaths(d) {
  const out = [];
  for (const [command, values] of parse(d)) {
    if (command === 'M') out.push({ commands: [], polygon: [] });
    const current = out[out.length - 1];
    current.commands.push([command, values]);
    for (let i = 0; i < values.length; i += 2) current.polygon.push([values[i], values[i + 1]]);
  }
  return out;
}

function signedArea(polygon) {
  return (
    polygon.reduce((sum, a, i) => {
      const b = polygon[(i + 1) % polygon.length];
      return sum + a[0] * b[1] - b[0] * a[1];
    }, 0) / 2
  );
}

/** Teilpfad rückwärts, damit alle Flächen gleich herum laufen. */
function reversed(commands) {
  const segments = [];
  let from = null;
  for (const [command, values] of commands) {
    if (command === 'M') from = values;
    else if (command !== 'Z') {
      segments.push({ command, from, values });
      from = values.slice(-2);
    }
  }
  let d = `M${from.map(fmt).join(' ')}`;
  for (const { command, from: end, values } of segments.reverse()) {
    d +=
      command === 'L' ? lineTo(end) : curveTo([values[2], values[3]], [values[0], values[1]], end);
  }
  return `${d}Z`;
}

/**
 * Mehrere Flächen als ein Pfad, alle mit derselben Drehrichtung. So bleibt beim Füllen
 * („nonzero“) kein Loch, wo sich Teile überlappen. Damit entsteht der versetzte Schatten.
 */
export function union(paths) {
  return paths
    .flatMap(subpaths)
    .map(({ commands, polygon }) =>
      signedArea(polygon) >= 0
        ? commands.map(([command, values]) => command + values.map(fmt).join(' ')).join('')
        : reversed(commands),
    )
    .join('');
}

/** Teilpfade als Vieleck mit genug Punkten, um sie danach zu verzerren oder zu beschneiden. */
function polygons(d, steps) {
  const out = [];
  let from = null;
  for (const [command, values] of parse(d)) {
    if (command === 'M') {
      from = values;
      out.push([from]);
    } else if (command === 'L') {
      from = values;
      out.at(-1).push(from);
    } else if (command === 'C') {
      const [a, b, c, end] = [from, values.slice(0, 2), values.slice(2, 4), values.slice(4)];
      for (let i = 1; i <= steps; i++) {
        const t = i / steps;
        const [ab, bc, cd] = [lerpPoint(a, b, t), lerpPoint(b, c, t), lerpPoint(c, end, t)];
        out.at(-1).push(lerpPoint(lerpPoint(ab, bc, t), lerpPoint(bc, cd, t), t));
      }
      from = end;
    }
  }
  return out;
}

/** Schneidet ein Vieleck an einer Geraden ab: Es bleibt, wo `side` positiv ist. */
function cut(polygon, side) {
  return polygon.flatMap((b, i) => {
    const a = polygon.at(i - 1);
    const [sa, sb] = [side(a), side(b)];
    const crossing = sa > 0 !== sb > 0 ? [lerpPoint(a, b, sa / (sa - sb))] : [];
    return sb > 0 ? [...crossing, b] : crossing;
  });
}

/** Lässt Punkte weg, die praktisch auf der Linie zwischen ihren Nachbarn liegen. */
function thin(polygon, tolerance = 0.2) {
  const out = [polygon[0]];
  polygon.slice(1, -1).forEach((point, i) => {
    const [from, to] = [out.at(-1), polygon[i + 2]];
    const along = norm(sub(to, from));
    const off = sub(point, from);
    if (Math.abs(off[0] * along[1] - off[1] * along[0]) > tolerance) out.push(point);
  });
  return [...out, polygon.at(-1)];
}

/**
 * Legt eine Zeichnung als Boden hin: nach hinten gekippt um `angle` Grad, aus `distance` gesehen.
 * `from` ist der Punkt der Zeichnung, der danach bei `to` liegt. Abgeschnitten wird bei `near`
 * (so weit reicht der Boden nach vorn, in der Zeichnung gemessen) und links und rechts am Rahmen.
 */
export function layDown(d, { from, to, scale, angle, distance, near, left, right }) {
  const tilt = (angle * Math.PI) / 180;
  return polygons(d, 4)
    .map((polygon) => {
      const flat = cut(polygon, ([, y]) => near - y).map(([x, y]) => {
        const dy = (y - from[1]) * scale;
        const size = 1 / (1 - (dy * Math.sin(tilt)) / distance);
        return [to[0] + (x - from[0]) * scale * size, to[1] + dy * Math.cos(tilt) * size];
      });
      return cut(
        cut(flat, ([x]) => x - left),
        ([x]) => right - x,
      );
    })
    .filter((polygon) => polygon.length > 2)
    .map(
      (polygon) =>
        `M${thin(polygon)
          .map((point) => point.map(fmt).join(' '))
          .join('L')}Z`,
    )
    .join('');
}
