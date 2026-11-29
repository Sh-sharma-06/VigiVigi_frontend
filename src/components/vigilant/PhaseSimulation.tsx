"use client";

import { useEffect, useState } from "react";
import {
  BadgeCheck,
  Check,
  FileSearch,
  FlaskConical,
  PackageOpen,
  ScanSearch,
} from "lucide-react";

/**
 * Front-page live scan demo — the phase-wise simulation from the earlier
 * build, restored: staggered entrance, pulsing active node, connectors
 * that fill as phases complete, popping checkmarks. Copy kept in simple
 * words on purpose.
 */

const PHASES = [
  { icon: FileSearch, title: "Looking", caption: "Checking what kind of file this is…" },
  { icon: PackageOpen, title: "Opening", caption: "Opening the model's container…" },
  { icon: ScanSearch, title: "Reading", caption: "Looking for code hidden inside…" },
  { icon: FlaskConical, title: "Testing", caption: "Trying it inside a sealed sandbox…" },
  { icon: BadgeCheck, title: "Verdict", caption: "Making the final call…" },
];

const DONE_CAPTION = "All done — the file gets a badge: safe, blocked, or sent to a human.";

const PHASE_MS = 1650;
const DONE_MS = 2900;

export function PhaseSimulation() {
  // 0..4 = phase running, 5 = everything complete, then loops
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const delay = phase === PHASES.length ? DONE_MS : PHASE_MS;
    const t = setTimeout(
      () => setPhase((p) => (p + 1) % (PHASES.length + 1)),
      delay
    );
    return () => clearTimeout(t);
  }, [phase]);

  const allDone = phase === PHASES.length;
  const progress = Math.min(100, (phase / PHASES.length) * 100);

  return (
    <div
      className={`glass relative w-full overflow-hidden rounded-3xl px-6 pb-5 pt-4 transition-[border-color,box-shadow] duration-700 ${
        allDone
          ? "border-emerald-300/25 shadow-[0_0_50px_-18px_rgba(152,179,209,0.55),inset_0_1px_0_rgba(255,255,255,0.16)]"
          : ""
      }`}
      aria-label="Live scan demo"
    >
      {/* soft sweeping light while the scan is running */}
      {!allDone && (
        <span
          aria-hidden
          className="vil-demo-scan pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-[#c8a2c8]/[0.07] to-transparent"
        />
      )}

      {/* header */}
      <div className="relative flex items-center gap-2">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#98b3d1]/60 [animation-duration:1.8s]" />
          <span
            className={`relative inline-flex h-2 w-2 rounded-full transition-colors duration-500 ${
              allDone
                ? "bg-emerald-300 shadow-[0_0_10px_rgba(152,179,209,0.9)]"
                : "bg-[#98b3d1] shadow-[0_0_8px_rgba(152,179,209,0.9)]"
            }`}
          />
        </span>
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#c8a2c8]">
          {allDone ? "Demo complete" : "Live scan demo"}
        </span>
        <span
          key={allDone ? "done" : phase}
          className="animate-fade-in ml-auto font-mono text-[11px] text-[#e5e1ec]/40"
        >
          {allDone ? "5 / 5" : `Step ${phase + 1} of 5`}
        </span>
      </div>

      {/* overall progress rail */}
      <div className="relative mt-3 h-[3px] overflow-hidden rounded-full bg-white/[0.07]">
        <div
          className={`h-full rounded-full transition-[width] duration-700 ease-out ${
            allDone
              ? "bg-gradient-to-r from-emerald-400 via-emerald-300 to-[#e5e1ec] shadow-[0_0_10px_rgba(152,179,209,0.65)]"
              : "bg-gradient-to-r from-[#98b3d1] via-[#c8a2c8] to-[#e5e1ec] shadow-[0_0_10px_rgba(200,162,200,0.55)]"
          }`}
          style={{ width: `${progress}%` }}
        />
        {!allDone && (
          <span
            aria-hidden
            className="vil-rail-sheen absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/50 to-transparent"
          />
        )}
      </div>

      {/* stepper */}
      <div className="relative mt-4 flex items-start">
        {PHASES.map((p, i) => {
          const done = i < phase;
          const active = i === phase;
          const Icon = p.icon;
          return (
            <div key={p.title} className="flex min-w-0 flex-1 items-start last:flex-none">
              <div
                className="stagger-in flex w-[64px] shrink-0 flex-col items-center gap-1.5"
                style={{ animationDelay: `${i * 90}ms` }}
              >
                <div className="relative">
                  {/* rotating dashed halo on the running phase */}
                  {active && (
                    <span
                      aria-hidden
                      className="vil-orbit !-inset-[6px] !border-[#c8a2c8]/55"
                      style={{ animationDuration: "3.4s" }}
                    />
                  )}
                  {/* breathing ping halo */}
                  {active && (
                    <span
                      aria-hidden
                      className="absolute inset-0 animate-ping rounded-full bg-[#98b3d1]/25 [animation-duration:1.9s]"
                    />
                  )}
                  <span
                    className={`relative grid h-9 w-9 place-items-center rounded-full border transition-all duration-500 ${
                      done
                        ? "border-emerald-300/40 bg-emerald-400/15 text-emerald-200 shadow-[0_0_14px_rgba(152,179,209,0.35)]"
                        : active
                          ? "border-[#98b3d1]/60 bg-[#98b3d1]/15 text-[#c8a2c8] shadow-[0_0_20px_rgba(152,179,209,0.55),inset_0_1px_0_rgba(255,255,255,0.15)]"
                          : "border-white/[0.14] bg-white/[0.05] text-[#e5e1ec]/55"
                    }`}
                  >
                    {done ? (
                      <Check size={15} strokeWidth={2.5} className="animate-pop" />
                    ) : (
                      <Icon
                        size={15}
                        strokeWidth={1.9}
                        className={active ? "vil-breathe" : ""}
                      />
                    )}
                  </span>
                </div>
                <span
                  className={`text-[10.5px] leading-none transition-colors duration-300 ${
                    active
                      ? "font-semibold text-[#e5e1ec]"
                      : done
                        ? "font-medium text-[#e5e1ec]/60"
                        : "text-[#e5e1ec]/45"
                  }`}
                >
                  {p.title}
                </span>
              </div>

              {/* connector — fills as the phase completes, then carries a sheen */}
              {i < PHASES.length - 1 && (
                <div className="relative mt-[18px] h-[2px] min-w-3 flex-1 overflow-hidden rounded-full bg-white/[0.09]">
                  <div
                    className={`relative h-full rounded-full bg-gradient-to-r from-[#98b3d1] to-[#c8a2c8] shadow-[0_0_8px_rgba(152,179,209,0.6)] transition-[width] duration-700 ease-out ${
                      i < phase ? "vil-connector-glow" : ""
                    }`}
                    style={{ width: i < phase ? "100%" : "0%" }}
                  >
                    {i < phase && (
                      <span
                        aria-hidden
                        className="vil-connector-sheen absolute inset-0 rounded-full"
                      />
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* simple-words caption */}
      <p
        key={allDone ? "done" : phase}
        className="vil-caption relative mt-4 text-center text-[13px] leading-5 text-[#e5e1ec]/70"
      >
        {allDone ? DONE_CAPTION : PHASES[phase].caption}
      </p>
    </div>
  );
}
