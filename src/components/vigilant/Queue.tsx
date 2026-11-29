"use client";

import React, { useMemo } from "react";
import { ShieldX, Eye, ShieldCheck, BadgeCheck, AlertTriangle, Clock, Loader2, Search, Plus, X } from "lucide-react";
import { useVigilant, effectiveStatus, triageCounts, type EffectiveStatus } from "@/lib/vigilant/store";
import { FORMAT_TAG_COLOR, SAMPLE_TRIGGERS } from "@/lib/vigilant/data";
import { Donut, ProgressRing, ShieldMark, fmtSize, truncSha } from "./bits";

const PILL_TABS = [
  { id: "all", label: "All" },
  { id: "blocked", label: "Blocked" },
  { id: "review", label: "Needs Review" },
  { id: "clean", label: "Clean" },
] as const;

const SEGMENTS: { id: EffectiveStatus; label: string; color: string; key: "malicious" | "review" | "clean" | "error" }[] = [
  { id: "malicious", label: "Hard Blocked", color: "#bac1cc", key: "malicious" },
  { id: "review", label: "Needs Review", color: "#c8a2c8", key: "review" },
  { id: "clean", label: "No Threats", color: "#98b3d1", key: "clean" },
  { id: "error", label: "Scan Error", color: "#8b96a6", key: "error" },
];

export function Queue() {
  const artifacts = useVigilant((s) => s.artifacts);
  const allow = useVigilant((s) => s.allowlisted);
  const search = useVigilant((s) => s.search);
  const setSearch = useVigilant((s) => s.setSearch);
  const filterPill = useVigilant((s) => s.filterPill);
  const setFilterPill = useVigilant((s) => s.setFilterPill);
  const segmentFilter = useVigilant((s) => s.segmentFilter);
  const setSegmentFilter = useVigilant((s) => s.setSegmentFilter);
  const hoverSegment = useVigilant((s) => s.hoverSegment);
  const setHoverSegment = useVigilant((s) => s.setHoverSegment);
  const selectedId = useVigilant((s) => s.selectedId);
  const select = useVigilant((s) => s.select);
  const scanRuns = useVigilant((s) => s.scanRuns);
  const setIntakeOpen = useVigilant((s) => s.setIntakeOpen);
  const clearQueue = useVigilant((s) => s.clearQueue);

  const counts = triageCounts(artifacts, allow);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return artifacts.filter((a) => {
      const st = effectiveStatus(a, allow);
      if (needle && !(a.name.toLowerCase().includes(needle) || a.sha256.toLowerCase().includes(needle) || a.format.toLowerCase().includes(needle))) return false;
      if (segmentFilter) {
        if (segmentFilter === "review") return st === "review" || st === "allowlisted";
        return st === segmentFilter;
      }
      if (filterPill === "blocked") return st === "malicious";
      if (filterPill === "review") return st === "review" || st === "allowlisted";
      if (filterPill === "clean") return st === "clean";
      return true;
    });
  }, [artifacts, allow, search, filterPill, segmentFilter]);

  const pillCounts = useMemo(() => {
    const map: Record<string, number> = { all: artifacts.length, blocked: 0, review: 0, clean: 0 };
    for (const a of artifacts) {
      const st = effectiveStatus(a, allow);
      if (st === "malicious") map.blocked++;
      else if (st === "review" || st === "allowlisted") map.review++;
      else if (st === "clean") map.clean++;
    }
    return map;
  }, [artifacts, allow]);

  return (
    <aside className="glass-deep flex min-h-0 w-full flex-1 flex-col overflow-hidden" aria-label="Artifact queue">
      {/* Brand block — matches reference sidebar */}
      <div className="flex items-center gap-2.5 px-5 pb-3.5 pt-5">
        <ShieldMark size={28} status='clean' />
        <span className="text-[21px] font-semibold tracking-tight text-white">Vigilant</span>
        <button
          className="ml-auto grid h-8 w-8 place-items-center rounded-full border border-fuchsia-300/25 bg-fuchsia-500/10 text-[#c8a2c8] transition hover:bg-fuchsia-500/25"
          onClick={() => setIntakeOpen(true)}
          title="Upload file / HF URL"
        >
          <Plus size={15} />
        </button>
      </div>
      <div className="mx-5 h-px bg-gradient-to-r from-white/35 via-white/12 to-transparent" />

      <div className="px-5 pb-2.5 pt-4">
        <span className="glass-pill">Modular Analysis</span>
      </div>

      {/* Search */}
      <div className="px-4">
        <div className="inset-panel flex items-center gap-2 px-3 py-2.5">
          <Search size={13} className="shrink-0 text-[#93a0b0]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Name, SHA-256, format…"
            className="w-full bg-transparent text-[14px] text-[#efeaf2] outline-none placeholder:text-[#7c8798]"
            aria-label="Search artifacts"
          />
          {search && (
            <button onClick={() => setSearch("")} className="text-[#93a0b0] hover:text-white" aria-label="Clear search">
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      {/* Filter pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto px-4 py-3">
        {PILL_TABS.map((p) => (
          <button
            key={p.id}
            onClick={() => { setFilterPill(p.id); setSegmentFilter(null); }}
            className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-medium transition-all ${
              filterPill === p.id && !segmentFilter
                ? "border border-fuchsia-300/40 bg-fuchsia-500/15 text-[#efeaf2] shadow-[0_4px_14px_-6px_rgba(200,162,200,0.8)]"
                : "border border-white/10 bg-white/[0.04] text-[#93a0b0] hover:border-fuchsia-300/25 hover:text-[#e5e1ec]"
            }`}
          >
            {p.label}
            <span className={`rounded-full px-1 text-[10.5px] font-bold ${filterPill === p.id && !segmentFilter ? "bg-fuchsia-400/30 text-white" : "bg-white/10 text-[#a9b2c1]"}`}>
              {pillCounts[p.id]}
            </span>
          </button>
        ))}
      </div>

      {/* Triage distribution: donut + segmented bar */}
      <div className="mx-4 mb-4 flex items-center gap-3.5 rounded-2xl border border-white/[0.07] bg-black/25 p-3.5">
        <Donut
          size={92}
          thickness={16}
          segments={[
            { value: counts.malicious, color: "#bac1cc" },
            { value: counts.review, color: "#c8a2c8" },
            { value: counts.clean, color: "#98b3d1" },
            { value: counts.error, color: "#8b96a6" },
          ]}
          center={
            <div className="text-center">
              <div className="text-base font-bold leading-none text-white">{counts.total}</div>
              <div className="text-[9.5px] uppercase tracking-wider text-[#93a0b0]">files</div>
            </div>
          }
        />
        <div className="min-w-0 flex-1">
          <div
            className="flex h-3.5 w-full overflow-hidden rounded-full border border-white/10"
            role="figure"
            aria-label="Batch triage distribution"
            onMouseLeave={() => setHoverSegment(null)}
          >
            {SEGMENTS.map((seg) => {
              const n = counts[seg.key];
              if (n === 0) return null;
              return (
                <button
                  key={seg.id}
                  className="h-full transition-all first:rounded-l-full last:rounded-r-full"
                  style={{
                    width: `${(n / (counts.total || 1)) * 100}%`,
                    background: seg.color,
                    opacity: hoverSegment && hoverSegment !== seg.id ? 0.35 : 1,
                    boxShadow: hoverSegment === seg.id ? `0 0 12px ${seg.color}` : undefined,
                  }}
                  onMouseEnter={() => setHoverSegment(seg.id)}
                  onClick={() => setSegmentFilter(segmentFilter === seg.id ? null : seg.id)}
                  title={`${seg.label}: ${n} (${counts.pct[seg.key]})`}
                  aria-label={`${seg.label}: ${n} files`}
                />
              );
            })}
          </div>
          <div className="mt-2 space-y-0.5">
            {SEGMENTS.map((seg) => {
              const n = counts[seg.key];
              return (
                <button
                  key={seg.id}
                  className={`flex w-full items-center gap-1.5 rounded-md px-1 py-0.5 text-left text-[11.5px] transition-colors ${
                    hoverSegment === seg.id || segmentFilter === seg.id ? "bg-white/[0.07]" : ""
                  }`}
                  onMouseEnter={() => setHoverSegment(seg.id)}
                  onMouseLeave={() => setHoverSegment(null)}
                  onClick={() => setSegmentFilter(segmentFilter === seg.id ? null : seg.id)}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: seg.color }} />
                  <span className="flex-1 truncate text-[#bac1cc]">{seg.label}</span>
                  <span className="font-semibold text-[#e5e1ec]">{n}</span>
                  <span className="w-8 text-right text-[#8b96a6]">{counts.pct[seg.key]}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* List header */}
      <div className="flex items-center justify-between px-5 pb-2">
        <span className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-[#8b96a6]">
          Queue · {filtered.length}/{artifacts.length}
        </span>
        {artifacts.length > 0 && (
          <button className="text-[11.5px] text-[#8b96a6] underline-offset-2 hover:text-rose-300 hover:underline" onClick={clearQueue}>
            Clear queue
          </button>
        )}
      </div>

      {/* File list */}
      <div className="vil-scroll queue-fade min-h-0 flex-1 overflow-y-auto px-3 pb-5" role="listbox" aria-label="Scanned artifacts">
        {artifacts.length === 0 ? (
          <EmptyQueue />
        ) : filtered.length === 0 ? (
          <div className="mt-8 text-center text-[13.5px] text-[#8b96a6]">No artifacts match this filter.</div>
        ) : (
          filtered.map((a) => (
            <QueueRow
              key={a.id}
              id={a.id}
              selected={selectedId === a.id}
              dimmed={!!hoverSegment && effectiveStatus(a, allow) !== hoverSegment && !(hoverSegment === "review" && effectiveStatus(a, allow) === "allowlisted")}
            />
          ))
        )}
      </div>
    </aside>
  );
}

function QueueRow({ id, selected, dimmed }: { id: string; selected: boolean; dimmed: boolean }) {
  const a = useVigilant((s) => s.artifacts.find((x) => x.id === id))!;
  const allow = useVigilant((s) => s.allowlisted);
  const select = useVigilant((s) => s.select);
  const run = useVigilant((s) => s.scanRuns[id]);
  const st = effectiveStatus(a, allow);

  const scanning = st === "scanning";
  const stage = run?.currentStage ?? -1;
  const stageProgress = scanning && run && run.currentStage >= 0
    ? run.stageElapsed[run.currentStage] / (a.plan.stages[run.currentStage]?.ms || 1)
    : 0;

  const icon = (size = 15) => {
    if (scanning) return <Loader2 size={size} className="animate-spin text-[#c8a2c8]" />;
    if (st === "malicious") return <ShieldX size={size} className="text-[#bac1cc]" />;
    if (st === "review") return <Eye size={size} className="text-[#c8a2c8]" />;
    if (st === "allowlisted") return <BadgeCheck size={size} className="text-[#98b3d1]" />;
    if (st === "clean") return <ShieldCheck size={size} className="text-[#98b3d1]" />;
    if (st === "error") return <AlertTriangle size={size} className="text-[#bac1cc]" />;
    return <Clock size={size} className="text-[#93a0b0]" />;
  };

  const accent =
    st === "malicious" ? "#bac1cc" : st === "review" ? "#c8a2c8" : st === "allowlisted" ? "#98b3d1" : st === "clean" ? "#98b3d1" : st === "error" ? "#bac1cc" : "#93a0b0";

  return (
    <button
      role="option"
      aria-selected={selected}
      onClick={() => select(id)}
      className={`group relative mb-1.5 flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
        selected
          ? "border-fuchsia-300/35 bg-gradient-to-r from-fuchsia-500/[0.14] to-transparent shadow-[0_8px_24px_-12px_rgba(200,162,200,0.7)]"
          : "border-transparent hover:border-white/10 hover:bg-white/[0.045]"
      } ${dimmed ? "opacity-35" : ""}`}
    >
      {selected && <span className="absolute left-0 top-1/2 h-7 w-0.5 -translate-y-1/2 rounded-full" style={{ background: accent, boxShadow: `0 0 8px ${accent}` }} />}
      {scanning ? (
        <ProgressRing progress={stageProgress} size={34} label={`${(stage ?? 0) + 1}`} />
      ) : (
        <span className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-xl border border-white/10 bg-white/[0.05]">
          {icon()}
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={`block truncate text-[14.5px] font-medium ${selected ? "text-white underline decoration-2 underline-offset-4" : "text-[#e5e1ec]"}`}>
          {a.name}
        </span>
        <span className="mt-0.5 flex items-center gap-1.5">
          <span className={`rounded border px-1 py-px text-[10px] font-bold tracking-wide ${FORMAT_TAG_COLOR[a.format] ?? ""}`}>{a.format}</span>
          <span className="truncate text-[11px] text-[#8b96a6]">{fmtSize(a.sizeMB)} · {truncSha(a.sha256)}</span>
        </span>
        {scanning && run && (
          <span className="mt-0.5 block text-[10.5px] font-medium text-[#c8a2c8]">
            {run.currentStage >= 0 ? `Stage ${run.currentStage + 1}/5 · ${a.plan.stages[run.currentStage].title}` : "Finalizing…"}
          </span>
        )}
        {st === "allowlisted" && (
          <span className="mt-0.5 block text-[10.5px] font-medium text-[#98b3d1]">ORG OVERRIDE · {allow[a.id]?.expiry}</span>
        )}
      </span>
    </button>
  );
}

function EmptyQueue() {
  const loadSample = useVigilant((s) => s.loadSample);
  const setIntakeOpen = useVigilant((s) => s.setIntakeOpen);
  return (
    <div className="rise-in mt-4 px-1">
      <button
        onClick={() => setIntakeOpen(true)}
        className="flex w-full flex-col items-center gap-2 rounded-2xl border border-dashed border-fuchsia-300/25 bg-fuchsia-500/[0.05] px-4 py-8 transition hover:border-fuchsia-300/50 hover:bg-fuchsia-500/[0.09]"
      >
        <span className="glow-breathe grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-[#bac1cc] to-[#482d4f] text-white">
          <Plus size={22} />
        </span>
        <span className="text-[13.5px] font-semibold text-[#e5e1ec]">Drop a model file anywhere</span>
        <span className="text-[11.5px] text-[#93a0b0]">or click to upload / paste a Hugging Face URL</span>
      </button>
      <div className="mt-4 space-y-1.5">
        <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[#8b96a6]">One-click samples</div>
        {SAMPLE_TRIGGERS.map((s) => (
          <button key={s.artifactId} onClick={() => loadSample(s.artifactId)} className="btn-ghost w-full !justify-start">
            <span className="truncate">{s.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
