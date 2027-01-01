import { geodesics } from "../horizon/orbits";
import { plane, unpack } from "../horizon/thread";

let gas, gasWidth, sky, sw, sh, table, model, generation;
self.onmessage = ({ data }) => {
  if (data.gas) {
    gasWidth = data.gas.width;
    sw = data.sky.width;
    sh = data.sky.height;
    gas = unpack(data.gas);
    sky = unpack(data.sky);
    data.gas.close();
    data.sky.close();
    table = geodesics();
    return;
  }
  const { w, h, radius, tilt, ticket, state } = data;
  if (generation !== ticket) {
    model = plane(
      w,
      h,
      w * radius,
      tilt,
      gas,
      sky,
      sw,
      sh,
      table,
      undefined,
      gasWidth,
    );
    model.integrate(0, h);
    generation = ticket;
  }
  const buffer =
    data.buffer?.byteLength === w * h * 4
      ? data.buffer
      : new ArrayBuffer(w * h * 4);
  model.draw(state, new Uint32Array(buffer));
  self.postMessage({ ticket, w, h, buffer }, [buffer]);
};
