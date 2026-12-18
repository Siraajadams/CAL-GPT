"use client";

import { useState } from "react";

export function calculateAge(
  dob: string,
  now = new Date()
): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) {
    return null;
  }

  const [y, m, d] = dob.split("-").map(Number);
  const birth = new Date(Date.UTC(y, m - 1, d));

  if (
    birth.getUTCFullYear() !== y ||
    birth.getUTCMonth() !== m - 1 ||
    birth.getUTCDate() !== d
  ) {
    return null;
  }

  let age = now.getFullYear() - y;

  if (
    now.getMonth() + 1 < m ||
    (
      now.getMonth() + 1 === m &&
      now.getDate() < d
    )
  ) {
    age--;
  }

  return age >= 0 && age <= 125 ? age : null;
}

export function idDates(
  id: string,
  now = new Date()
): string[] {
  const s = id.replace(/\s/g, "");

  if (!/^\d{13}$/.test(s)) return [];

  let total = 0;

  for (let i = 0; i < 13; i++) {
    let n = Number(s[i]);

    if (i % 2 === 1) {
      n *= 2;
      if (n > 9) n -= 9;
    }

    total += n;
  }

  if (total % 10 !== 0) return [];

  const yy = Number(s.slice(0, 2));

  const century =
    Math.floor(now.getFullYear() / 100) * 100;

  return [
    century + yy,
    century - 100 + yy,
  ]
    .map(
      (y) =>
        `${y}-${s.slice(2, 4)}-${s.slice(4, 6)}`
    )
    .filter(
      (d) => calculateAge(d, now) !== null
    );
}

type Props = {
  dob: string;
  onChange: (value: string) => void;
};

export default function EnrollmentAge({
  dob,
  onChange,
}: Props) {
  const [method, setMethod] =
    useState<"dob" | "id">("dob");

  const [id, setId] = useState("");
  const [candidates, setCandidates] =
    useState<string[]>([]);

  const [message, setMessage] = useState("");

  const age = calculateAge(dob);
  const now = new Date();

  const today =
    `${now.getFullYear()}-` +
    `${String(now.getMonth() + 1).padStart(2, "0")}-` +
    `${String(now.getDate()).padStart(2, "0")}`;

  return (
    <section className="age-entry">
      <h2>1. Your date of birth</h2>

      <p>
        Your age determines the appropriate
        CalGPT health pathway.
      </p>

      <label>
        Identification method

        <select
          value={method}
          onChange={(e) => {
            setMethod(
              e.target.value as "dob" | "id"
            );

            setId("");
            setCandidates([]);
            setMessage("");
            onChange("");
          }}
        >
          <option value="dob">
            Date of birth / Passport holder
          </option>

          <option value="id">
            South African ID number
          </option>
        </select>
      </label>

      {method === "id" && (
        <>
          <label>
            South African ID number

            <input
              value={id}
              inputMode="numeric"
              maxLength={13}
              autoComplete="off"
              placeholder="13-digit ID number"
              onChange={(e) => {
                setId(
                  e.target.value.replace(/\D/g, "")
                );

                setCandidates([]);
                onChange("");
                setMessage("");
              }}
            />
          </label>

          <button
            type="button"
            onClick={() => {
              const dates = idDates(id);

              setId("");
              setCandidates(dates);
              onChange("");

              setMessage(
                dates.length
                  ? "Confirm your date of birth below."
                  : "Invalid ID number. Please enter your date of birth instead."
              );

              if (dates.length === 1) {
                onChange(dates[0]);
              }
            }}
          >
            Calculate date of birth
          </button>

          {message && (
            <p role="status">{message}</p>
          )}

          {candidates.length > 1 && (
            <label>
              Confirm birth year

              <select
                value={dob}
                onChange={(e) =>
                  onChange(e.target.value)
                }
              >
                <option value="">
                  Select date of birth
                </option>

                {candidates.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </label>
          )}

          <small>
            Your ID number is used only in this
            browser to calculate your date of birth.
            It is not saved or transmitted.
          </small>
        </>
      )}

      <label>
        Date of birth

        <input
          type="date"
          value={dob}
          max={today}
          onChange={(e) => {
            onChange(e.target.value);
            setCandidates([]);
            setId("");
            setMessage("");
          }}
        />
      </label>

      {age !== null && (
        <div
          className={
            age >= 12 && age < 18
              ? "result teen"
              : "result"
          }
          role="status"
        >
          <strong>Age: {age} years</strong>

          <p>
            {age < 12
              ? "Programme not available for this age"
              : age < 18
              ? "🌱 Teen health (12–17)"
              : "💚 Adult health (18+)"}
          </p>
        </div>
      )}

      <style jsx>{`
        .age-entry {
          background: #fff;
          color: #153e37;
          border-radius: 20px;
          padding: 16px;
          margin: 0 0 16px;
          box-sizing: border-box;
          color-scheme: light;
        }

        h2 {
          font-size: 20px;
          margin: 0 0 10px;
        }

        p {
          line-height: 1.5;
        }

        label {
          display: block;
          font-weight: 700;
          margin: 12px 0;
        }

        input,
        select,
        button {
          display: block;
          width: 100%;
          box-sizing: border-box;
          font: inherit;
          padding: 12px;
          min-height: 44px;
          border: 1px solid #bac8c3;
          border-radius: 12px;
          margin-top: 6px;
          background: #fff;
          color: #153e37;
        }

        button {
          background: #147d64;
          color: white;
          font-weight: 700;
          cursor: pointer;
        }

        .result {
          background: #e5f2e9;
          border-radius: 12px;
          padding: 14px;
          margin-top: 12px;
        }

        .result p {
          margin: 5px 0 0;
        }

        .teen {
          background: #e9e2fb;
          color: #493676;
        }

        small {
          display: block;
          line-height: 1.5;
          margin-top: 10px;
        }
      `}</style>
    </section>
  );
}
