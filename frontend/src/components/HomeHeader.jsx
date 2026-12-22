import { useEffect, useState } from "react";
import { HeartPulse, LogIn, Menu, UserPlus, X } from "lucide-react";

import { HOSPITAL, NAV } from "../data/homeContent";

function Logo() {
  const [failed, setFailed] = useState(false);

  return (
    <a className="hm-logo" href="#home" aria-label={`${HOSPITAL.name}, home`}>
      {failed ? (
        <span className="hm-logo-mark"><HeartPulse size={24} /></span>
      ) : (
        <img src={HOSPITAL.logo} alt="" onError={() => setFailed(true)} />
      )}

      <span className="hm-logo-text">
        <strong>DIRE DAWA</strong>
        <small>General Hospital</small>
      </span>
    </a>
  );
}

// Fixed at the top. Clear over the big picture, white after the visitor scrolls.
export default function HomeHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#home");

  // Header style changes after 40 px of scrolling
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the link of the section on screen
  useEffect(() => {
    const sections = NAV.map(([, href]) => document.querySelector(href)).filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  // Close the phone menu with the Esc key
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <header className={`hm-header ${scrolled || open ? "scrolled" : ""}`}>
      <div className="hm-header-inner">

        <Logo />

        <nav className="hm-nav" aria-label="Main">
          {NAV.map(([label, href]) => (
            <a key={href} href={href} className={active === href ? "active" : ""}>{label}</a>
          ))}
          <a className="hm-link-btn" href="/login"><LogIn size={15} /> Login</a>
          <a className="hm-link-btn outline" href="/admin-signup"><UserPlus size={15} /> Sign up</a>
        </nav>

        <div className="hm-header-actions">
          <a className="hm-btn" href="#appointment">Book Appointment</a>
        </div>

        <button className="hm-burger" onClick={() => setOpen((v) => !v)} aria-label="Menu" aria-expanded={open}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>

      </div>

      {/* Phone menu */}
      <div className={`hm-mobile ${open ? "open" : ""}`}>
        {NAV.map(([label, href]) => (
          <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>
        ))}

        <div className="hm-mobile-actions">
          <a className="hm-link-btn" href="/login"><LogIn size={15} /> Login</a>
          <a className="hm-link-btn outline" href="/admin-signup"><UserPlus size={15} /> Sign up</a>
        </div>

        <a className="hm-btn" href="#appointment" onClick={() => setOpen(false)}>Book Appointment</a>
      </div>
    </header>
  );
}
