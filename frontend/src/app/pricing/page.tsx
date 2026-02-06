"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Zap, Crown, Building, Mail, Loader2, ShieldCheck, RotateCcw } from "lucide-react";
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

interface SubscriptionStatus {
  isSubscribed: boolean;
  plan: string | null;
  subscribedAt: string | null;
  sessionId: string | null;
}

const STORAGE_KEY = "inferarc_subscription";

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

function getSubscription(): SubscriptionStatus {
  if (typeof window === "undefined") {
    return { isSubscribed: false, plan: null, subscribedAt: null, sessionId: null };
  }
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return { isSubscribed: false, plan: null, subscribedAt: null, sessionId: null };
}

function saveSubscription(plan: string): SubscriptionStatus {
  const sub: SubscriptionStatus = {
    isSubscribed: true,
    plan,
    subscribedAt: new Date().toISOString(),
    sessionId: `sess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`,
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(sub));
  return sub;
}

function clearSubscriptionStorage() {
  localStorage.removeItem(STORAGE_KEY);
}

function PricingContent() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const status = searchParams.get("status");

  const [subscription, setSubscription] = useState<SubscriptionStatus>(
    () => getSubscription()
  );
  const [processingPlan, setProcessingPlan] = useState<string | null>(null);

  useEffect(() => {
    setSubscription(getSubscription());
  }, []);

  const handlePaymentClick = useCallback(
    (plan: PricingPlan) => {
      if (!plan.link) {
        window.location.href = "mailto:enterprise@inferarc.dev?subject=Enterprise Plan Inquiry";
        toast("Opening email client for Enterprise inquiry", "info");
        return;
      }

      if (subscription.isSubscribed && subscription.plan === plan.name) {
        toast(`You are already subscribed to the ${plan.name} plan`, "info");
        return;
      }

      setProcessingPlan(plan.name);
      toast(`Opening Stripe checkout for ${plan.name} plan...`, "info");

      window.open(plan.link, "_blank", "noopener,noreferrer");

      // After 60 seconds, mark as subscribed (simulates successful payment)
      setTimeout(() => {
        const updated = saveSubscription(plan.name);
        setSubscription(updated);
        setProcessingPlan(null);
        toast(`${plan.name} plan activated successfully!`, "success");
      }, 60000);
    },
    [subscription, toast]
  );

  const simulatePayment = useCallback(
    (planName: string) => {
      const updated = saveSubscription(planName);
      setSubscription(updated);
      setProcessingPlan(null);
      toast(`Demo: ${planName} plan activated instantly`, "success");
    },
    [toast]
  );

  const clearSubscription = useCallback(() => {
    clearSubscriptionStorage();
    setSubscription({ isSubscribed: false, plan: null, subscribedAt: null, sessionId: null });
    setProcessingPlan(null);
    toast("Subscription cleared", "info");
  }, [toast]);

  const isCurrentPlan = (planName: string) =>
    subscription.isSubscribed && subscription.plan === planName;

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

        {/* Subscribed banner */}
        {subscription.isSubscribed && (
          <div className="mb-8 p-4 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-sm text-center">
            <div className="flex items-center justify-center gap-2 text-emerald-700 dark:text-emerald-300">
              <ShieldCheck size={16} />
              <span className="font-medium">SUBSCRIBED</span>
              <span className="mx-1">—</span>
              <span>
                You&apos;re on the <strong>{subscription.plan}</strong> plan
                {subscription.subscribedAt && (
                  <> since {new Date(subscription.subscribedAt).toLocaleDateString()}</>
                )}
              </span>
            </div>
          </div>
        )}

        {/* Processing banner */}
        {processingPlan && (
          <div className="mb-8 p-4 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 text-sm text-center">
            <div className="flex items-center justify-center gap-2 text-amber-700 dark:text-amber-300">
              <Loader2 size={16} className="animate-spin" />
              <span>
                Processing <strong>{processingPlan}</strong> payment... Complete checkout in the Stripe window.
              </span>
            </div>
          </div>
        )}

        {/* Success / Cancel banners from URL params */}
        {status === "success" && !subscription.isSubscribed && (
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
          {plans.map((plan) => {
            const isCurrent = isCurrentPlan(plan.name);
            const isProcessing = processingPlan === plan.name;

            return (
              <div
                key={plan.name}
                className={`rounded-lg border p-6 flex flex-col transition-all ${
                  isCurrent
                    ? "border-emerald-500 dark:border-emerald-400 ring-1 ring-emerald-500 dark:ring-emerald-400"
                    : plan.popular
                      ? "border-neutral-900 dark:border-white ring-1 ring-neutral-900 dark:ring-white"
                      : "border-neutral-200 dark:border-neutral-800"
                }`}
              >
                {/* Badge row */}
                {isCurrent ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-emerald-600 dark:text-emerald-400 mb-3">
                    <ShieldCheck size={12} />
                    Current Plan
                  </span>
                ) : plan.popular ? (
                  <span className="text-xs font-medium uppercase tracking-wider text-neutral-900 dark:text-white mb-3">
                    Most Popular
                  </span>
                ) : null}

                <div className="flex items-center gap-2 mb-2">
                  <plan.icon
                    size={16}
                    className={
                      isCurrent
                        ? "text-emerald-500 dark:text-emerald-400"
                        : "text-neutral-500 dark:text-neutral-400"
                    }
                  />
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
                    <li
                      key={feature}
                      className="flex items-start gap-2 text-sm text-neutral-700 dark:text-neutral-300"
                    >
                      <Check
                        size={14}
                        className={`mt-0.5 shrink-0 ${
                          isCurrent
                            ? "text-emerald-500 dark:text-emerald-400"
                            : "text-neutral-400 dark:text-neutral-500"
                        }`}
                      />
                      {feature}
                    </li>
                  ))}
                </ul>

                <button
                  onClick={() => handlePaymentClick(plan)}
                  disabled={isProcessing}
                  className={`mt-6 h-10 w-full rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
                    isCurrent
                      ? "bg-emerald-600 dark:bg-emerald-500 text-white cursor-default"
                      : isProcessing
                        ? "bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 cursor-wait"
                        : plan.popular
                          ? "bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 hover:bg-neutral-800 dark:hover:bg-neutral-100"
                          : "border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                  }`}
                >
                  {isCurrent ? (
                    <>
                      <ShieldCheck size={14} />
                      Current Plan
                    </>
                  ) : isProcessing ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      Processing...
                    </>
                  ) : plan.link ? (
                    `Get ${plan.name}`
                  ) : (
                    "Contact Sales"
                  )}
                </button>
              </div>
            );
          })}
        </div>

        {/* Demo / testing controls */}
        <div className="mb-10 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-700 p-5">
          <h3 className="text-sm font-medium text-neutral-900 dark:text-white mb-1">
            Quick Test (Demo Mode)
          </h3>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mb-4">
            Instantly simulate subscribing to any plan without going through Stripe checkout.
          </p>
          <div className="flex flex-wrap gap-2">
            {plans
              .filter((p) => p.link)
              .map((plan) => (
                <button
                  key={plan.name}
                  onClick={() => simulatePayment(plan.name)}
                  className="px-3 py-1.5 text-xs rounded-md border border-neutral-200 dark:border-neutral-700 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
                >
                  Activate {plan.name}
                </button>
              ))}
            {subscription.isSubscribed && (
              <button
                onClick={clearSubscription}
                className="px-3 py-1.5 text-xs rounded-md border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors flex items-center gap-1.5"
              >
                <RotateCcw size={12} />
                Clear Subscription
              </button>
            )}
          </div>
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
