import React, { useEffect, useRef } from "react";
import "./ScrollHud.css";

/**
 * The car on the road under the menu shows how far down the page you are, and
 * the speedometer shows how fast you scroll. Also drives any [data-lane-car]
 * down the element that holds it.
 */
function ScrollHud() {
  const roadRef = useRef(null);
  const carRef = useRef(null);
  const meterRef = useRef(null);
  const speedRef = useRef(null);

  useEffect(() => {
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;
    let last = window.scrollY;
    let speed = 0;

    const update = (now) => {
      frame = 0;
      const step = previous ? Math.min((now - previous) / 1000, 0.1) : 0.016;
      previous = now;
      const y = window.scrollY;
      const target = Math.min(320, (Math.abs(y - last) / step) * 0.075);
      const backwards = y < last;
      last = y;
      speed += (target - speed) * (1 - Math.exp(-step * (target > speed ? 9 : 3)));

      const page = document.documentElement;
      const progress = Math.min(1, y / Math.max(1, page.scrollHeight - page.clientHeight));
      const reach = roadRef.current.clientWidth - carRef.current.clientWidth;
      carRef.current.style.transform = `translateX(${progress * reach}px)${backwards ? " scaleX(-1)" : ""}`;

      const middle = window.innerHeight * 0.55;
      document.querySelectorAll("[data-lane-car]").forEach((car) => {
        const lane = car.parentElement.getBoundingClientRect();
        const down = Math.max(0, Math.min(1, (middle - lane.top) / lane.height));
        car.style.transform = `translateY(${down * (lane.height - car.offsetHeight)}px)`;
      });

      const showing = !motionQuery.matches && speed > 4;
      meterRef.current.classList.toggle("is-moving", showing);
      speedRef.current.textContent = Math.round(speed);
      if (speed > 0.5) frame = window.requestAnimationFrame(update);
      else previous = 0;
    };
    const wake = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, []);

  return (
    <div aria-hidden="true">
      <div className="hud-road" ref={roadRef}>
        <svg className="hud-car" ref={carRef} viewBox="0 0 44 16">
          <path d="M2 11 Q2 7 9 6 L15 2 Q22 0 28 3 L33 6 Q42 7 42 11 L41 13 H3 Z" />
          <path className="hud-car-glass" d="M13 6 L17 3 Q22 2 26 4 L29 6 Z" />
          <circle cx="11" cy="13" r="3" />
          <circle cx="33" cy="13" r="3" />
        </svg>
      </div>
      <div className="hud-speed" ref={meterRef}>
        <span ref={speedRef}>0</span> km/h
      </div>
    </div>
  );
}

export default ScrollHud;
