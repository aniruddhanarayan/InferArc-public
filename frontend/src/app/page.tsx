"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { HeroGraph3D } from "@/components/HeroGraph3D";
import { ArrowRight, Shield, GitBranch, AlertTriangle as TriangleAlert, Layers, Cpu, Search, ChevronRight, Zap } from "lucide-react";

/* ── Scroll reveal hook ─────────────────────────────────── */
function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add("visible");
          observer.unobserve(el);
        }
      },
      { threshold: 0.15 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

function RevealSection({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useReveal();
  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  );
}

/* ---------- SVG Illustrations ---------- */

function TemporalIngestionSVG() {
  return (
    <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto max-w-50">
      <line x1="20" y1="60" x2="180" y2="60" className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1.5" />
      <circle cx="40" cy="60" r="6" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="90" cy="60" r="6" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="140" cy="60" r="8" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-600 dark:stroke-zinc-400" strokeWidth="1.5" />
      <line x1="40" y1="54" x2="40" y2="30" className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1" />
      <line x1="90" y1="54" x2="90" y2="30" className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1" />
      <line x1="140" y1="52" x2="140" y2="24" className="stroke-zinc-500 dark:stroke-zinc-400" strokeWidth="1" />
      <text x="40" y="24" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400" fontSize="8" fontFamily="var(--font-geist-mono)">t0</text>
      <text x="90" y="24" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400" fontSize="8" fontFamily="var(--font-geist-mono)">t1</text>
      <text x="140" y="18" textAnchor="middle" className="fill-zinc-700 dark:fill-zinc-300" fontSize="8" fontFamily="var(--font-geist-mono)">t2</text>
      <text x="40" y="80" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">src:A</text>
      <text x="90" y="80" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">src:B</text>
      <text x="140" y="82" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">src:C</text>
      <text x="100" y="104" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">dept: eng</text>
    </svg>
  );
}

function MultiHopSVG() {
  return (
    <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto max-w-50">
      <line x1="30" y1="60" x2="80" y2="30" className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1" />
      <line x1="80" y1="30" x2="130" y2="50" className="stroke-zinc-500 dark:stroke-zinc-400" strokeWidth="1.5" />
      <line x1="130" y1="50" x2="170" y2="30" className="stroke-zinc-500 dark:stroke-zinc-400" strokeWidth="1.5" />
      <line x1="80" y1="30" x2="60" y2="90" className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1" />
      <line x1="130" y1="50" x2="140" y2="95" className="stroke-zinc-300 dark:stroke-zinc-600" strokeWidth="1" />
      <circle cx="30" cy="60" r="8" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="80" cy="30" r="8" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-600 dark:stroke-zinc-400" strokeWidth="1.5" />
      <circle cx="130" cy="50" r="8" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-600 dark:stroke-zinc-400" strokeWidth="1.5" />
      <circle cx="170" cy="30" r="8" className="fill-zinc-200 stroke-zinc-500 dark:fill-zinc-600 dark:stroke-zinc-400" strokeWidth="1.5" />
      <circle cx="60" cy="90" r="6" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="140" cy="95" r="6" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <text x="92" y="22" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-400" fontSize="7" fontFamily="var(--font-geist-mono)">hop 1</text>
      <text x="152" y="36" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-400" fontSize="7" fontFamily="var(--font-geist-mono)">hop 2</text>
      <text x="100" y="114" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">traversal depth: 3</text>
    </svg>
  );
}

function ConflictDetectionSVG() {
  return (
    <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto max-w-50">
      <circle cx="60" cy="50" r="16" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1.5" />
      <circle cx="140" cy="50" r="16" className="fill-zinc-100 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1.5" />
      <line x1="76" y1="50" x2="124" y2="50" className="stroke-red-400 dark:stroke-red-500" strokeWidth="2" strokeDasharray="4 3" />
      <line x1="95" y1="42" x2="105" y2="58" className="stroke-red-400 dark:stroke-red-500" strokeWidth="2" />
      <line x1="105" y1="42" x2="95" y2="58" className="stroke-red-400 dark:stroke-red-500" strokeWidth="2" />
      <text x="60" y="54" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300" fontSize="8" fontFamily="var(--font-geist-mono)">v1.2</text>
      <text x="140" y="54" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300" fontSize="8" fontFamily="var(--font-geist-mono)">v1.3</text>
      <text x="100" y="90" textAnchor="middle" className="fill-red-500 dark:fill-red-400" fontSize="8" fontFamily="var(--font-geist-mono)">semantic conflict</text>
      <text x="100" y="108" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">auto-flagged</text>
    </svg>
  );
}

/* ---------- Product Mockup ---------- */
function DashboardMockup() {
  return (
    <div className="mockup-frame p-1">
      {/* Window chrome */}
      <div className="flex items-center gap-1.5 px-3 py-2 border-b border-zinc-200 dark:border-zinc-700/50">
        <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
        <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
        <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
        <div className="mx-auto text-[10px] font-mono text-zinc-400 dark:text-zinc-500">inferarc.dev/dashboard</div>
      </div>
      {/* Mock content */}
      <div className="p-4 space-y-3">
        {/* Search bar */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-200 dark:border-zinc-700">
          <Search size={12} className="text-zinc-400" />
          <span className="text-[11px] text-zinc-400 dark:text-zinc-500">Why did vendor pricing change?</span>
        </div>
        {/* Answer block */}
        <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 p-3 space-y-2">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100" />
            <span className="text-[10px] font-medium text-zinc-700 dark:text-zinc-300">Reasoning Result</span>
          </div>
          <div className="space-y-1">
            <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded w-full" />
            <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded w-4/5" />
            <div className="h-2 bg-zinc-200 dark:bg-zinc-700 rounded w-3/5" />
          </div>
          <div className="flex gap-1.5 mt-2">
            <span className="px-1.5 py-0.5 text-[8px] font-mono rounded bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800">CONFLICT</span>
            <span className="px-1.5 py-0.5 text-[8px] font-mono rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">3 hops</span>
            <span className="px-1.5 py-0.5 text-[8px] font-mono rounded bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700">0.92 conf</span>
          </div>
        </div>
        {/* Graph preview */}
        <div className="rounded-lg bg-zinc-50 dark:bg-zinc-800/30 border border-zinc-200 dark:border-zinc-700 p-3 h-24 flex items-center justify-center">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-[8px] font-mono text-zinc-500 dark:text-zinc-400">ENG</div>
            <div className="w-12 h-px bg-red-400 dark:bg-red-500 relative">
              <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-[7px] text-red-500 dark:text-red-400">conflict</div>
            </div>
            <div className="w-8 h-8 rounded-lg bg-zinc-200 dark:bg-zinc-700 flex items-center justify-center text-[8px] font-mono text-zinc-500 dark:text-zinc-400">SALES</div>
            <div className="w-12 h-px bg-zinc-300 dark:bg-zinc-600" />
            <div className="w-8 h-8 rounded-lg bg-zinc-900 dark:bg-zinc-200 flex items-center justify-center text-[8px] font-mono text-zinc-100 dark:text-zinc-800">GRAPH</div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Data ---------- */

const trustCompanies = ["Acme Corp", "Nexus Logistics", "Globex", "Vertex AI", "Orion Labs"];

const problems = [
  {
    title: "Traditional RAG",
    description:
      "Treats every document as an isolated chunk. No notion of time, no awareness of contradictions between sources, and no way to trace why a particular fact was surfaced.",
    accent: false,
  },
  {
    title: "Static Knowledge Graphs",
    description:
      "Hand-curated ontologies freeze your knowledge at build time. They require constant maintenance, cannot represent conflicting viewpoints, and break silently as teams evolve.",
    accent: false,
  },
  {
    title: "Inferarc",
    description:
      "An inference-first graph memory that ingests facts with full provenance. It reasons across the graph in real time, detects semantic conflicts automatically, and gives your team an auditable trail.",
    accent: true,
  },
];

const features = [
  {
    title: "Temporal Knowledge Ingestion",
    description:
      "Every fact is linked to its source document, ingestion timestamp, and originating department. Nothing enters the graph without provenance.",
    illustration: <TemporalIngestionSVG />,
    icon: Layers,
  },
  {
    title: "Multi-Hop Reasoning",
    description:
      "Graph traversal finds hidden dependencies across your organization -- surfacing connections that no single team would discover on their own.",
    illustration: <MultiHopSVG />,
    icon: GitBranch,
  },
  {
    title: "Semantic Conflict Detection",
    description:
      "Automatic alerts when data contradicts itself. Inferarc compares new facts against existing knowledge and flags inconsistencies before they reach production.",
    illustration: <ConflictDetectionSVG />,
    icon: TriangleAlert,
  },
];

const timeline = [
  {
    step: "01",
    actor: "Engineering",
    action: "Deprecates Feature_A",
    detail:
      "The engineering team marks Feature_A as deprecated in the internal knowledge base, effective next quarter.",
  },
  {
    step: "02",
    actor: "Sales",
    action: "Promises Feature_A to a prospect",
    detail:
      "A sales representative, unaware of the deprecation, includes Feature_A in a proposal sent to a key enterprise prospect.",
  },
  {
    step: "03",
    actor: "Inferarc",
    action: "Flags the conflict",
    detail:
      "Inferarc detects the semantic contradiction between the deprecation record and the sales proposal, alerts both teams, and provides the full audit trail.",
  },
];

const statItems = [
  { value: "11", label: "API Endpoints" },
  { value: "<50ms", label: "Avg Latency" },
  { value: "100%", label: "Audit Coverage" },
  { value: "Real-time", label: "Conflict Detection" },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* ===== HERO ===== */}
      <section className="hero-gradient grid-bg relative">
        <div className="mx-auto max-w-6xl px-6 pb-24 pt-28 md:pb-32 md:pt-36">
          <div className="grid gap-14 lg:grid-cols-2 lg:items-center">
            {/* Left — Copy */}
            <div>
              <div className="animate-fade-in-up">
                <span className="shimmer-bar inline-flex items-center gap-2 rounded-full border border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-zinc-900/60 backdrop-blur-sm px-4 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-7">
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-900 dark:bg-zinc-100 animate-pulse" />
                  Inference-First Graph Memory
                </span>
              </div>
              <h1 className="animate-fade-in-up delay-100 text-4xl font-bold leading-[1.08] tracking-tight md:text-5xl lg:text-[3.5rem]">
                Enterprise data contradicts.{" "}
                <span className="gradient-text">We catch it first.</span>
              </h1>
              <p className="animate-fade-in-up delay-200 mt-7 max-w-lg text-lg leading-relaxed text-(--text-secondary)">
                Ingest knowledge with full provenance. Reason across organizational boundaries. Surface contradictions automatically — so every AI-driven decision comes with an auditable trail.
              </p>
              <div className="animate-fade-in-up delay-300 mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/dashboard"
                  className="btn-primary group inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 px-7 py-3.5 text-sm font-medium text-white dark:text-zinc-900 shadow-lg shadow-zinc-900/20 dark:shadow-zinc-100/10 transition-all hover:shadow-xl hover:shadow-zinc-900/30 dark:hover:shadow-zinc-100/20"
                >
                  Open Dashboard
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/about"
                  className="inline-flex items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 px-7 py-3.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600"
                >
                  Learn More
                </Link>
              </div>
            </div>

            {/* Right — 3D Graph */}
            <div className="animate-fade-in delay-300 glow-spot">
              <div className="mockup-frame overflow-hidden animate-pulse-glow">
                <HeroGraph3D />
              </div>
              <p className="mt-3 text-center text-xs text-(--text-muted)">
                Drag to rotate. A live knowledge graph with conflict detection.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ===== STATS BAR ===== */}
      <RevealSection>
        <section className="border-y border-(--border) relative">
          <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
          <div className="mx-auto max-w-6xl px-6 py-12 relative">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              {statItems.map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="text-3xl font-bold md:text-4xl">{stat.value}</p>
                  <p className="mt-1.5 text-sm text-(--text-muted)">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== TRUST BAR ===== */}
      <RevealSection>
        <section className="overflow-hidden">
          <div className="mx-auto max-w-6xl px-6 py-14 text-center">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-(--text-muted)">
              Designed for teams who need auditable AI
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {trustCompanies.map((name) => (
                <span
                  key={name}
                  className="glass-card px-6 py-2.5 text-sm font-medium tracking-wide text-(--text-muted) rounded-xl transition-all hover:text-(--text-primary) hover:border-zinc-400 dark:hover:border-zinc-500"
                >
                  {name}
                </span>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== SECTION DIVIDER ===== */}
      <div className="section-divider max-w-4xl mx-auto" />

      {/* ===== PROBLEM SECTION ===== */}
      <RevealSection>
        <section className="relative">
          <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
          <div className="mx-auto max-w-6xl px-6 py-28 md:py-36 relative">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              The problem with AI memory today
            </h2>
            <p className="mt-5 text-base leading-relaxed text-(--text-secondary)">
              Most organizations rely on approaches that were never designed for enterprise-grade reasoning.
            </p>
          </div>

          <div className="mt-16 grid gap-6 md:grid-cols-3">
            {problems.map((item) => (
              <div
                key={item.title}
                className={`hover-lift rounded-2xl border p-8 ${
                  item.accent
                    ? "glass-card border-zinc-900/20 dark:border-zinc-100/20 relative overflow-hidden"
                    : "border-(--border) bg-(--surface)"
                }`}
              >
                {item.accent && (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-br from-zinc-200/40 via-transparent to-zinc-300/20 dark:from-zinc-700/20 dark:via-transparent dark:to-zinc-600/10 pointer-events-none" />
                    <span className="relative inline-block text-xs font-semibold mb-3 uppercase tracking-wider">Recommended</span>
                  </>
                )}
                <h3 className={`text-lg font-semibold ${item.accent ? "relative" : ""}`}>
                  {item.title}
                </h3>
                <p className={`mt-3 text-sm leading-relaxed text-(--text-secondary) ${item.accent ? "relative" : ""}`}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== PRODUCT MOCKUP SECTION ===== */}
      <RevealSection>
        <section className="border-y border-(--border) bg-(--surface) dot-pattern relative">
          <div className="mx-auto max-w-6xl px-6 py-28 md:py-36">
            <div className="grid gap-14 lg:grid-cols-2 lg:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-(--text-muted) mb-4">
                  <Zap size={12} />
                  Dashboard Preview
                </span>
                <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                  Reason, detect, resolve — <span className="gradient-text">in one interface</span>
                </h2>
                <p className="mt-5 text-base leading-relaxed text-(--text-secondary)">
                  The Inferarc dashboard brings multi-hop reasoning, conflict detection, and temporal diffing into a single pane of glass. No context switching between tools.
                </p>
                <div className="mt-8 space-y-4">
                  {["Multi-hop graph traversal with confidence scores", "Real-time conflict flagging across departments", "Temporal audit trail for every fact"].map((item) => (
                    <div key={item} className="flex items-center gap-3 text-sm text-(--text-secondary)">
                      <ChevronRight size={14} className="text-(--text-muted) shrink-0" />
                      {item}
                    </div>
                  ))}
                </div>
                <Link
                  href="/dashboard"
                  className="btn-primary group inline-flex items-center justify-center gap-2 mt-8 rounded-xl bg-zinc-900 dark:bg-zinc-100 px-6 py-3 text-sm font-medium text-white dark:text-zinc-900 transition-all hover:shadow-lg"
                >
                  Try it now
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
              <div className="glow-spot">
                <DashboardMockup />
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== FEATURES SECTION ===== */}
      <section>
        <div className="mx-auto max-w-6xl px-6 py-28 md:py-36">
          <RevealSection>
            <div className="max-w-2xl">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                How Inferarc works
              </h2>
              <p className="mt-5 text-base leading-relaxed text-(--text-secondary)">
                Three core capabilities that turn your organizational knowledge into a living, auditable graph.
              </p>
            </div>
          </RevealSection>

          <div className="mt-16 grid gap-8 md:grid-cols-3">
            {features.map((feature) => (
              <RevealSection key={feature.title}>
                <div className="group flex flex-col">
                  <div className="relative flex h-40 items-center justify-center rounded-2xl border border-(--border) bg-(--surface-elevated) transition-all duration-300 group-hover:border-zinc-400 dark:group-hover:border-zinc-500 group-hover:shadow-lg overflow-hidden">
                    <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
                    <div className="absolute top-3 right-3 p-1.5 rounded-lg bg-(--surface) border border-(--border)">
                      <feature.icon size={14} className="text-(--text-muted)" />
                    </div>
                    <div className="relative">{feature.illustration}</div>
                  </div>
                  <h3 className="mt-6 text-lg font-semibold">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-(--text-secondary)">
                    {feature.description}
                  </p>
                </div>
              </RevealSection>
            ))}
          </div>
        </div>
      </section>

      {/* ===== SECTION DIVIDER ===== */}
      <div className="section-divider max-w-4xl mx-auto" />

      {/* ===== USE CASE / TIMELINE SECTION ===== */}
      <RevealSection>
        <section className="relative">
          <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />
          <div className="mx-auto max-w-6xl px-6 py-28 md:py-36 relative">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
              The Decision Audit Problem
            </h2>
            <p className="mt-5 text-base leading-relaxed text-(--text-secondary)">
              Across every enterprise, departments make decisions in isolation. When those decisions contradict each other, the cost surfaces months later.
            </p>
          </div>

          <div className="mt-16">
            <div className="relative ml-4 border-l-2 border-zinc-200 pl-8 dark:border-zinc-700 md:ml-8 md:pl-12">
              {timeline.map((item, index) => (
                <div
                  key={item.step}
                  className={`relative pb-14 ${index === timeline.length - 1 ? "pb-0" : ""}`}
                >
                  <div
                    className={`absolute -left-9.25 flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold md:-left-13.25 transition-colors ${
                      index === timeline.length - 1
                        ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900 shadow-lg shadow-zinc-900/20 dark:shadow-zinc-100/10"
                        : "border-zinc-300 bg-(--surface) text-(--text-muted) dark:border-zinc-600"
                    }`}
                  >
                    {item.step}
                  </div>

                  <div className={`${index === timeline.length - 1 ? "glass-card rounded-xl p-5 -mt-1" : ""}`}>
                    <p className="text-xs font-medium uppercase tracking-[0.15em] text-(--text-muted)">
                      {item.actor}
                    </p>
                    <h3 className="mt-1 text-lg font-semibold">
                      {item.action}
                    </h3>
                    <p className="mt-2 max-w-xl text-sm leading-relaxed text-(--text-secondary)">
                      {item.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== CAPABILITIES GRID ===== */}
      <RevealSection>
        <section className="border-t border-(--border) bg-(--surface) relative">
          <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
          <div className="mx-auto max-w-6xl px-6 py-28 md:py-36 relative">
            <div className="text-center max-w-2xl mx-auto mb-16">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                Built for enterprise reasoning
              </h2>
              <p className="mt-5 text-base text-(--text-secondary)">
                Every capability is designed for teams that need trust, traceability, and conflict awareness.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[
                { icon: Shield, title: "Per-User Isolation", desc: "Every user gets their own knowledge graph. Data never mixes between organizations." },
                { icon: Search, title: "Memory Recall", desc: "Intelligent context retrieval ranked by temporal recency and relevance scoring." },
                { icon: Cpu, title: "Predict & Explain", desc: "Forecast entity states and get plain-English explanations with source citations." },
                { icon: Layers, title: "Bulk Ingestion", desc: "Ingest hundreds of documents in a single batch with automatic entity extraction." },
                { icon: GitBranch, title: "Temporal Diff", desc: "Track how any entity's properties change over time with full audit trail." },
                { icon: TriangleAlert, title: "Conflict Resolution", desc: "Resolve contradictions with authoritative source selection and reasoning." },
              ].map((cap) => (
                <div key={cap.title} className="group inset-card p-6 rounded-2xl transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:border-zinc-400 dark:hover:border-zinc-500">
                  <div className="w-9 h-9 rounded-xl bg-(--surface-elevated) border border-(--border) flex items-center justify-center mb-4">
                    <cap.icon size={16} className="text-(--text-muted)" />
                  </div>
                  <h3 className="text-sm font-semibold">{cap.title}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-(--text-secondary)">{cap.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== API PREVIEW SECTION ===== */}
      <RevealSection>
        <section className="border-t border-(--border) relative">
          <div className="absolute inset-0 grid-bg opacity-25 pointer-events-none" />
          <div className="mx-auto max-w-6xl px-6 py-28 md:py-36 relative">
            <div className="grid gap-14 lg:grid-cols-2 lg:items-center">
              <div>
                <h2 className="text-3xl font-bold tracking-tight md:text-4xl">
                  Developer-first API
                </h2>
                <p className="mt-5 text-base leading-relaxed text-(--text-secondary)">
                  Every operation is accessible via REST. Ingest data, reason across the graph, detect conflicts, and export results — all programmatically.
                </p>
                <Link
                  href="/about"
                  className="group inline-flex items-center gap-2 mt-6 text-sm font-medium transition-colors hover:text-(--text-secondary)"
                >
                  View all endpoints
                  <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
              {/* Code block mockup */}
              <div className="mockup-frame font-mono text-xs overflow-hidden">
                <div className="flex items-center gap-1.5 px-4 py-2.5 border-b border-zinc-200 dark:border-zinc-700/50 bg-zinc-50 dark:bg-zinc-900">
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  <div className="w-2.5 h-2.5 rounded-full bg-zinc-300 dark:bg-zinc-600" />
                  <span className="ml-2 text-[10px] text-zinc-400 dark:text-zinc-500">api-example.sh</span>
                </div>
                <div className="p-4 bg-zinc-50 dark:bg-zinc-900/80 space-y-3 text-[11px] leading-relaxed">
                  <div>
                    <span className="text-zinc-400 dark:text-zinc-500"># Multi-hop reasoning query</span>
                  </div>
                  <div>
                    <span className="text-zinc-900 dark:text-zinc-100">curl</span>
                    <span className="text-zinc-500"> -X POST /api/reason \</span>
                  </div>
                  <div className="pl-4">
                    <span className="text-zinc-500">-d </span>
                    <span className="text-zinc-700 dark:text-zinc-300">{`'{"query": "Why did pricing change?", "depth": 3}'`}</span>
                  </div>
                  <div className="mt-4 pt-3 border-t border-zinc-200 dark:border-zinc-700/50">
                    <span className="text-zinc-400 dark:text-zinc-500"># Response includes reasoning path + conflicts</span>
                  </div>
                  <div>
                    <span className="text-zinc-700 dark:text-zinc-300">{`{ "answer": "...", "confidence": 0.92,`}</span>
                  </div>
                  <div className="pl-4">
                    <span className="text-zinc-700 dark:text-zinc-300">{`"conflicts": [{"eng": "v1.2", "sales": "v1.3"}],`}</span>
                  </div>
                  <div className="pl-4">
                    <span className="text-zinc-700 dark:text-zinc-300">{`"reasoning_path": ["vendor→contract→pricing"] }`}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </RevealSection>

      {/* ===== CTA SECTION ===== */}
      <section className="border-t border-(--border) relative overflow-hidden">
        <div className="absolute inset-0 grid-bg opacity-30 pointer-events-none" />
        <div className="mx-auto max-w-6xl px-6 py-28 text-center md:py-36 relative">
          <RevealSection>
            <div className="glow-spot inline-block">
              <h2 className="text-3xl font-bold tracking-tight md:text-4xl lg:text-5xl">
                Start reasoning over your data
              </h2>
            </div>
            <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-(--text-secondary)">
              Connect your knowledge sources, let Inferarc build the graph, and surface contradictions before they reach your customers.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link
                href="/dashboard"
                className="btn-primary group inline-flex items-center justify-center gap-2 rounded-xl bg-zinc-900 dark:bg-zinc-100 px-8 py-3.5 text-sm font-medium text-white dark:text-zinc-900 shadow-lg shadow-zinc-900/20 dark:shadow-zinc-100/10 transition-all hover:shadow-xl"
              >
                Open Dashboard
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/pricing"
                className="inline-flex items-center justify-center rounded-xl border border-zinc-300 dark:border-zinc-700 px-8 py-3.5 text-sm font-medium text-zinc-700 dark:text-zinc-300 transition-all hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                View Pricing
              </Link>
            </div>
          </RevealSection>
        </div>
      </section>
    </div>
  );
}
