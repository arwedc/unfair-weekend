/** Einfache Flächen für Häuser, Räume und Möbel. `y` ist die Unterkante, oben ist negativ. */

export const box = (x, y, width, height) =>
  `M${x} ${y}L${x + width} ${y}L${x + width} ${y - height}L${x} ${y - height}Z`;

/** Rechteck in Gegenrichtung: stanzt ein Loch in die Fläche davor im selben Pfad. */
export const hole = (x, y, width, height) =>
  `M${x} ${y}L${x} ${y - height}L${x + width} ${y - height}L${x + width} ${y}Z`;

/** Kasten mit runden Ecken oben. */
export const loaf = (x, y, width, height, r) => {
  const [right, top, soft] = [x + width, y - height, r * 0.45];
  return (
    `M${x} ${y}L${x} ${top + r}C${x} ${top + soft} ${x + soft} ${top} ${x + r} ${top}` +
    `L${right - r} ${top}C${right - soft} ${top} ${right} ${top + soft} ${right} ${top + r}` +
    `L${right} ${y}Z`
  );
};

/** Ring, z. B. ein Reifen. */
export const ring = (cx, cy, r, width) => {
  const round = (radius, turn) => {
    const k = radius * 0.5523;
    const [up, down] = [cy - radius * turn, cy + radius * turn];
    return (
      `M${cx - radius} ${cy}C${cx - radius} ${cy - k * turn} ${cx - k} ${up} ${cx} ${up}` +
      `C${cx + k} ${up} ${cx + radius} ${cy - k * turn} ${cx + radius} ${cy}` +
      `C${cx + radius} ${cy + k * turn} ${cx + k} ${down} ${cx} ${down}` +
      `C${cx - k} ${down} ${cx - radius} ${cy + k * turn} ${cx - radius} ${cy}Z`
    );
  };
  return round(r, 1) + round(r - width, -1);
};
