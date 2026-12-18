
"use client";

type Props = {
  onEnroll: () => void;
  onLogin: () => void;
  onReset: () => void;
  onInstall: () => void;
  onConsultation: () => void;
  isStandalone: boolean;
};

export default function CalGPTLanding({
  onEnroll,
  onLogin,
  onReset,
  onInstall,
  onConsultation,
  isStandalone,
}: Props) {
  const features = [
    [
      "📸",
      "Food AI",
      "Explore the food you eat.",
      "#FBE6D3",
    ],
    [
      "🌿",
      "Healthy movement",
      "Enjoy everyday activity.",
      "#DCEEE0",
    ],
    [
      "🌙",
      "Better sleep",
      "Support rest and wellbeing.",
      "#E9E2FB",
    ],
    [
      "💚",
      "My health journey",
      "Personalised health support.",
      "#E0EDFB",
    ],
  ];

  return (
    <div className="cg">
      {/* HEADER */}

      <header>
        <div className="brand">
          <strong>✳ CalGPT</strong>
          <small>Feel good. Live well.</small>
        </div>

        <button
          type="button"
          className="outline"
          onClick={onLogin}
        >
          Login
        </button>
      </header>

      {/* HERO SECTION */}

      <section className="hero">
        <div className="hero-content">
          <small className="eyebrow">
            HEALTH AT EVERY STAGE
          </small>

          <h1>
            Be healthy.
            <br />
            <span>Be yourself.</span>
          </h1>

          <p>
            Your health journey is unique. We're here
            to support you with nutrition, wellbeing
            and professional healthcare.
          </p>

          <button
            type="button"
            className="primary"
            onClick={onEnroll}
          >
            First-time enrolment (18+)
          </button>

          <button
            type="button"
            className="outline wide"
            onClick={onLogin}
          >
            Already a member? Login
          </button>
        </div>

        <div className="hero-photo">
          <img
            src="/images/calgpt-hero.jpg"
            alt="Friends enjoying time together outdoors"
            fetchPriority="high"
          />

          <div className="photo-caption">
            Small habits. Better health.
          </div>
        </div>
      </section>

      {/* DOCTOR CONSULTATION */}

<section className="doctor">
  <div className="doctor-icon">🩺</div>

  <div className="doctor-content">
    <small className="doctor-label">
      CALGPT CLINICAL CARE · AGES 18+
    </small>

    <h2>Your health. Your doctor.</h2>

    <p>
      Connect with a qualified doctor for personalised
      healthcare, metabolic health assessments and
      medical weight management support.
    </p>

    <div className="clinical-services">
      <span>✓ Medical assessment</span>
      <span>✓ Metabolic health</span>
      <span>✓ Treatment options</span>
      <span>✓ Follow-up care</span>
    </div>

    <button
      type="button"
      className="lime"
      onClick={onConsultation}
    >
      Book a doctor consultation →
    </button>

    <p className="clinical-note">
      Treatment and medication are subject to
      clinical assessment and doctor approval.
    </p>
  </div>
</section>

      <section className="doctor">
        <div className="doctor-icon">🩺</div>

        <div className="doctor-content">
          <small className="doctor-label">
            PROFESSIONAL HEALTHCARE
          </small>

          <h2>Meet your doctor.</h2>

          <p>
            Professional advice. Personalised care.
            Speak to a qualified doctor about your
            health, metabolic wellbeing and appropriate
            treatment options.
          </p>

          <button
            type="button"
            className="lime"
            onClick={onConsultation}
          >
            Doctor consultation →
          </button>
        </div>
      </section>

      {/* HEALTH PROGRAMMES */}

      <h2 className="section-title">
        Health for every generation
      </h2>

      <section className="two">
        {/* TEEN HEALTH */}

        <article className="health-card teen">
          <div className="health-photo teen-photo">
            <img
              src="/images/calgpt-teen.jpg"
              alt="Teenage friends enjoying time together"
              loading="lazy"
            />
          </div>

          <div className="health-content">
            <div className="emoji">🌱</div>

            <small className="age-label">
              AGES 12–17
            </small>

            <h3>Teen health</h3>

            <p>
              Grow with confidence. Support your
              nutrition, sleep, wellbeing and healthy
              development.
            </p>

            <p className="programme-status">
              Dedicated adolescent clinical programme
              under development.
            </p>
          </div>
        </article>

        {/* ADULT HEALTH */}

        <article className="health-card adult">
          <div className="health-photo adult-photo">
            <img
              src="/images/calgpt-adult.jpg"
              alt="Two women enjoying a walk outdoors"
              loading="lazy"
            />
          </div>

          <div className="health-content">
            <div className="emoji">💚</div>

            <small className="age-label">
              AGES 18+
            </small>

            <h3>Adult health</h3>

            <p>
              Personalised nutrition, metabolic health
              and medical weight management support.
            </p>

            <button
              type="button"
              className="outline"
              onClick={onEnroll}
            >
              Get started →
            </button>
          </div>
        </article>
      </section>

      {/* FEATURES */}

      <h2 className="section-title">
        Small habits. Better health.
      </h2>

      <section className="features">
        {features.map(
          ([icon, title, description, color]) => (
            <article
              className="feature-card"
              key={title}
              style={{ background: color }}
            >
              <div className="emoji">{icon}</div>

              <h3>{title}</h3>

              <p>{description}</p>
            </article>
          )
        )}
      </section>

      {/* ABOUT */}

      <section className="about">
        <small className="eyebrow">
          YOUR HEALTH. YOUR JOURNEY.
        </small>

        <h2>About CalGPT</h2>

        <p>
          CalGPT brings together AI, nutrition
          education, healthy habits and professional
          healthcare to support individuals and
          families.
        </p>

        <p>
          We believe that health is about more than
          numbers. It's about feeling supported,
          building confidence and developing healthy
          habits at every stage of life.
        </p>
      </section>

      {/* FOOTER */}

      <footer>
        <button
          type="button"
          onClick={onReset}
        >
          Forgot / reset password
        </button>

        <button
          type="button"
          onClick={onInstall}
        >
          {isStandalone
            ? "CalGPT is installed"
            : "Download app icon"}
        </button>

        <p className="footer-brand">
          ✳ CalGPT · Videomed
        </p>

        <div className="footer-links">
          <a href="/privacy-policy">
            Privacy Policy
          </a>

          <span> · </span>

          <a href="/terms-and-conditions">
            Terms &amp; Conditions
          </a>
        </div>
      </footer>

      <style jsx>{`
        .cg {
          background: #fffaf2;
          color: #153e37;
          min-height: 100vh;
          padding: clamp(18px, 4vw, 48px);
          box-sizing: border-box;
          font-family: inherit;
        }

        .cg * {
          box-sizing: border-box;
        }

        header,
        section,
        footer,
        .section-title {
          max-width: 1100px;
          margin-left: auto;
          margin-right: auto;
        }

        header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 40px;
          gap: 12px;
        }

        .brand strong {
          font-size: clamp(26px, 4vw, 36px);
          letter-spacing: -1px;
          display: block;
          font-weight: 800;
        }

        small {
          color: inherit;
          font-weight: 700;
          line-height: 1.5;
        }

        .brand small,
        .eyebrow {
          color: #147d64;
        }

        .hero {
          display: grid;
          grid-template-columns: 1fr 1fr;
          align-items: center;
          gap: 32px;
          margin-bottom: 30px;
        }

        h1 {
          font-size: clamp(42px, 6vw, 76px);
          line-height: 1.05;
          letter-spacing: -2px;
          margin: 18px 0;
          font-weight: 800;
        }

        h1 span {
          color: #147d64;
        }

        h2 {
          font-size: clamp(25px, 3vw, 34px);
          line-height: 1.2;
        }

        h3 {
          font-size: 24px;
          line-height: 1.25;
          margin: 12px 0;
        }

        p {
          line-height: 1.65;
        }

        .hero p {
          font-size: 18px;
          color: #536a61;
          margin-bottom: 24px;
        }

        button {
          font: inherit;
          font-weight: 700;
          cursor: pointer;
          border-radius: 999px;
          padding: 13px 20px;
          transition:
            transform 0.2s ease,
            opacity 0.2s ease;
        }

        button:hover {
          opacity: 0.9;
        }

        button:active {
          transform: scale(0.98);
        }

        button:focus-visible,
        a:focus-visible {
          outline: 3px solid #7356a8;
          outline-offset: 4px;
        }

        .primary,
        .wide {
          display: block;
          width: 100%;
          margin-top: 12px;
          padding: 16px;
        }

        .primary {
          background: #147d64;
          color: white;
          border: 1px solid #147d64;
        }

        .outline {
          background: transparent;
          color: #147d64;
          border: 1px solid #147d64;
        }

        /* HERO PHOTOGRAPH */

        .hero-photo {
          position: relative;
          min-height: 360px;
          aspect-ratio: 5 / 4;
          border-radius: 32px;
          overflow: hidden;
          background: #dceee0;
        }

        .hero-photo img {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          object-fit: cover;
          object-position: center 20%;
          display: block;
        }

        .photo-caption {
          position: absolute;
          bottom: 22px;
          left: 22px;
          right: auto;
          max-width: calc(100% - 44px);
          background: #fffaf2;
          color: #153e37;
          border-radius: 20px;
          padding: 15px 18px;
          font-size: 16px;
          font-weight: 700;
          box-shadow: 0 4px 20px
            rgba(0, 0, 0, 0.08);
        }

        /* DOCTOR CONSULTATION */

        .doctor {
          display: flex;
          align-items: center;
          gap: 24px;
          background: #153e37;
          color: white;
          border-radius: 30px;
          padding: 30px;
          margin-bottom: 36px;
        }

        .doctor-icon {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 85px;
          height: 85px;
          border-radius: 24px;
          background: rgba(255, 255, 255, 0.1);
          font-size: 44px;
        }

        .doctor-content {
          flex: 1;
          min-width: 0;
        }

        .doctor-label {
          color: #dcf9a3;
          font-size: 12px;
          letter-spacing: 1px;
        }

        .doctor h2 {
          margin: 8px 0;
        }

        .doctor p {
          color: #dceee0;
          margin: 10px 0 18px;
        }

        .lime {
          background: #dcf9a3;
          color: #153e37;
          border: 0;
          padding: 15px 24px;
        }

        /* HEALTH PROGRAMMES */

        .section-title {
          margin-top: 30px;
          margin-bottom: 20px;
        }

        .two {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 20px;
          margin-bottom: 36px;
        }

        .health-card {
          border-radius: 28px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }

        .teen {
          background: #e9e2fb;
          color: #493676;
        }

        .adult {
          background: #dceee0;
          color: #20583e;
        }

        .health-photo {
          position: relative;
          width: 100%;
          aspect-ratio: 16 / 10;
          overflow: hidden;
        }

        .health-photo img {
          display: block;
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .teen-photo img {
          object-position: center 20%;
        }

        .adult-photo img {
          object-position: center 30%;
        }

        .health-content {
          padding: 24px;
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: flex-start;
        }

        .health-content p {
          margin: 8px 0 20px;
        }

        .health-content .outline {
          margin-top: auto;
        }

        .age-label {
          display: block;
          font-size: 13px;
          letter-spacing: 0.5px;
          margin-top: 6px;
        }

        .health-content .programme-status {
          font-size: 14px;
          font-weight: 700;
          margin-top: auto;
          margin-bottom: 0;
        }

        .emoji {
          font-size: 34px;
          line-height: 1.2;
        }

        /* FEATURE CARDS */

        .features {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 36px;
        }

        .feature-card {
          padding: 24px;
          border-radius: 26px;
        }

        .feature-card h3 {
          font-size: 19px;
        }

        .feature-card p {
          font-size: 15px;
          margin-bottom: 0;
        }

        /* ABOUT */

        .about {
          background: #f1f5e9;
          padding: 30px;
          border-radius: 28px;
        }

        .about h2 {
          margin: 12px 0;
        }

        /* FOOTER */

        footer {
          text-align: center;
          padding: 30px 0 15px;
          font-size: 14px;
        }

        footer button {
          display: block;
          margin: 8px auto;
          background: transparent;
          color: #147d64;
          border: 0;
        }

        .footer-brand {
          font-weight: 700;
          font-size: 17px;
        }

        footer a {
          color: #147d64;
        }

        .footer-links {
          line-height: 1.8;
        }

        /* MOBILE RESPONSIVE */

        @media (max-width: 700px) {
          .cg {
            padding: 20px;
          }

          header {
            margin-bottom: 30px;
          }

          .hero {
            grid-template-columns: 1fr;
            gap: 24px;
            margin-bottom: 24px;
          }

          .hero-photo {
            min-height: 0;
            aspect-ratio: 5 / 4;
            border-radius: 26px;
          }

          .hero-photo img {
            object-position: center 20%;
          }

          .photo-caption {
            left: 15px;
            bottom: 15px;
            max-width: calc(100% - 30px);
            font-size: 14px;
            padding: 12px 15px;
          }

          .two {
            grid-template-columns: 1fr;
            gap: 20px;
          }

          .health-photo {
            aspect-ratio: 4 / 3;
          }

          .health-content {
            padding: 22px;
          }

          .doctor {
            padding: 22px;
            gap: 14px;
            align-items: flex-start;
            flex-direction: column;
          }

          .doctor-icon {
            width: 62px;
            height: 62px;
            font-size: 32px;
            border-radius: 18px;
          }

          .doctor-content {
            width: 100%;
          }

          .lime {
            width: 100%;
          }

          .features {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .feature-card {
            padding: 18px;
          }

          .about {
            padding: 22px;
          }
        }

        @media (max-width: 360px) {
          .cg {
            padding: 15px;
          }

          .features {
            grid-template-columns: 1fr;
          }

          h1 {
            font-size: 39px;
          }

          header button {
            padding: 10px 16px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          button {
            transition: none;
          }
        }
      `}</style>
    </div>
  );
}
