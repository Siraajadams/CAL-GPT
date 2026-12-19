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
  return (
    <div className="cg">
      <header>
        <strong>✳ CalGPT</strong>
        <small>Feel good. Live well.</small>
      </header>

      <section className="hero">
        <div>
          <small>HEALTH AT EVERY STAGE</small>
          <h1>
            Be healthy.
            <br />
            <span>Be yourself.</span>
          </h1>
          <p>
            Nutrition, wellbeing and professional
            healthcare for teens and adults.
          </p>
          <button className="primary" type="button" onClick={onEnroll}>
            First-time enrolment →
          </button>
          <button className="outline" type="button" onClick={onLogin}>
            Already a member? Login
          </button>
        </div>
        <img
          className="hero-image"
          src="/images/calgpt-hero.jpg"
          alt="Friends enjoying time together outdoors"
        />
      </section>

      <h2>Health for every generation</h2>
      <section className="programmes">
        <article className="teen">
          <img
            src="/images/calgpt-teen.jpg"
            alt="Teenage friends outdoors"
            loading="lazy"
          />
          <div className="content">
            <small>AGES 12–17</small>
            <h3>🌱 Teen health</h3>
            <p>Nutrition education, sleep, movement and wellbeing.</p>
            <small>
              Adolescent enrolment and clinical services
              are being prepared.
            </small>
          </div>
        </article>

        <article className="adult">
          <img
            src="/images/calgpt-adult.jpg"
            alt="Adults walking outdoors"
            loading="lazy"
          />
          <div className="content">
            <small>AGES 18+</small>
            <h3>💚 Adult health</h3>
            <p>
              Personalised nutrition, metabolic
              health and professional healthcare.
            </p>

            <div className="doctor-card">
              <h3>🩺 Meet your doctor</h3>
              <p>Virtual GP consultation</p>
              <strong className="consultation-price">R250</strong>
              <button
                className="primary"
                type="button"
                onClick={onConsultation}
              >
                View GP consultation →
              </button>
            </div>
          </div>
        </article>
      </section>

      <section className="about">
        <h2>About CalGPT</h2>
        <p>
          CalGPT brings together nutrition education,
          healthy habits and professional healthcare.
          Your age determines the appropriate
          health journey.
        </p>
      </section>

      <footer>
        <button type="button" onClick={onReset}>
          Forgot / reset password
        </button>
        <button type="button" onClick={onInstall}>
          {isStandalone ? "CalGPT is installed" : "Install CalGPT"}
        </button>
        <p>CalGPT · Videomed</p>
        <a href="/privacy-policy">Privacy Policy</a>
        {" · "}
        <a href="/terms-and-conditions">Terms &amp; Conditions</a>
      </footer>

      <style jsx>{`
        .cg {
          background: #fffaf2;
          color: #153e37;
          min-height: 100dvh;
          width: 100%;
          box-sizing: border-box;
          padding: clamp(16px, 4vw, 44px);
          font-family: inherit;
          color-scheme: light;
        }

        .cg * {
          box-sizing: border-box;
          min-width: 0;
        }

        header, section, footer, .cg > h2 {
          max-width: 1040px;
          margin-left: auto;
          margin-right: auto;
        }

        header { margin-bottom: 26px; }
        header strong {
          font-size: 30px;
          letter-spacing: -1px;
          display: block;
        }

        small {
          font-size: 12px;
          font-weight: 800;
          color: inherit;
        }

        header small, .hero small { color: #147d64; }

        .hero {
          display: grid;
          grid-template-columns: 1fr 1fr;
          align-items: center;
          gap: 28px;
          margin-bottom: 28px;
        }

        h1 {
          font-size: clamp(36px, 5.5vw, 66px);
          line-height: 1.06;
          letter-spacing: -1.5px;
          margin: 12px 0;
        }

        h1 span { color: #147d64; }

        h2 {
          font-size: clamp(22px, 3vw, 30px);
          line-height: 1.25;
          margin-top: 24px;
          margin-bottom: 12px;
        }

        h3 { font-size: 21px; margin: 8px 0; }

        p {
          font-size: 16px;
          line-height: 1.5;
          margin: 8px 0 16px;
        }

        button {
          font: inherit;
          font-weight: 700;
          cursor: pointer;
          min-height: 46px;
          border-radius: 999px;
          padding: 12px 16px;
        }

        button:focus-visible, a:focus-visible {
          outline: 3px solid #7356a8;
          outline-offset: 3px;
        }

        .primary, .outline {
          width: 100%;
          display: block;
          margin-top: 10px;
          border: 1px solid #147d64;
        }

        .primary { background: #147d64; color: white; }
        .outline { background: transparent; color: #147d64; }

        .hero-image {
          display: block;
          width: 100%;
          height: 300px;
          object-fit: cover;
          border-radius: 24px;
        }

        .programmes {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 16px;
          margin-bottom: 24px;
        }

        .programmes article {
          overflow: hidden;
          border-radius: 20px;
        }

        .programmes img {
          display: block;
          width: 100%;
          height: 180px;
          object-fit: cover;
          object-position: center 25%;
        }

        .content { padding: 18px; }
        .content p { margin-bottom: 8px; }
        .teen { background: #e9e2fb; color: #493676; }
        .adult { background: #dceee0; color: #20583e; }

        .doctor-card {
          background: #ffffff;
          border-radius: 16px;
          padding: 16px;
          margin-top: 16px;
          border: 1px solid #c9dfd0;
        }

        .doctor-card h3 { margin-top: 0; color: #153e37; }

        .consultation-price {
          display: block;
          font-size: 28px;
          color: #147d64;
          margin: 10px 0;
        }

        .doctor-card button { width: 100%; }

        .about {
          background: #f1f5e9;
          border-radius: 20px;
          padding: 18px;
        }

        .about h2 { margin-top: 0; }
        .about p { margin-bottom: 0; }

        footer {
          text-align: center;
          padding: 24px 0;
          font-size: 13px;
        }

        footer button {
          display: block;
          margin: 0 auto;
          background: none;
          border: 0;
          color: #147d64;
        }

        footer a { color: #147d64; }

        @media (max-width: 700px) {
          header { margin-bottom: 20px; }
          header strong { font-size: 26px; }

          .hero {
            grid-template-columns: minmax(0, 1fr);
            gap: 16px;
            margin-bottom: 22px;
          }

          h1 { font-size: clamp(34px, 9vw, 44px); }
          p { font-size: 15px; }
          .hero-image { height: 180px; }
          .programmes { gap: 10px; }
          .programmes img { height: 100px; }
          .content { padding: 12px; }
          .content h3 { font-size: 17px; }
          .content p { font-size: 13px; }
          .doctor-card { padding: 12px; }
          .doctor-card button { white-space: normal; }
        }

        @media (max-width: 340px) {
          .programmes { grid-template-columns: 1fr; }
          .programmes img { height: 130px; }
        }
      `}</style>
    </div>
  );
}
