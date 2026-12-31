// Map the density of the original two inks separately from its achromatic paper.
import sharp from "sharp";
const {
  data,
  info: { width, height },
} = await sharp("art/raven.webp").raw().toBuffer({ resolveWithObject: true });
for (const [name, ramp] of Object.entries({
  blue: [
    [2, 3, 5],
    [3, 20, 38],
    [5, 65, 166],
    [7, 108, 226],
    [0, 157, 255],
    [69, 200, 255],
    [197, 243, 255],
    [255, 255, 255],
  ],
  crimson: [
    [3, 2, 4],
    [44, 3, 13],
    [148, 2, 24],
    [229, 8, 40],
    [255, 46, 52],
    [255, 97, 72],
    [255, 205, 177],
    [255, 255, 249],
  ],
})) {
  const out = Buffer.alloc(data.length);
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = data.subarray(i, i + 3);
    const v = Math.min(
      6.999,
      Math.max(0, b - 5) * 0.0136 + g * 0.009 + r * 0.0052,
    );
    const neutral =
      Math.min(1, Math.max(0, 1 - (b - r) / 32)) * Math.min(1, g / 170);
    for (let c = 0; c < 3; c++) {
      const k = Math.floor(v),
        color = ramp[k][c] + (v - k) * (ramp[k + 1][c] - ramp[k][c]);
      out[i + c] = Math.round(color * (1 - neutral) + g * neutral);
    }
  }
  const plate = sharp(out, { raw: { width, height, channels: 3 } });
  await plate
    .clone()
    .webp({ quality: 95, smartSubsample: true })
    .toFile("public/press/" + name + ".webp");
  // Two primary tips and the peripheral speed lines, cut in source coordinates.
  for (const [key, left, top, w, h] of [
    ["pinion", 394, 36, 326, 212],
    ["tip", 466, 192, 266, 100],
    ["streak", 1370, 216, 404, 55],
  ]) {
    await plate
      .clone()
      .extract({ left, top, width: w, height: h })
      .webp({ lossless: true })
      .toFile("public/press/" + name + key + ".webp");
  }
}
