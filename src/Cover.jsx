import { useRef, useState, useEffect } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import "./cover.css";

function Plate({ ink }) {
  return (
    <div aria-hidden className={"plate " + ink}>
      <img
        className="bird"
        alt=""
        fetchPriority={ink === "blue" ? "high" : "low"}
        src={"/press/" + ink + ".webp"}
      />
      {["pinion", "tip", "streak"].map((k) => (
        <img key={k} className={k} alt="" src={"/press/" + ink + k + ".webp"} />
      ))}
    </div>
  );
}
export default function Cover({ meta: m, count, selected }) {
  const ref = useRef(),
    flight = useRef(),
    timer = useRef(),
    [red, set] = useState(false);
  useEffect(() => {
    const el = ref.current;
    let visible = false;
    function update() {
      el.classList.toggle("rest", !visible || document.hidden);
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", update);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
      clearTimeout(timer.current);
    };
  }, []);
  function clear() {
    flight.current?.classList.remove("peek");
    flight.current?.style.setProperty("--depth", "0px");
  }
  function reveal(e) {
    if (
      !flight.current ||
      red ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      e.target.closest("a,button")
    )
      return clear();
    clearTimeout(timer.current);
    const f = flight.current,
      r = f.getBoundingClientRect();
    f.style.setProperty("--x", e.clientX - r.left + "px");
    f.style.setProperty("--y", e.clientY - r.top + "px");
    f.style.setProperty("--depth", (e.clientX / innerWidth - 0.5) * 5 + "px");
    f.classList.add("peek");
  }
  return (
    <section
      id="cover"
      ref={ref}
      className={red ? "shifted" : ""}
      onPointerMove={reveal}
      onPointerDown={reveal}
      onPointerCancel={clear}
      onPointerLeave={clear}
      onPointerUp={(e) => {
        if (e.pointerType !== "mouse") timer.current = setTimeout(clear, 380);
      }}
    >
      {m.cover ? (
        <img
          className="personal"
          alt=""
          src={m.cover}
          style={{
            "--wide": (m.desktopX ?? 50) + "% " + (m.desktopY ?? 50) + "%",
            "--tall": (m.phoneX ?? 50) + "% " + (m.phoneY ?? 50) + "%",
          }}
        />
      ) : (
        <div className="crop">
          <div className="flight" ref={flight}>
            <Plate ink="blue" />
            <Plate ink="crimson" />
            <i className="glint" />
            <i className="gleam" />
          </div>
        </div>
      )}
      <header>
        <a
          className="brand"
          href="#cover"
          aria-label={m.name + " — " + m.heroNote}
        >
          <img src="/press/wing.svg" alt="" />
          <span>
            {m.name.toUpperCase()}
            <br />
            {m.heroNote}
          </span>
        </a>
        <nav>
          {selected && <a href="#prints">Work</a>}
          <a href="#archive">
            Index<sup>{count}</sup>
          </a>
          {m.instagramUrl && (
            <a href={m.instagramUrl} target="_blank" rel="noreferrer">
              Instagram <ArrowUpRight size={17} />
            </a>
          )}
        </nav>
      </header>
      <h1 aria-label={m.name + " — Afterimage"}>
        <img src="/press/ike.svg" alt="IKE" />
        <em>Afterimage</em>
      </h1>
      <div className="base">
        {!m.cover && (
          <button
            aria-label="Shift ink"
            aria-pressed={red}
            onClick={() => {
              clear();
              set(!red);
            }}
          >
            <span className="inks" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            {red ? "Blue ink" : "Shift ink"}
          </button>
        )}
        <a href={selected ? "#prints" : "#archive"}>
          {selected ? "Selected work" : "Index"}{" "}
          <ArrowDown size={25} strokeWidth={1.5} />
        </a>
      </div>
    </section>
  );
}
