import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

// Photos go in the /public folder.
const slides = [
  {
    image: "/ddu-care-team.png",
    eyebrow: "PATIENT-FIRST CARE",
    title: "Care starts with a conversation.",
    description: "Compassionate care begins by listening and understanding every patient.",
  },
  {
    image: "/ddu-care-team.png",
    eyebrow: "ONE CONNECTED TEAM",
    title: "Better care, together.",
    description: "Keep your hospital team connected through every step of the patient journey.",
  },
  {
    image: "/ddu-nurse-patient.png",
    eyebrow: "HERE FOR EVERY STEP",
    title: "A little care goes a long way.",
    description: "Give every patient a clear, thoughtful, and supportive experience.",
  },
];

const SECONDS_PER_SLIDE = 3;

// The image slider used by BOTH the login page and the sign-up page.
export default function CareCarousel() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const slide = slides[activeSlide];

  // Change slide every 3 seconds (paused while the mouse is over it).
  useEffect(() => {
    if (isPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setActiveSlide((current) => (current + 1) % slides.length);
    }, SECONDS_PER_SLIDE * 1000);

    return () => window.clearInterval(intervalId);
  }, [isPaused]);

  function showPreviousSlide() {
    setActiveSlide((current) => (current - 1 + slides.length) % slides.length);
  }

  function showNextSlide() {
    setActiveSlide((current) => (current + 1) % slides.length);
  }

  return (
    <aside
      className="login-visual"
      role="group"
      aria-label="DDU Hospital care highlights"
      aria-roledescription="carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocusCapture={() => setIsPaused(true)}
      onBlurCapture={() => setIsPaused(false)}
    >

      {/* Photos */}
      <div className="login-visual-images" aria-hidden="true">
        {slides.map((item, index) => (
          <img
            key={`${item.image}-${index}`}
            className={`login-visual-image${index === activeSlide ? " is-active" : ""}`}
            src={item.image}
            alt=""
            loading={index === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        ))}
      </div>

      <div className="login-visual-scrim" aria-hidden="true" />

      <div className="login-visual-content">

        <div className="login-visual-topline">
          <span>DDU CARE STORIES</span>
          <span>{String(activeSlide + 1).padStart(2, "0")} / {String(slides.length).padStart(2, "0")}</span>
        </div>

        <div className="login-visual-caption" aria-live="off">
          <p className="login-visual-eyebrow">{slide.eyebrow}</p>
          <h2>{slide.title}</h2>
          <p className="login-visual-description">{slide.description}</p>
        </div>

        <div className="login-visual-controls">

          <div className="login-visual-dots" role="group" aria-label="Choose a slide">
            {slides.map((item, index) => (
              <button
                key={`${item.image}-${index}`}
                type="button"
                className={`login-visual-dot${index === activeSlide ? " is-active" : ""}`}
                aria-label={`Show slide ${index + 1}`}
                aria-current={index === activeSlide ? "true" : undefined}
                onClick={() => setActiveSlide(index)}
              />
            ))}
          </div>

          <div className="login-visual-arrows">
            <button type="button" aria-label="Previous slide" onClick={showPreviousSlide}>
              <ChevronLeft aria-hidden="true" size={18} />
            </button>

            <button type="button" aria-label="Next slide" onClick={showNextSlide}>
              <ChevronRight aria-hidden="true" size={18} />
            </button>
          </div>

        </div>
      </div>
    </aside>
  );
}
