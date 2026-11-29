import { useState, type KeyboardEvent } from "react";
import "./_group.css";

type Section = "progress" | "workouts" | "film" | "messaging";

const sections: Array<{ id: Section; label: string }> = [
  { id: "progress", label: "Progress" },
  { id: "workouts", label: "Workouts" },
  { id: "film", label: "Film" },
  { id: "messaging", label: "Messaging" },
];

const previews: Record<Section, { eyebrow: string; title: string; detail: string }> = {
  progress: {
    eyebrow: "SHOOTING COHORT",
    title: "Your progress, in focus.",
    detail: "Track the work behind every made shot.",
  },
  workouts: {
    eyebrow: "SHOOTING COHORT",
    title: "Next up: form & finish.",
    detail: "A focused session is ready when you are.",
  },
  film: {
    eyebrow: "SHOOTING COHORT",
    title: "Review your latest reps.",
    detail: "Small details make a cleaner release.",
  },
  messaging: {
    eyebrow: "SHOOTING COHORT",
    title: "Your coach is in your corner.",
    detail: "Two new notes are waiting for you.",
  },
};

export function ReferenceAligned() {
  const [activeSection, setActiveSection] = useState<Section>("progress");
  const activePreview = previews[activeSection];

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const currentIndex = sections.findIndex(({ id }) => id === activeSection);
    let nextIndex = currentIndex;

    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % sections.length;
    else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + sections.length) % sections.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = sections.length - 1;
    else return;

    event.preventDefault();
    setActiveSection(sections[nextIndex].id);
    document.getElementById(`cohort-tab-${sections[nextIndex].id}`)?.focus();
  }

  return (
    <main className="cohort-reference">
      <section className="cohort-reference__surface" aria-label="Shooting Cohort section preview">
        <div className="cohort-reference__header">
          <span className="cohort-reference__mark" aria-hidden="true">P</span>
          <div>
            <p className="cohort-reference__eyebrow">PLAYR1 <span>/</span> SHOOTING COHORT</p>
            <h1 className="cohort-reference__heading">Your training space</h1>
          </div>
        </div>

        <div
          className="cohort-reference__tabs"
          role="tablist"
          aria-label="Shooting Cohort sections"
          onKeyDown={handleKeyDown}
        >
          {sections.map(({ id, label }) => (
            <button
              key={id}
              id={`cohort-tab-${id}`}
              type="button"
              role="tab"
              aria-selected={activeSection === id}
              aria-controls="cohort-section-preview"
              tabIndex={activeSection === id ? 0 : -1}
              onClick={() => setActiveSection(id)}
              className={`cohort-reference__tab${activeSection === id ? " is-active" : ""}`}
            >
              <span>{label}</span>
              {id === "messaging" && (
                <span className="cohort-reference__badge" aria-label="2 unread messages">2</span>
              )}
            </button>
          ))}
        </div>

        <div
          id="cohort-section-preview"
          className="cohort-reference__preview"
          role="tabpanel"
          aria-labelledby={`cohort-tab-${activeSection}`}
          tabIndex={0}
        >
          <div>
            <p className="cohort-reference__preview-eyebrow">{activePreview.eyebrow}</p>
            <h2>{activePreview.title}</h2>
            <p className="cohort-reference__detail">{activePreview.detail}</p>
          </div>
          <span className="cohort-reference__index" aria-hidden="true">
            0{sections.findIndex(({ id }) => id === activeSection) + 1}<span> / 04</span>
          </span>
        </div>
      </section>
      <style>{`
        .cohort-reference {
          box-sizing: border-box;
          min-height: 220px;
          width: 100%;
          padding: 24px 22px 20px;
          color: #f4f2ee;
          background: #080808;
          font-family: 'DM Sans', sans-serif;
        }
        .cohort-reference * { box-sizing: border-box; }
        .cohort-reference__surface {
          width: 100%;
          max-width: 896px;
          margin: 0 auto;
        }
        .cohort-reference__header {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 17px;
        }
        .cohort-reference__mark {
          display: grid;
          width: 28px;
          height: 28px;
          place-items: center;
          border-radius: 8px;
          color: #fff;
          background: #e96a2c;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 19px;
          line-height: 1;
        }
        .cohort-reference__eyebrow,
        .cohort-reference__heading,
        .cohort-reference__preview-eyebrow,
        .cohort-reference__preview h2,
        .cohort-reference__detail { margin: 0; }
        .cohort-reference__eyebrow {
          color: #77736e;
          font-size: 8px;
          font-weight: 700;
          letter-spacing: .13em;
          line-height: 1.25;
        }
        .cohort-reference__eyebrow span { padding: 0 3px; color: #4a4742; }
        .cohort-reference__heading {
          margin-top: 2px;
          color: #f4f2ee;
          font-size: 13px;
          font-weight: 700;
          letter-spacing: -.025em;
        }
        .cohort-reference__tabs {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 0;
          padding: 0;
          border-bottom: 1px solid rgba(255,255,255,.14);
          background: transparent;
        }
        .cohort-reference__tab {
          position: relative;
          display: inline-flex;
          min-width: 0;
          min-height: 32px;
          flex: 1 1 0;
          align-items: center;
          justify-content: center;
          gap: 4px;
          padding: 0 5px;
          border: 0;
          border-radius: 0;
          color: #77736e;
          background: transparent;
          font: 600 10px/1 'DM Sans', sans-serif;
          letter-spacing: -.015em;
          white-space: nowrap;
          cursor: pointer;
          transition: color 150ms ease, background-color 150ms ease, transform 150ms ease;
        }
        .cohort-reference__tab:hover { color: #fff; }
        .cohort-reference__tab:active { transform: translateY(1px); }
        .cohort-reference__tab.is-active {
          color: #fff;
          background: transparent;
          font-weight: 700;
        }
        .cohort-reference__tab.is-active::after {
          position: absolute;
          right: 50%;
          bottom: -1px;
          left: 50%;
          width: 24px;
          height: 2px;
          border-radius: 2px;
          background: #f36b2a;
          content: "";
          transform: translateX(-50%);
        }
        .cohort-reference__tab:focus-visible,
        .cohort-reference__preview:focus-visible {
          outline: 2px solid #f36b2a;
          outline-offset: 2px;
        }
        .cohort-reference__badge {
          display: inline-grid;
          width: 14px;
          height: 14px;
          flex: 0 0 14px;
          place-items: center;
          border-radius: 50%;
          color: #fff;
          background: #d94d42;
          font-size: 8px;
          font-weight: 700;
          line-height: 1;
        }
        .cohort-reference__preview {
          display: flex;
          min-height: 50px;
          align-items: flex-end;
          justify-content: space-between;
          gap: 12px;
          padding: 12px 4px 0;
        }
        .cohort-reference__preview-eyebrow {
          color: #77736e;
          font-size: 7px;
          font-weight: 700;
          letter-spacing: .14em;
        }
        .cohort-reference__preview h2 {
          margin-top: 3px;
          color: #f4f2ee;
          font-family: 'Bebas Neue', sans-serif;
          font-size: 20px;
          font-weight: 400;
          letter-spacing: .015em;
          line-height: 1.05;
        }
        .cohort-reference__detail {
          margin-top: 3px;
          color: #9b9791;
          font-size: 9px;
          line-height: 1.3;
        }
        .cohort-reference__index {
          padding-bottom: 2px;
          color: #e96a2c;
          font-family: 'JetBrains Mono', monospace;
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
        }
        .cohort-reference__index span { color: #aaa69f; font-size: 8px; }
        @media (max-width: 380px) {
          .cohort-reference { padding-right: 14px; padding-left: 14px; }
          .cohort-reference__tab { padding: 0 2px; font-size: 9px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .cohort-reference__tab { transition: none; }
        }
      `}</style>
    </main>
  );
}
