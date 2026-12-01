import "../styles/auth.css";

import { useEffect, useState } from "react";

import { useAuth } from "../auth/useAuth";

import { Link, useNavigate } from "react-router-dom";


import {

  AlertCircle,

  ChevronLeft,

  ChevronRight,

  Eye,

  EyeOff,

  HeartPulse,

  LoaderCircle,

  LockKeyhole,

  LogIn,

  UserRound,

} from "lucide-react";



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



const rolePaths = {

  admin: "/dashboard/admin",

  administrator: "/dashboard/admin",

  hospital_admin: "/dashboard/admin",

  super_admin: "/dashboard/admin",

  doctor: "/dashboard/doctor",

  physician: "/dashboard/doctor",

  nurse: "/dashboard/nurse",

  receptionist: "/dashboard/receptionist",

  laboratory: "/dashboard/laboratory",

  lab: "/dashboard/laboratory",

  lab_technician: "/dashboard/laboratory",

  laboratory_technician: "/dashboard/laboratory",

  pharmacist: "/dashboard/pharmacy",

  pharmacy: "/dashboard/pharmacy",

  patient: "/dashboard/patient",

};



function getRoleName(value) {

  if (typeof value === "string") return value;

  if (value && typeof value === "object" && typeof value.name === "string") {

    return value.name;

  }

  return "";

}



function getDashboardPath(user) {

  const roles = [

    user?.primary_role,

    user?.role,

    ...(Array.isArray(user?.roles) ? user.roles : []),

  ];

  const role = roles

    .map(getRoleName)

    .find(Boolean)

    ?.trim()

    .toLowerCase()

    .replace(/[\s-]+/g, "_");



  return rolePaths[role] ?? "/dashboard/staff";

}



function CareCarousel() {

  const [activeSlide, setActiveSlide] = useState(0);

  const [isPaused, setIsPaused] = useState(false);

  const slide = slides[activeSlide];



  useEffect(() => {

    if (isPaused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {

      return undefined;

    }



    const intervalId = window.setInterval(() => {

      setActiveSlide((current) => (current + 1) % slides.length);

    }, 3000);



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

          <span>{String(activeSlide + 1).padStart(2, "0")} / 03</span>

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



export default function Login() {

  const navigate = useNavigate();

  const { user, login } = useAuth();

  const [username, setUsername] = useState("");

  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [error, setError] = useState("");



  useEffect(() => {
    if (user) navigate(getDashboardPath(user), { replace: true });
  }, [navigate, user]);



  async function handleSubmit(event) {

    event.preventDefault();

    setError("");

    setIsSubmitting(true);



    try {

      const authenticatedUser = await login({ username: username.trim(), password });
      if (authenticatedUser) {
        navigate(getDashboardPath(authenticatedUser), { replace: true });
      }
    } catch (submitError) {

      setError(

        submitError instanceof Error

          ? submitError.message

          : "Sign in failed. Check your username and password.",

      );

    } finally {

      setIsSubmitting(false);

    }

  }



  return (

    <main className="login-page">

      <div className="login-shell">

        <section className="login-panel" aria-label="DDU Hospital staff sign in">

          <Link className="login-brand" to="/login" aria-label="DDU Hospital home">

            <span className="login-brand-mark">
              <img src="/ddu-logo.png" alt="" />

            </span>

            <span className="login-brand-copy">

              <span className="login-brand-name">DDU <strong>HOSPITAL</strong></span>

              <span className="login-brand-subtitle">CARE MANAGEMENT SYSTEM</span>

            </span>

          </Link>



          <div className="login-panel-content">

            <div className="login-heading">

              <p className="login-eyebrow">STAFF PORTAL</p>

              <h1>Welcome back</h1>

              <p>Sign in to continue to your hospital workspace.</p>

            </div>



            <form className="login-form" onSubmit={handleSubmit}>

              <div className="login-field">

                <label className="login-label" htmlFor="login-username">Username</label>

                <div className="login-input-wrap">

                  <UserRound className="login-input-icon" aria-hidden="true" size={17} />

                  <input

                    id="login-username"

                    name="username"

                    type="text"

                    autoComplete="username"

                    placeholder="Enter your hospital username"

                    value={username}

                    onChange={(event) => setUsername(event.target.value)}

                    required

                    maxLength={80}

                    disabled={isSubmitting}

                  />

                </div>

              </div>



              <div className="login-field">

                <div className="login-label-row">

                  <label className="login-label" htmlFor="login-password">Password</label>

                  <Link className="login-forgot-link" to="/forgot-password">Forgot password?</Link>

                </div>

                <div className="login-input-wrap">

                  <LockKeyhole className="login-input-icon" aria-hidden="true" size={17} />

                  <input

                    id="login-password"

                    name="password"

                    type={showPassword ? "text" : "password"}

                    autoComplete="current-password"

                    placeholder="Enter your password"

                    value={password}

                    onChange={(event) => setPassword(event.target.value)}

                    required

                    disabled={isSubmitting}

                  />

                  <button

                    className="login-password-toggle"

                    type="button"

                    onClick={() => setShowPassword((visible) => !visible)}

                    aria-label={showPassword ? "Hide password" : "Show password"}

                    aria-pressed={showPassword}

                    disabled={isSubmitting}

                  >

                    {showPassword ? <EyeOff aria-hidden="true" size={17} /> : <Eye aria-hidden="true" size={17} />}

                  </button>

                </div>

              </div>



              {error && (

                <div className="login-error" role="alert">

                  <AlertCircle aria-hidden="true" size={17} />

                  <p>{error}</p>

                </div>

              )}



              <button className="login-submit" type="submit" disabled={isSubmitting} aria-busy={isSubmitting}>

                {isSubmitting ? (

                  <LoaderCircle className="login-spinner" aria-hidden="true" size={18} />

                ) : (

                  <LogIn aria-hidden="true" size={18} />

                )}

                <span>{isSubmitting ? "Signing in..." : "Sign in"}</span>

              </button>

            </form>



            <p className="login-account-link">

              Don&apos;t have an account? <a href="/admin-signup">Create an account</a>

            </p>

            <p className="login-helper">Use the username assigned to your hospital account.</p>

          </div>



          <footer className="login-panel-footer">

            <span className="login-footer-pulse" aria-hidden="true"><HeartPulse size={14} /></span>

            <span>Secure access for the DDU Hospital care team</span>

          </footer>

        </section>



        <CareCarousel />

      </div>

    </main>

  );

}