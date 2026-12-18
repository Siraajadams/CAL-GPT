"use client";

type Props = {
  onEnroll: () => void;
  onLogin: () => void;
  onReset: () => void;
  onInstall: () => void;
  onConsultation: () => void;
  isStandalone: boolean;
};

export default function CalGPTLanding({ onEnroll, onLogin, onReset, onInstall, onConsultation, isStandalone }: Props) {
  const features = [
    ["📸", "Food AI", "Explore the food you eat.", "#FBE6D3"],
    ["🌿", "Healthy movement", "Enjoy everyday activity.", "#DCEEE0"],
    ["🌙", "Better sleep", "Support rest and wellbeing.", "#E9E2FB"],
    ["💚", "My health journey", "Personalised health support.", "#E0EDFB"],
  ];
  return (
    <div className="cg">
      <header><div><strong>✳ CalGPT</strong><small>Feel good. Live well.</small></div><button className="outline" onClick={onLogin}>Login</button></header>
      <section className="hero">
        <div><small>HEALTH AT EVERY STAGE</small><h1>Be healthy.<br/><span>Be yourself.</span></h1><p>Your health journey is unique. We're here to support you with nutrition, wellbeing and professional healthcare.</p>
          <button className="primary" onClick={onEnroll}>First-time enrolment (18+)</button>
          <button className="outline wide" onClick={onLogin}>Already a member? Login</button>
        </div>
        <div className="photo" role="img" aria-label="Wellbeing and healthy everyday habits"><b>Small habits. Better health.</b></div>
      </section>
      <h2>Health for every generation</h2>
      <section className="two">
        <article className="teen"><div className="emoji">🌱</div><small>AGES 12–17</small><h3>Teen health</h3><p>Grow with confidence. Support your nutrition, sleep, wellbeing and healthy development.</p><small>Dedicated adolescent clinical programme under development.</small></article>
        <article className="adult"><div className="emoji">💚</div><small>AGES 18+</small><h3>Adult health</h3><p>Personalised nutrition, metabolic health and medical weight management support.</p><button className="outline" onClick={onEnroll}>Get started →</button></article>
      </section>
      <section className="doctor"><div className="emoji">🩺</div><div><h2>Meet your doctor.</h2><p>Professional advice. Personalised care. Speak to a doctor about your health and treatment options.</p><button className="lime" onClick={onConsultation}>Doctor consultation →</button></div></section>
      <h2>Small habits. Better health.</h2>
      <section className="features">{features.map(([icon,title,description,color]) => <article key={title} style={{background:color}}><div className="emoji">{icon}</div><h3>{title}</h3><p>{description}</p></article>)}</section>
      <section className="about"><h2>About CalGPT</h2><p>CalGPT brings together AI, nutrition education, healthy habits and professional healthcare to support individuals and families.</p></section>
      <footer><button onClick={onReset}>Forgot / reset password</button><button onClick={onInstall}>{isStandalone ? "CalGPT is installed" : "Download app icon"}</button><p>CalGPT · Videomed</p><a href="/privacy-policy">Privacy Policy</a> · <a href="/terms-and-conditions">Terms &amp; Conditions</a></footer>
      <style jsx>{`
        .cg {background:#FFFAF2;color:#153E37;min-height:100vh;padding:clamp(18px,4vw,48px);box-sizing:border-box;}
        .cg * {box-sizing:border-box;}
        header,section,footer,.cg > h2 {max-width:1100px;margin-left:auto;margin-right:auto;}
        header {display:flex;justify-content:space-between;align-items:center;margin-bottom:40px;gap:12px;}
        header strong {font-size:30px;letter-spacing:-1px;display:block;}
        small {color:inherit;font-weight:700;line-height:1.5;}
        header small,.hero small {color:#147D64;}
        .hero {display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:32px;margin-bottom:42px;}
        h1 {font-size:clamp(42px,6vw,76px);line-height:1.05;letter-spacing:-2px;margin:18px 0;}
        h1 span {color:#147D64;}
        p {line-height:1.65;}
        .hero p {font-size:18px;color:#536A61;}
        button {font:inherit;font-weight:700;cursor:pointer;border-radius:999px;padding:13px 20px;}
        button:focus-visible,a:focus-visible {outline:3px solid #7356A8;outline-offset:4px;}
        .primary,.wide,.lime {display:block;width:100%;margin-top:12px;padding:16px;}
        .primary {background:#147D64;color:white;border:1px solid #147D64;}
        .outline {background:transparent;color:#147D64;border:1px solid #147D64;}
        .photo {min-height:360px;border-radius:32px;background:#DCEEE0 url('/images/calgpt-hero.jpg') center/cover;display:flex;align-items:flex-end;padding:24px;}
        .photo b {background:#FFFAF2;border-radius:20px;padding:16px;}
        .two,.features {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin-bottom:32px;}
        article,.about {padding:24px;border-radius:26px;}
        .teen {background:#E9E2FB;color:#493676;}
        .adult {background:#DCEEE0;color:#20583E;}
        .emoji {font-size:36px;}
        .doctor {display:flex;align-items:center;gap:24px;background:#153E37;color:white;border-radius:30px;padding:30px;margin-bottom:32px;}
        .doctor h2 {margin:0;}
        .lime {background:#DCF9A3;color:#153E37;border:0;}
        .features {grid-template-columns:repeat(4,minmax(0,1fr));}
        .about {background:#F1F5E9;}
        footer {text-align:center;padding:24px 0;font-size:14px;}
        footer button {display:block;margin:8px auto;background:transparent;color:#147D64;border:0;}
        footer a {color:#147D64;}
        @media(max-width:700px){.hero{grid-template-columns:1fr;gap:20px;}.photo{min-height:250px;}.features{grid-template-columns:repeat(2,minmax(0,1fr));}article{padding:17px;}.doctor{padding:22px;gap:14px;}}
        @media(max-width:360px){.two,.features{grid-template-columns:1fr;}}
      `}</style>
    </div>
  );
}
