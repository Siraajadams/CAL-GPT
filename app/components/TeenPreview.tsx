"use client";

import { useState } from "react";

export default function TeenPreview({
  onBack,
}: {
  onBack: () => void;
}) {
  const [step, setStep] = useState<
    "dashboard" | "booking" | "review" | "complete"
  >("dashboard");

  const [consultation, setConsultation] = useState("");
  const [reason, setReason] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [guardian, setGuardian] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);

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

  const today = new Date().toLocaleDateString(
    "en-CA",
    { timeZone: "Africa/Johannesburg" }
  );

  function resetBooking() {
    setConsultation("");
    setReason("");
    setDate("");
    setTime("");
    setGuardian("");
    setAcknowledged(false);
    setStep("dashboard");
  }

  return (
    <section className="teen-dashboard">

      <header>
        <strong>✳ CalGPT</strong>
        <small>Feel good. Live well.</small>
      </header>

      <p className="demo">
        TEST MODE — fictional data only
      </p>

      {step === "dashboard" && (
        <>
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

            <button
              className="primary"
              type="button"
              onClick={() => setStep("booking")}
            >
              Book a doctor — Test
            </button>

          </article>
        </>
      )}

      {step === "booking" && (
        <>
          <h1>Book a doctor</h1>

          <p>Adolescent GP consultation preview</p>

          <div className="card">

            <h2>Patient details</h2>

            <label>Patient name</label>
            <input
              value="Fictional Teen Patient"
              readOnly
            />

            <label>Age</label>
            <input value="15 years" readOnly />

          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();

              if (
                !consultation ||
                !reason ||
                !date ||
                !time ||
                !guardian
              ) {
                return;
              }

              setStep("review");
            }}
          >

            <div className="card">

              <h2>Consultation information</h2>

              <label>Consultation type</label>

              <select
                required
                value={consultation}
                onChange={(e) =>
                  setConsultation(e.target.value)
                }
              >
                <option value="">
                  Select consultation type
                </option>

                <option>New GP consultation</option>

                <option>GP follow-up consultation</option>

                <option>
                  General adolescent health consultation
                </option>

                <option>
                  Existing medication review
                </option>

              </select>

              <label>Reason for consultation</label>

              <select
                value={reason}
                required
                onChange={(e) =>
                  setReason(e.target.value)
                }
              >
                <option value="">
                  Select a fictional reason
                </option>

                <option>General health concern</option>
                <option>Sleep concerns</option>
                <option>Emotional wellbeing</option>
                <option>Growth and development</option>
                <option>Skin concerns</option>
                <option>Sports or movement concerns</option>
                <option>Existing medical condition</option>
                <option>GP follow-up</option>
                <option>Other medical concern</option>

              </select>

            </div>

            <div className="card">

              <h2>Appointment details</h2>

              <label>Preferred date</label>

              <input
                type="date"
                min={today}
                required
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setTime("");
                }}
              />

              <label>Sample appointment time</label>

              <select
                required
                disabled={!date}
                value={time}
                onChange={(e) =>
                  setTime(e.target.value)
                }
              >
                <option value="">
                  Select time
                </option>

                <option>09:00</option>
                <option>09:30</option>
                <option>10:00</option>
                <option>10:30</option>
                <option>11:00</option>
                <option>11:30</option>
                <option>14:00</option>
                <option>14:30</option>
                <option>15:00</option>
                <option>15:30</option>

              </select>

              <small>
                These are demonstration slots,
                not actual doctor availability.
              </small>

              <label>
                Parent or guardian attendance
              </label>

              <select
                required
                value={guardian}
                onChange={(e) =>
                  setGuardian(e.target.value)
                }
              >
                <option value="">
                  Select an option
                </option>

                <option>Parent attending</option>
                <option>Guardian attending</option>
                <option>To be discussed with clinician</option>

              </select>

            </div>

            <button
              type="submit"
              className="primary"
            >
              Review consultation
            </button>

          </form>

          <button
            className="secondary"
            onClick={resetBooking}
          >
            Cancel booking
          </button>

        </>
      )}

      {step === "review" && (
        <>

          <h1>Consultation summary</h1>

          <div className="card">

            <div className="summary-row">
              <span>Patient</span>
              <strong>Fictional Teen Patient</strong>
            </div>

            <div className="summary-row">
              <span>Age</span>
              <strong>15 years</strong>
            </div>

            <div className="summary-row">
              <span>Consultation</span>
              <strong>{consultation}</strong>
            </div>

            <div className="summary-row">
              <span>Reason</span>
              <strong>{reason}</strong>
            </div>

            <div className="summary-row">
              <span>Date</span>
              <strong>{date}</strong>
            </div>

            <div className="summary-row">
              <span>Time</span>
              <strong>{time}</strong>
            </div>

            <div className="summary-row">
              <span>Attendance</span>
              <strong>{guardian}</strong>
            </div>

          </div>

          <div className="card">

            <h2>Test payment</h2>

            <p>
              No payment will be processed.
            </p>

            <label className="checkbox">
              <input
                type="checkbox"
                checked={acknowledged}
                onChange={(e) =>
                  setAcknowledged(e.target.checked)
                }
              />

              I acknowledge this is a fictional
              booking demonstration.
            </label>

          </div>

          <button
            className="primary"
            disabled={!acknowledged}
            onClick={() => setStep("complete")}
          >
            Confirm test booking
          </button>

          <button
            className="secondary"
            onClick={() => setStep("booking")}
          >
            Edit consultation
          </button>

        </>
      )}

      {step === "complete" && (
        <div className="card success">

          <span className="emoji">✅</span>

          <h1>Test booking successful</h1>

          <p>{consultation}</p>

          <h2>{date} at {time}</h2>

          <p>
            Your fictional booking workflow
            has been completed.
          </p>

          <p>
            No real appointment, patient record,
            payment or referral was created.
          </p>

          <button
            className="primary"
            onClick={resetBooking}
          >
            Return to dashboard
          </button>

        </div>
      )}

      <p className="notice">
        Fictional demonstration only.
        Live adolescent consultations require
        an appropriate clinical and consent pathway.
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
          font-family: Arial, sans-serif;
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

        .card {
          background: white;
          border: 1px solid #e2e9e4;
          padding: 18px;
          border-radius: 20px;
          margin-top: 16px;
          margin-bottom: 16px;
        }

        label {
          display: block;
          font-size: 14px;
          font-weight: 600;
          margin-top: 14px;
        }

        input,
        select {
          display: block;
          width: 100%;
          border: 1px solid #cbd5d1;
          border-radius: 12px;
          padding: 13px;
          box-sizing: border-box;
          background: white;
          color: #153e37;
          margin-top: 6px;
          margin-bottom: 12px;
          font-size: 16px;
        }

        input[readonly] {
          background: #f0f5f1;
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
          margin-top: 12px;
          cursor: pointer;
          box-sizing: border-box;
        }

        button:disabled {
          background: #ddd5ed;
          color: #493676;
          cursor: not-allowed;
        }

        .primary {
          background: #147d64;
          color: white;
        }

        .secondary {
          background: #e4eee8;
          color: #153e37;
        }

        .back {
          background: #153e37;
          color: white;
        }

        .notice {
          font-size: 12px;
          margin-top: 20px;
        }

        .summary-row {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          padding: 14px 0;
          border-bottom: 1px solid #e2e9e4;
          font-size: 14px;
        }

        .summary-row strong {
          text-align: right;
          overflow-wrap: anywhere;
        }

        .checkbox {
          display: flex;
          gap: 10px;
          align-items: flex-start;
          line-height: 1.5;
        }

        .checkbox input {
          width: 20px;
          height: 20px;
          flex-shrink: 0;
          margin: 0;
        }

        .success {
          text-align: center;
          background: #dceee0;
        }
      `}</style>

    </section>
  );
}
