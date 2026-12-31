const inks = [
  [
    "020305",
    "021321",
    "00466b",
    "008abf",
    "00d9ff",
    "54faff",
    "b5f6ff",
    "ecffff",
  ],
  [
    "020305",
    "210711",
    "620521",
    "c61029",
    "ff3921",
    "ff8050",
    "ffceb0",
    "fff5ed",
  ],
].map((row) =>
  row.map((hex) => hex.match(/../g).map((part) => parseInt(part, 16))),
);
export function palette(density, ink) {
  const t = 7 * (1 - Math.exp(-density * 1.58)),
    a = Math.min(Math.floor(t), 6);
  return inks[ink][a].map((v, i) =>
    Math.round(v + (inks[ink][a + 1][i] - v) * (t - a)),
  );
}
