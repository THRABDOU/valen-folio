import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { mount } from "../horizon/study";
import gas from "../horizon/gas.webp";
import sky from "../horizon/sky.webp";
import mobileGas from "../horizon/gas-mobile.webp";
import mobileSky from "../horizon/sky-mobile.webp";
import plate from "../horizon/azure.webp";
import lettering from "./ike.svg?inline";
import DiskWorker from "./disk.worker.js?worker&inline";
import "./cover.css";
export default function Cover({
  cover,
  meta: m,
  count,
  selected,
  moving,
  onMotion,
  viewing,
}) {
  const ref = useRef(),
    [red, shift] = useState(m.startInk === "red");
  useEffect(() => {
    const el = ref.current;
    shift(m.startInk === "red");
    if (m.cover) {
      const reduced = matchMedia("(prefers-reduced-motion: reduce)");
      const sync = () => onMotion(m.motion !== "pause" && !reduced.matches);
      sync();
      reduced.addEventListener("change", sync);
      return () => reduced.removeEventListener("change", sync);
    }
    // Pick one pair per mount so rotating a phone never downloads a second set.
    const compact =
      import.meta.env.MODE !== "portable" &&
      (matchMedia(
        "(max-width: 700px), (pointer: coarse) and (max-height: 600px)",
      ).matches ||
        navigator.connection?.saveData);
    return mount(el, {
      DiskWorker,
      gas: compact ? mobileGas : gas,
      sky: compact ? mobileSky : sky,
      paused: m.motion === "pause",
      speed: m.speed ?? 1,
      red: m.startInk === "red",
      onMotion,
      onInk: (v) => shift(!!v),
    });
  }, [m.cover, m.startInk, m.motion, m.speed, onMotion]);
  useEffect(() => {
    ref.current.dispatchEvent(new CustomEvent("suspend", { detail: viewing }));
  }, [viewing, m.cover, m.startInk, m.motion, m.speed]);
  const name = m.name.toUpperCase(),
    note =
      m.heroNote === "Graphic designer"
        ? "Graphic Designer"
        : m.heroNote || "Graphic Designer";
  return (
    <section
      ref={ref}
      id="cover"
      style={{
        "--accent": red ? "#ff8050" : "#54e4ff",
        "--filter": (red ? m.redHue : m.blueHue)
          ? `hue-rotate(${red ? m.redHue : m.blueHue}deg)`
          : "none",
        "--size": (m.heroScale || 100) / 100,
      }}
    >
      {m.cover ? (
        <img
          className="personal"
          src={cover}
          alt=""
          style={{
            "--wide": (m.desktopX ?? 50) + "% " + (m.desktopY ?? 50) + "%",
            "--tall": (m.phoneX ?? 50) + "% " + (m.phoneY ?? 50) + "%",
          }}
        />
      ) : (
        <button id="hole" aria-label="Trigger a flare in the accretion disk">
          <img className="field" src={plate} alt="" fetchPriority="high" />
          <canvas id="plasma" hidden />
          <canvas id="threads" hidden />
        </button>
      )}
      <header>
        <a className="brand" href="#cover" aria-label={name + " — " + note}>
          <img src="/press/iris.svg" width="48" height="48" alt="" />
        </a>
        <nav>
          {selected && <a href="#prints">Work</a>}
          <a href="#archive">
            Index<sup>{count}</sup>
          </a>
          {m.instagramUrl && (
            <a href={m.instagramUrl} target="_blank" rel="noreferrer">
              Instagram <ArrowUpRight size={16} />
            </a>
          )}
        </nav>
      </header>
      <h1>
        {name === "IKE" ? (
          <img src={lettering} width="490" height="264" alt="IKE" />
        ) : (
          name
        )}
        <em>{note}</em>
      </h1>
      <div className="base">
        <div>
          {!m.cover && (
            <button id="ink" aria-pressed={red}>
              <i />
              Shift ink
            </button>
          )}
          <button
            id="motion"
            aria-label={moving ? "Pause motion" : "Play motion"}
            onClick={m.cover ? () => onMotion((v) => !v) : undefined}
          >
            <svg width="16" height="16" aria-hidden>
              <path
                stroke="currentColor"
                strokeWidth="2"
                d={moving ? "M5 2v12m6-12v12" : "M4 2.5L13 8 4 13.5Z"}
              />
            </svg>
            <span>{moving ? "Pause" : "Play"}</span>
          </button>
        </div>
        <a href={selected ? "#prints" : "#archive"}>
          {selected ? "Selected work" : "Index"}
          <ArrowDown strokeWidth={1.4} />
        </a>
      </div>
    </section>
  );
}
