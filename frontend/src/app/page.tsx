"use client";

import Link from "next/link";
import { HeroGraph3D } from "@/components/HeroGraph3D";

function TemporalIngestionSVG() {
  return (
    <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto max-w-50">
      {/* Timeline line */}
      <line x1="20" y1="60" x2="180" y2="60" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1.5" />
      {/* Time markers */}
      <circle cx="40" cy="60" r="6" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="90" cy="60" r="6" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="140" cy="60" r="8" className="fill-indigo-100 stroke-indigo-400 dark:fill-indigo-900 dark:stroke-indigo-500" strokeWidth="1.5" />
      {/* Fact branches */}
      <line x1="40" y1="54" x2="40" y2="30" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1" />
      <line x1="90" y1="54" x2="90" y2="30" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1" />
      <line x1="140" y1="52" x2="140" y2="24" className="stroke-indigo-400 dark:stroke-indigo-500" strokeWidth="1" />
      {/* Labels */}
      <text x="40" y="24" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400" fontSize="8" fontFamily="var(--font-geist-mono)">t0</text>
      <text x="90" y="24" textAnchor="middle" className="fill-zinc-500 dark:fill-zinc-400" fontSize="8" fontFamily="var(--font-geist-mono)">t1</text>
      <text x="140" y="18" textAnchor="middle" className="fill-indigo-500 dark:fill-indigo-400" fontSize="8" fontFamily="var(--font-geist-mono)">t2</text>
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
      {/* Edges forming a traversal path */}
      <line x1="30" y1="60" x2="80" y2="30" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1" />
      <line x1="80" y1="30" x2="130" y2="50" className="stroke-indigo-400 dark:stroke-indigo-500" strokeWidth="1.5" />
      <line x1="130" y1="50" x2="170" y2="30" className="stroke-indigo-400 dark:stroke-indigo-500" strokeWidth="1.5" />
      <line x1="80" y1="30" x2="60" y2="90" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1" />
      <line x1="130" y1="50" x2="140" y2="95" className="stroke-zinc-300 dark:stroke-zinc-700" strokeWidth="1" />
      {/* Nodes */}
      <circle cx="30" cy="60" r="8" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="80" cy="30" r="8" className="fill-indigo-100 stroke-indigo-400 dark:fill-indigo-900 dark:stroke-indigo-500" strokeWidth="1.5" />
      <circle cx="130" cy="50" r="8" className="fill-indigo-100 stroke-indigo-400 dark:fill-indigo-900 dark:stroke-indigo-500" strokeWidth="1.5" />
      <circle cx="170" cy="30" r="8" className="fill-indigo-100 stroke-indigo-400 dark:fill-indigo-900 dark:stroke-indigo-500" strokeWidth="1.5" />
      <circle cx="60" cy="90" r="6" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      <circle cx="140" cy="95" r="6" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1" />
      {/* Hop arrows */}
      <text x="92" y="22" textAnchor="middle" className="fill-indigo-500 dark:fill-indigo-400" fontSize="7" fontFamily="var(--font-geist-mono)">hop 1</text>
      <text x="152" y="36" textAnchor="middle" className="fill-indigo-500 dark:fill-indigo-400" fontSize="7" fontFamily="var(--font-geist-mono)">hop 2</text>
      <text x="100" y="114" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">traversal depth: 3</text>
    </svg>
  );
}

function ConflictDetectionSVG() {
  return (
    <svg viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-auto max-w-50">
      {/* Two nodes with conflict */}
      <circle cx="60" cy="50" r="16" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1.5" />
      <circle cx="140" cy="50" r="16" className="fill-zinc-200 stroke-zinc-400 dark:fill-zinc-700 dark:stroke-zinc-500" strokeWidth="1.5" />
      {/* Conflict line */}
      <line x1="76" y1="50" x2="124" y2="50" className="stroke-red-400 dark:stroke-red-500" strokeWidth="2" strokeDasharray="4 3" />
      {/* X mark in middle */}
      <line x1="95" y1="42" x2="105" y2="58" className="stroke-red-400 dark:stroke-red-500" strokeWidth="2" />
      <line x1="105" y1="42" x2="95" y2="58" className="stroke-red-400 dark:stroke-red-500" strokeWidth="2" />
      {/* Labels */}
      <text x="60" y="54" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300" fontSize="8" fontFamily="var(--font-geist-mono)">v1.2</text>
      <text x="140" y="54" textAnchor="middle" className="fill-zinc-600 dark:fill-zinc-300" fontSize="8" fontFamily="var(--font-geist-mono)">v1.3</text>
      <text x="100" y="90" textAnchor="middle" className="fill-red-500 dark:fill-red-400" fontSize="8" fontFamily="var(--font-geist-mono)">semantic conflict</text>
      <text x="100" y="108" textAnchor="middle" className="fill-zinc-400 dark:fill-zinc-500" fontSize="7" fontFamily="var(--font-geist-mono)">auto-flagged</text>
    </svg>
  );
}

/* ---------- Page sections ---------- */

const trustCompanies = [
  "Acme Corp",
  "Nexus Logistics",
  "Globex",
  "Vertex AI",
  "Orion Labs",
];

const problems = [
  {
    title: "Traditional RAG",
    description:
      "Retrieval-augmented generation treats every document as an isolated chunk. It has no notion of time, no awareness of contradictions between sources, and no way to trace why a particular fact was surfaced. You get answers, but you cannot audit them.",
    accent: false,
  },
  {
    title: "Static Knowledge Graphs",
    description:
      "Hand-curated ontologies freeze your organization's knowledge at the moment they were built. They require constant manual maintenance, cannot represent conflicting viewpoints, and break silently as departments evolve independently.",
    accent: false,
  },
  {
    title: "Cognigraph",
    description:
      "An inference-first graph memory that ingests facts with full provenance -- source, timestamp, and department. It reasons across the graph in real time, detects semantic conflicts automatically, and gives your team an auditable trail for every conclusion.",
    accent: true,
  },
];

const features = [
  {
    title: "Temporal Knowledge Ingestion",
    description:
      "Every fact is linked to its source document, ingestion timestamp, and originating department. Nothing enters the graph without provenance.",
    illustration: <TemporalIngestionSVG />,
  },
  {
    title: "Multi-Hop Reasoning",
    description:
      "Graph traversal finds hidden dependencies across your organization -- surfacing connections that no single team would discover on their own.",
    illustration: <MultiHopSVG />,
  },
  {
    title: "Semantic Conflict Detection",
    description:
      "Automatic alerts when data contradicts itself. Cognigraph compares new facts against existing knowledge and flags inconsistencies before they reach production.",
    illustration: <ConflictDetectionSVG />,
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
    actor: "Cognigraph",
    action: "Flags the conflict",
    detail:
      "Cognigraph detects the semantic contradiction between the deprecation record and the sales proposal, alerts both teams, and provides the full audit trail.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* ===== HERO ===== */}
      <section className="mx-auto max-w-6xl px-6 pb-20 pt-24 md:pb-28 md:pt-32">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-bold leading-tight tracking-tight text-zinc-900 dark:text-zinc-50 md:text-5xl md:leading-tight">
            Enterprise data contradicts.
            <br />
            We catch it first.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
            Cognigraph is an inference-first graph memory layer for enterprises.
            It ingests knowledge with full provenance, reasons across
            organizational boundaries, and surfaces contradictions automatically
            -- so every AI-driven decision comes with an auditable trail.
          </p>
          <div className="mt-10 flex flex-col gap-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Open Dashboard
            </Link>
            <Link
              href="/about"
              className="inline-flex items-center justify-center rounded-md border border-zinc-300 px-6 py-3 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              Learn More
            </Link>
          </div>
        </div>

        {/* 3D Interactive Graph */}
        <div className="mt-16">
          <HeroGraph3D />
          <p className="mt-3 text-center text-xs text-zinc-400 dark:text-zinc-500">
            Drag to rotate. A live knowledge graph with conflict detection.
          </p>
        </div>
      </section>

      {/* ===== TRUST BAR ===== */}
      <section className="border-y border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-6xl px-6 py-12 text-center">
          <p className="text-sm font-medium uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
            Designed for teams who need auditable AI
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            {trustCompanies.map((name) => (
              <span
                key={name}
                className="px-5 py-2 text-sm font-medium tracking-wide text-zinc-500 dark:text-zinc-400 border border-zinc-200 dark:border-zinc-700 rounded-md"
              >
                {name}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ===== PROBLEM SECTION ===== */}
      <section className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            The problem with AI memory today
          </h2>
          <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Most organizations rely on approaches that were never designed for
            enterprise-grade reasoning. Here is how they compare.
          </p>
        </div>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {problems.map((item) => (
            <div
              key={item.title}
              className={`rounded-lg border p-8 ${
                item.accent
                  ? "border-indigo-200 border-t-4 border-t-indigo-500 bg-white dark:border-indigo-800 dark:border-t-indigo-400 dark:bg-zinc-900"
                  : "border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
              }`}
            >
              <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                {item.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ===== FEATURES SECTION ===== */}
      <section className="border-t border-zinc-100 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto max-w-6xl px-6 py-24 md:py-32">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
              How Cognigraph works
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
              Three core capabilities that turn your organizational knowledge
              into a living, auditable graph.
            </p>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="flex flex-col">
                <div className="flex h-32 items-center justify-center rounded-lg border border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-800">
                  {feature.illustration}
                </div>
                <h3 className="mt-6 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== USE CASE SECTION ===== */}
      <section className="mx-auto max-w-6xl px-6 py-24 md:py-32">
        <div className="max-w-2xl">
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            The Decision Audit Problem
          </h2>
          <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Across every enterprise, departments make decisions in isolation.
            When those decisions contradict each other, the cost surfaces months
            later. Here is how Cognigraph catches it in real time.
          </p>
        </div>

        <div className="mt-14">
          <div className="relative ml-4 border-l-2 border-zinc-200 pl-8 dark:border-zinc-700 md:ml-8 md:pl-12">
            {timeline.map((item, index) => (
              <div
                key={item.step}
                className={`relative pb-12 ${
                  index === timeline.length - 1 ? "pb-0" : ""
                }`}
              >
                {/* Timeline dot */}
                <div
                  className={`absolute -left-9.25 flex h-10 w-10 items-center justify-center rounded-full border-2 text-xs font-bold md:-left-13.25 ${
                    index === timeline.length - 1
                      ? "border-indigo-500 bg-indigo-50 text-indigo-600 dark:border-indigo-400 dark:bg-indigo-950 dark:text-indigo-400"
                      : "border-zinc-300 bg-white text-zinc-500 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-400"
                  }`}
                >
                  {item.step}
                </div>

                <div>
                  <p className="text-xs font-medium uppercase tracking-widest text-zinc-400 dark:text-zinc-500">
                    {item.actor}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                    {item.action}
                  </h3>
                  <p className="mt-2 max-w-xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA SECTION ===== */}
      <section className="border-t border-zinc-100 dark:border-zinc-800">
        <div className="mx-auto max-w-6xl px-6 py-24 text-center md:py-32">
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Start reasoning over your data
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
            Connect your knowledge sources, let Cognigraph build the graph, and
            surface contradictions before they reach your customers.
          </p>
          <div className="mt-10">
            <Link
              href="/dashboard"
              className="inline-flex items-center justify-center rounded-md bg-zinc-900 px-8 py-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
            >
              Open Dashboard
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
}
