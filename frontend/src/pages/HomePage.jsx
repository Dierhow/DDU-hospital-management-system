import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

import "../styles/home.css";

import HomeHeader from "../components/HomeHeader";
import HeroSlider from "../components/HeroSlider";
import HomeFooter from "../components/HomeFooter";
import {
  About,
  Appointment,
  Departments,
  Doctors,
  Faq,
  InfoBar,
  Journey,
  Services,
  Team,
} from "./HomeSections";
import { HOSPITAL } from "../data/homeContent";

// The public home page of the hospital (shown to visitors who are not signed in).
export default function HomePage() {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    document.title = `${HOSPITAL.name}`;

    // Sections slide in when they come into view
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const el = entry.target;

            el.classList.add("in");
            observer.unobserve(el);

            // the entrance delay must not slow down the hover effects later
            setTimeout(() => { el.style.transitionDelay = ""; }, 1400);
          }
        });
      },
      { threshold: 0.12 }
    );

    document.querySelectorAll(".hm-reveal").forEach((el) => observer.observe(el));

    // "Back to top" button
    const onScroll = () => setShowTop(window.scrollY > 600);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div className="hm-page">
      <HomeHeader />

      <main>
        <HeroSlider />
        <InfoBar />
        <About />
        <Services />
        <Departments />
        <Journey />
        <Team />
        <Doctors />
        <Faq />
        <Appointment />
      </main>

      <HomeFooter />

      <button
        className={`hm-top ${showTop ? "show" : ""}`}
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="Back to top"
      >
        <ArrowUp size={20} />
      </button>
    </div>
  );
}
