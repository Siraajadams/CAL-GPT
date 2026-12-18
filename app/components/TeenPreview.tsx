"use client";

export default function TeenPreview({
  onBack,
}: {
  onBack: () => void;
}) {
  const topics = [
    {
      icon: "🥗",
      title: "Food and nutrition",
      body: "Explore a variety of foods and regular meals that support growth.",
      color: "#FBE6D3",
    },
    {
      icon: "🌿",
      title: "Movement",
      body: "Find enjoyable activities and move at your own pace.",
      color: "#DCEEE0",
    },
    {
      icon: "🌙",
      title: "Sleep",
      body: "Build a comfortable bedtime routine and allow enough time for rest.",
      color: "#E9E2FB",
    },
    {
      icon: "💚",
      title: "Wellbeing",
      body: "Talk with a trusted adult or healthcare professional when you need support.",
      color: "#E0EDFB",
    },
  ];

  return (
    <section className="teen-dashboard">
      <header>
        <strong>✳ CalGPT</strong>
        <small>Feel good. Live well.</small>
      </header>

      <p className="demo">
        TEST MODE — fictional data only
      </p>

      <h1>My CalGPT</h1>

      <p>Teen health · Ages 12–17</p>

      <div className="welcome">
        <h2>Welcome to your health journey!</h2>
        <p>
          Your health journey is about wellbeing,
          confidence and healthy development.
        </p>
      </div>

      <h2>My wellbeing</h2>

      <div className="features">
        {topics.map((topic) => (
          <article
            key={topic.title}
            style={{ background: topic.color }}
          >
            <span className="emoji">
              {topic.icon}
            </span>

            <h3>{topic.title}</h3>

            <p>{topic.body}</p>
          </article>
        ))}
      </div>

      <article className="doctor">
        <span className="emoji">🩺</span>

        <h2>My doctor</h2>

        <p>
          Professional adolescent healthcare,
          assessment and follow-up.
        </p>

        <p>
          Doctor booking will become available
          after the adolescent clinical pathway
          is approved.
        </p>

        <button type="button" disabled>
          Booking not yet available
        </button>
      </article>

      <p className="notice">
        No patient record, account or appointment
        is created by this preview.
      </p>

      <button
        className="back"
        type="button"
        onClick={onBack}
      >
        Back to CalGPT
      </button>

      <style jsx>{`
        .teen-dashboard {
          background: #fffaf2;
          color: #153e37;
          min-height: 100dvh;
          padding: 16px;
          max-width: 600px;
          margin: auto;
          box-sizing: border-box;
          color-scheme: light;
        }

        header strong {
          display: block;
          font-size: 28px;
        }

        header small {
          color: #147d64;
        }

        h1 {
          font-size: 30px;
          margin-bottom: 4px;
        }

        h2 {
          font-size: 21px;
        }

        h3 {
          font-size: 17px;
          margin: 8px 0;
        }

        p {
          font-size: 14px;
          line-height: 1.6;
        }

        .demo {
          background: #e9e2fb;
          color: #493676;
          padding: 10px;
          border-radius: 12px;
          font-weight: 700;
        }

        .welcome {
          background: #153e37;
          color: white;
          border-radius: 20px;
          padding: 18px;
          margin-top: 20px;
        }

        .features {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 12px;
        }

        .features article {
          padding: 14px;
          border-radius: 18px;
          overflow-wrap: anywhere;
        }

        .emoji {
          font-size: 28px;
        }

        .doctor {
          background: #e9e2fb;
          color: #493676;
          border-radius: 18px;
          padding: 16px;
          margin-top: 16px;
        }

        button {
          display: block;
          width: 100%;
          min-height: 46px;
          border: 0;
          border-radius: 28px;
          font: inherit;
          font-weight: 700;
          padding: 12px;
        }

        button:disabled {
          background: #ddd5ed;
          color: #493676;
        }

        .back {
          background: #147d64;
          color: white;
          cursor: pointer;
        }

        .notice {
          font-size: 12px;
        }
      `}</style>
    </section>
  );
}
