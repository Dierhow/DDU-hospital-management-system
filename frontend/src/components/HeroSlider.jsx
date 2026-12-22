import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { SLIDES } from "../data/homeContent";

const SECONDS_PER_SLIDE = 6;

export default function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [missing, setMissing] = useState({});     // photos that failed to load

  const total = SLIDES.length;
  const next = () => setIndex((i) => (i + 1) % total);
  const prev = () => setIndex((i) => (i - 1 + total) % total);

  // Next slide every 6 seconds (paused while the mouse is on the slider)
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;

    const timer = setTimeout(next, SECONDS_PER_SLIDE * 1000);
    return () => clearTimeout(timer);
  }, [index, paused]);

  const slide = SLIDES[index];

  return (
    <section
      id="home"
      className="hm-hero"
      aria-roledescription="carousel"
      aria-label="Hospital highlights"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >

      {/* Photos */}
      {SLIDES.map((s, i) => (
        <div key={s.image} className={`hm-slide ${i === index ? "active" : ""}`} aria-hidden={i !== index}>
          {!missing[i] && (
            <img src={s.image} alt="" onError={() => setMissing((m) => ({ ...m, [i]: true }))} />
          )}
        </div>
      ))}

      <div className="hm-hero-shade" />

      {/* Words (they change with each slide) */}
      <div className="hm-hero-content" key={index}>
        <span className="hm-badge">{slide.badge}</span>
        <h1>{slide.title}</h1>
        <p>{slide.text}</p>

        <div className="hm-hero-buttons">
          <a className="hm-btn light" href="#appointment">Make Appointment</a>
          <a className="hm-btn" href="#services">Our Services</a>
        </div>
      </div>

      {/* Controls */}
      <button className="hm-arrow left" onClick={prev} aria-label="Previous slide"><ChevronLeft size={26} /></button>
      <button className="hm-arrow right" onClick={next} aria-label="Next slide"><ChevronRight size={26} /></button>

      <div className="hm-dots" role="group" aria-label="Choose a slide">
        {SLIDES.map((s, i) => (
          <button
            key={s.image}
            className={i === index ? "on" : ""}
            onClick={() => setIndex(i)}
            aria-label={`Show slide ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
          />
        ))}
      </div>

    </section>
  );
}
