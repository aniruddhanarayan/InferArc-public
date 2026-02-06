"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Zap, Crown, Building, Mail } from "lucide-react";
import { useToast } from "@/components/Toast";

interface PricingPlan {
  name: string;
  price: number;
  duration: string;
  description: string;
  features: string[];
  link?: string;
  popular?: boolean;
  icon: typeof Zap;
}

const plans: PricingPlan[] = [
  {
    name: "Starter",
    price: 7,
    duration: "Monthly",
    description: "For solo analysts exploring graph-based knowledge reasoning.",
    features: [
      "50 document ingestions / month",
      "100 multi-hop reasoning queries",
      "Automatic conflict detection",
      "Temporal diff for 5 entities",
      "In-memory graph store",
      "Community support",
    ],
    link: "https://buy.stripe.com/test_cNi00jcVI1uZ5zn58F53O02",
    icon: Zap,
  },
  {
    name: "Team",
    price: 20,
    duration: "Monthly",
    description: "For cross-functional teams that need auditable AI reasoning.",
    features: [
      "2,000 document ingestions / month",
      "Unlimited reasoning queries",
      "Bulk document ingestion",
      "CSV & JSON graph export",
      "Full temporal diff engine",
      "Neo4j persistent graph backend",
      "Webhook conflict alerts",
      "Priority email support",
    ],
    popular: true,
    link: "https://buy.stripe.com/test_bJe00j6xk8Xr9PD84B53O03",
    icon: Crown,
  },
  {
    name: "Business",
    price: 100,
    duration: "Monthly",
    description: "For organizations managing knowledge across departments at scale.",
    features: [
      "Everything in Team",
      "Unlimited document ingestions",
      "LangGraph multi-step reasoning pipeline",
      "Dedicated Neo4j instance",
      "Department-level conflict tracking",
      "Graph statistics & analytics API",
      "Dedicated account manager",
    ],
    link: "https://buy.stripe.com/test_14AdR93l81uZ5zn84B53O04",
    icon: Building,
  },
  {
    name: "Enterprise",
    price: 0,
    duration: "Custom",
    description: "For regulated industries needing full audit trails and compliance.",
    features: [
      "Everything in Business",
      "Custom entity extraction patterns",
      "SSO & role-based access control",
      "SLA guarantees (99.9% uptime)",
      "On-premise / VPC deployment",
      "Compliance export & audit logging",
      "Dedicated onboarding & training",
    ],
    icon: Mail,
  },
];

function PricingContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const status = searchParams.get("status");

  const handleSelect = (plan: PricingPlan) => {
    if (plan.link) {
      window.location.href = plan.link;
    } else {
      window.location.href = "mailto:enterprise@inferarc.dev?subject=Enterprise Plan Inquiry";
      toast("Opening email client for Enterprise inquiry", "info");
    }
  };

  return (
    <div className="min-h-screen bg-white dark:bg-neutral-950">
      <div className="max-w-6xl mx-auto px-6 py-16">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-semibold text-neutral-900 dark:text-white mb-3">
            Pricing that scales with your knowledge graph
          </h1>
          <p className="text-base text-neutral-500 dark:text-neutral-400 max-w-lg mx-auto">
            Every plan includes temporal reasoning, conflict detection, and full provenance tracking.
            Upgrade as your organization&apos;s knowledge base grows.
          </p>
        </div>

        {/* Success / Cancel banners */}
        {status === "success" && (
          <div className="mb-8 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-emerald-700 dark:text-emerald-300 text-center">
            Subscription activated successfully! You now have access to your plan.
          </div>
        )}
        {status === "cancelled" && (
          <div className="mb-8 p-4 rounded-lg border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 text-sm text-neutral-600 dark:text-neutral-400 text-center">
            Checkout was cancelled. You can try again whenever you&apos;re ready.
          </div>
        )}

        {/* Tier cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-lg border p-6 flex flex-col ${
                plan.popular
                  ? "border-neutral-900 dark:border-white ring-1 ring-neutral-900 dark:ring-white"
                  : "border-neutral-200 dark:border-neutral-800"
              }`}
            >
              {plan.popular && (
                <span className="text-xs font-medium uppercase tracking-wider text-neutral-900 dark:text-white mb-3">
                  Most Popular
                </span>
              )}

              <div className="flex items-center gap-2 mb-2">
                <plan.icon size={16} className="text-neutral-500 dark:text-neutral-400" />
                <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">
                  {plan.name}
                </h2>
              </div>

              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-bold text-neutral-900 dark:text-white">
                  {plan.price === 0 ? "Custom" : `$${plan.price}`}
                </span>
                {plan.price > 0 && (
                  <span className="text-sm text-neutral-500 dark:text-neutral-400">
                    / mo
                  </span>
                )}
              </div>
              <p className="mt-3 text-sm text-neutral-500 dark:text-neutral-400 leading-relaxed">
                {plan.description}
              </p>

              <ul className="mt-6 space-y-2.5 flex-1">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                    <Check size={14} className="mt-0.5 text-neutral-400 dark:text-neutral-500 shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>

              <button
                onClick={() => handleSelect(plan)}
                className={`mt-6 h-10 w-full rounded-md text-sm font-medium transition-colors ${
                  plan.popular
                    ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100"
                    : "border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                }`}
              >
                {plan.link ? `Get ${plan.name}` : "Contact Sales"}
              </button>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <div className="text-center">
          <p className="text-xs text-neutral-400 dark:text-neutral-500">
            All prices in USD. Powered by Stripe. Cancel anytime from your billing portal.
          </p>
        </div>
      </div>
    </div>
  );
}

export default function PricingPage() {
  return (
    <Suspense>
      <PricingContent />
    </Suspense>
  );
}
