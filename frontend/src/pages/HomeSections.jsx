import { useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  ChevronDown,
  Clock,
  HeartPulse,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";

import Photo from "../components/Photo";
import {
  ABOUT,
  DEPARTMENTS,
  DOCTORS,
  FAQ,
  HIGHLIGHTS,
  HOSPITAL,
  JOURNEY,
  SERVICES,
  TEAMS,
  WHY,
} from "../data/homeContent";

// Title used by every section
function SectionTitle({ eyebrow, title, text, light = false }) {
  return (
    <div className={`hm-section-title hm-reveal ${light ? "light" : ""}`}>
      <span className="hm-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </div>
  );
}

// ---------- Three cards that overlap the picture ----------
export function InfoBar() {
  return (
    <div className="hm-container">
      <div className="hm-infobar hm-reveal">

        <a className="hm-info danger" href={`tel:${HOSPITAL.emergencyPhone.replace(/\s/g, "")}`}>
          <span className="hm-info-icon"><HeartPulse size={22} /></span>
          <span>
            <small>Emergency</small>
            <strong>{HOSPITAL.emergencyPhone}</strong>
          </span>
        </a>

        <div className="hm-info">
          <span className="hm-info-icon"><Clock size={22} /></span>
          <span>
            <small>Outpatient hours</small>
            <strong>{HOSPITAL.hours[1][1]}</strong>
          </span>
        </div>

        <a className="hm-info" href="#appointment">
          <span className="hm-info-icon"><Phone size={22} /></span>
          <span>
            <small>Book an appointment</small>
            <strong>{HOSPITAL.phone}</strong>
          </span>
        </a>

      </div>
    </div>
  );
}

// ---------- About ----------
export function About() {
  return (
    <section id="about" className="hm-section">
      <div className="hm-container hm-about">

        <div className="hm-about-photo hm-reveal">
          <Photo src={ABOUT.image} alt="Doctors at Dire Dawa University General Hospital" label="Dire Dawa University General Hospital" />
          <div className="hm-about-badge">
            <HeartPulse size={22} />
            <span><strong>Dire Dawa</strong> General Hospital</span>
          </div>
        </div>

        <div className="hm-reveal">
          <span className="hm-eyebrow">{ABOUT.eyebrow}</span>
          <h2 className="hm-h2">{ABOUT.title}</h2>

          {ABOUT.text.map((paragraph) => <p className="hm-text" key={paragraph}>{paragraph}</p>)}

          <ul className="hm-checks">
            {ABOUT.points.map((point) => (
              <li key={point}><span><Check size={14} /></span>{point}</li>
            ))}
          </ul>

          <div className="hm-highlights">
            {HIGHLIGHTS.map((h) => (
              <div key={h.label}>
                <strong>{h.value}</strong>
                <span>{h.label}</span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </section>
  );
}

// ---------- Services ----------
export function Services() {
  return (
    <section id="services" className="hm-section alt">
      <div className="hm-container">

        <SectionTitle eyebrow="Our services" title="Care for every need" text="From the first emergency call to your follow-up visit, one hospital looks after you." />

        <div className="hm-grid-3">
          {SERVICES.map(({ icon: Icon, title, text }, i) => (
            <article className="hm-card hm-reveal" style={{ transitionDelay: `${(i % 3) * 90}ms` }} key={title}>
              <span className="hm-card-icon"><Icon size={26} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
              <a href="#appointment" className="hm-more">Get care <ArrowRight size={15} /></a>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}

// ---------- Departments ----------
export function Departments() {
  return (
    <section id="departments" className="hm-section">
      <div className="hm-container">

        <SectionTitle eyebrow="Departments" title="Specialist care under one roof" text="Doctors work in their own department. If you need another specialist, your doctor refers you and your record goes with you." />

        <div className="hm-departments">
          {DEPARTMENTS.map((name, i) => (
            <a className="hm-dept hm-reveal" style={{ transitionDelay: `${(i % 5) * 60}ms` }} href="#appointment" key={name}>
              <span><Building2 size={20} /></span>
              {name}
            </a>
          ))}
        </div>

      </div>
    </section>
  );
}

// ---------- How a visit works ----------
export function Journey() {
  return (
    <section id="journey" className="hm-section alt">
      <div className="hm-container">

        <SectionTitle eyebrow="How it works" title="Your visit, step by step" text="Everyone follows the same clear path, and emergencies skip straight to a doctor." />

        <ol className="hm-journey">
          {JOURNEY.map((step, i) => (
            <li className="hm-reveal" style={{ transitionDelay: `${i * 90}ms` }} key={step.title}>
              <span className="hm-step">{i + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>

      </div>
    </section>
  );
}

// ---------- The care team (and real doctors if you add them) ----------
export function Team() {
  return (
    <section id="team" className="hm-section dark">
      <div className="hm-container">

        <SectionTitle light eyebrow="Our team" title="People who care" text="Doctors, nurses, laboratory staff and pharmacists working as one team." />

        <div className="hm-grid-4">
          {TEAMS.map(({ icon: Icon, title, text }, i) => (
            <article className="hm-team hm-reveal" style={{ transitionDelay: `${i * 90}ms` }} key={title}>
              <span><Icon size={30} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>

        <div className="hm-why hm-reveal">
          {WHY.map(({ icon: Icon, text }) => (
            <span key={text}><Icon size={18} /> {text}</span>
          ))}
        </div>

      </div>
    </section>
  );
}

export function Doctors() {
  if (DOCTORS.length === 0) return null;

  return (
    <section id="doctors" className="hm-section">
      <div className="hm-container">

        <SectionTitle eyebrow="Meet our doctors" title="Experienced and caring" />

        <div className="hm-grid-4">
          {DOCTORS.map((d, i) => (
            <article className="hm-doctor hm-reveal" style={{ transitionDelay: `${i * 90}ms` }} key={d.name}>
              <div className="hm-doctor-photo"><Photo src={d.photo} alt={d.name} label={d.name} /></div>
              <h3>{d.name}</h3>
              <p>{d.role}</p>
              <small>{d.department}</small>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}

// ---------- Questions ----------
export function Faq() {
  const [open, setOpen] = useState(0);

  return (
    <section id="faq" className="hm-section alt">
      <div className="hm-container narrow">

        <SectionTitle eyebrow="Questions" title="Good to know before you come" />

        <div className="hm-faq hm-reveal">
          {FAQ.map((item, i) => (
            <div className={`hm-faq-item ${open === i ? "open" : ""}`} key={item.q}>
              <button onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                {item.q}
                <ChevronDown size={18} />
              </button>

              <div className="hm-faq-answer"><p>{item.a}</p></div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}

// ---------- Appointment and contact ----------
export function Appointment() {
  return (
    <>
      <section id="appointment" className="hm-section">
        <div className="hm-container">
          <div className="hm-cta hm-reveal">
            <div>
              <span className="hm-eyebrow light">Book an appointment</span>
              <h2>Ready to see a doctor?</h2>
              <p>Call us or visit the reception desk. We will register you, or find your record, and book your doctor and your time.</p>
            </div>

            <div className="hm-cta-buttons">
              <a className="hm-btn light" href={`tel:${HOSPITAL.phone.replace(/\s/g, "")}`}><Phone size={16} /> {HOSPITAL.phone}</a>
              <a className="hm-btn ghost" href="/login">Staff login</a>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="hm-section alt">
        <div className="hm-container">

          <SectionTitle eyebrow="Contact us" title="We are here to help" />

          <div className="hm-grid-3">

            <article className="hm-card center hm-reveal">
              <span className="hm-card-icon"><MapPin size={26} /></span>
              <h3>Visit us</h3>
              <p>{HOSPITAL.name}<br />{HOSPITAL.address}</p>
            </article>

            <article className="hm-card center hm-reveal" style={{ transitionDelay: "90ms" }}>
              <span className="hm-card-icon"><Phone size={26} /></span>
              <h3>Call us</h3>
              <p>Reception: {HOSPITAL.phone}<br />Emergency: {HOSPITAL.emergencyPhone}<br /><Mail size={13} style={{ verticalAlign: "-2px" }} /> {HOSPITAL.email}</p>
            </article>

            <article className="hm-card center hm-reveal" style={{ transitionDelay: "180ms" }}>
              <span className="hm-card-icon"><Clock size={26} /></span>
              <h3>Opening hours</h3>
              <p>
                {HOSPITAL.hours.map(([name, time]) => (
                  <span key={name} className="hm-hours"><b>{name}</b>{time}</span>
                ))}
              </p>
            </article>

          </div>
        </div>
      </section>
    </>
  );
}
