import { HeartPulse, Mail, MapPin, Phone } from "lucide-react";

import { DEPARTMENTS, HOSPITAL, NAV } from "../data/homeContent";

export default function HomeFooter() {
  return (
    <footer className="hm-footer">
      <div className="hm-container hm-footer-grid">

        <div>
          <a className="hm-footer-brand" href="#home">
            <span><HeartPulse size={22} /></span>
            <strong>{HOSPITAL.short}</strong>
          </a>

          <p>{HOSPITAL.line}.</p>

          <div className="hm-footer-contact">
            <span><MapPin size={14} /> {HOSPITAL.address}</span>
            <span><Phone size={14} /> {HOSPITAL.phone}</span>
            <span><Mail size={14} /> {HOSPITAL.email}</span>
          </div>
        </div>

        <div>
          <h4>Quick links</h4>
          {NAV.map(([label, href]) => <a key={href} href={href}>{label}</a>)}
          <a href="/login">Login</a>
          <a href="/admin-signup">Sign up</a>
        </div>

        <div>
          <h4>Departments</h4>
          {DEPARTMENTS.slice(0, 6).map((d) => <a key={d} href="#departments">{d}</a>)}
        </div>

        <div>
          <h4>Opening hours</h4>
          {HOSPITAL.hours.map(([name, time]) => (
            <p key={name} className="hm-footer-hours"><b>{name}</b>{time}</p>
          ))}
        </div>

      </div>

      <div className="hm-footer-bottom">
        © 2026 Dire Dawa. All rights reserved.
      </div>
    </footer>
  );
}
