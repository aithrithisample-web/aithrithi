"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Crown,
  Truck,
  Sparkles,
  Headphones,
  Check,
  MessageCircle,
  Loader2,
  ArrowRight,
  ShieldCheck,
  CreditCard,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export default function MembershipStorefrontPage() {
  const [config, setConfig] = useState<any>(null);
  const [activeMembership, setActiveMembership] = useState<any>(null);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");

  const [gateways, setGateways] = useState<any[]>([]);
  const [selectedGateway, setSelectedGateway] = useState("RAZORPAY");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [activatedPass, setActivatedPass] = useState<any>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [memRes, meRes, gwRes] = await Promise.all([
        fetch("/api/store/membership").then((r) => r.json()).catch(() => null),
        fetch("/api/customer/auth/me").then((r) => r.json()).catch(() => null),
        fetch("/api/admin/settings/payments").then((r) => r.json()).catch(() => null),
      ]);

      if (memRes?.success) {
        setConfig(memRes.config);
        setActiveMembership(memRes.activeMembership);
        if (memRes.config?.plans?.length > 0) {
          setSelectedPlan((prev: any) => prev || memRes.config.plans[memRes.config.plans.length - 1] || memRes.config.plans[0]);
        }
      }

      if (meRes?.authenticated && meRes.customer) {
        setCustomerName(meRes.customer.name || "");
        setCustomerEmail(meRes.customer.email || "");
        setCustomerPhone(meRes.customer.phone || "");
      }

      if (gwRes?.success && Array.isArray(gwRes.gateways)) {
        const enabledOnline = gwRes.gateways.filter((g: any) => g.isEnabled);
        setGateways(enabledOnline);
        const preferred = enabledOnline.find((g: any) => g.provider === "RAZORPAY") || enabledOnline[0];
        if (preferred) setSelectedGateway(preferred.provider);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    if (!document.getElementById("razorpay-checkout-script")) {
      const script = document.createElement("script");
      script.id = "razorpay-checkout-script";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  const finalizePurchase = async (transactionId?: string) => {
    const res = await fetch("/api/store/membership/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planId: selectedPlan.id,
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod: selectedPlan.price <= 0 ? "FREE" : selectedGateway,
        transactionId: transactionId || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Failed to activate membership.");
    }
    setActiveMembership(data.membership);
    setActivatedPass(data.record);
    window.dispatchEvent(new Event("avro-auth-updated"));
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlan) return;
    setErrorMsg("");
    setSubmitting(true);

    try {
      if (selectedPlan.price > 0 && selectedGateway === "RAZORPAY") {
        const rzpGw = gateways.find((g) => g.provider === "RAZORPAY");
        const keyId = rzpGw?.config?.keyId?.trim();
        if (!keyId) {
          throw new Error("Online Razorpay gateway is not configured yet. Please pick another enabled payment method or contact support.");
        }
        if (!window.Razorpay) {
          throw new Error("Razorpay payment window failed to load. Please refresh and try again.");
        }

        const rzp = new window.Razorpay({
          key: keyId,
          amount: Math.round(selectedPlan.price * 100),
          currency: "INR",
          name: config?.programName || "Aithrithi Royale Club",
          description: `${selectedPlan.name} (${selectedPlan.durationDays} Days)`,
          handler: async function (response: any) {
            try {
              await finalizePurchase(response.razorpay_payment_id || `MEM_RZP_${Date.now()}`);
            } catch (err: any) {
              setErrorMsg(err.message || "Membership activation failed.");
            } finally {
              setSubmitting(false);
            }
          },
          prefill: {
            name: customerName,
            email: customerEmail,
            contact: customerPhone,
          },
          theme: { color: "#58111A" },
          modal: {
            ondismiss: () => setSubmitting(false),
          },
        });
        rzp.on("payment.failed", (resp: any) => {
          setErrorMsg(resp.error?.description || "Payment failed.");
          setSubmitting(false);
        });
        rzp.open();
        return;
      }

      await finalizePurchase(`MEM_${selectedGateway}_${Date.now()}`);
    } catch (err: any) {
      setErrorMsg(err.message || "Could not complete membership activation.");
    } finally {
      if (selectedGateway !== "RAZORPAY" || selectedPlan.price <= 0) {
        setSubmitting(false);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 font-sans">
        <Loader2 className="w-7 h-7 animate-spin text-[#58111A]" />
        <span className="text-xs uppercase tracking-[0.16em] text-stone-500">
          Loading Membership Club...
        </span>
      </div>
    );
  }

  if (!config || config.enabled === false) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4 font-sans">
        <Crown className="w-10 h-10 text-stone-400 mx-auto" />
        <h1 className="text-2xl font-medium uppercase tracking-[0.08em]">
          Membership Program Paused
        </h1>
        <p className="text-xs text-stone-500">
          New membership enrollments are currently paused by store administration.
        </p>
        <Link
          href="/shop"
          className="inline-block px-6 py-3 bg-[#191919] text-white text-xs font-bold uppercase tracking-[0.16em]"
        >
          Continue Shopping
        </Link>
      </div>
    );
  }

  const vipWhatsAppClean = String(
    activeMembership?.priorityWhatsAppNumber || config.priorityWhatsAppNumber || "+919496590984"
  ).replace(/[^0-9]/g, "");
  const vipWhatsAppHref = `https://wa.me/${vipWhatsAppClean}?text=${encodeURIComponent(
    `[VIP PRIORITY SUPPORT · ${activeMembership?.planName || "Member"}] Hello! I am ${customerName || activeMembership?.planName || "an active member"} (${customerEmail || ""}) and would like priority assistance.`
  )}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-12 font-sans">
      {/* Hero Banner Header */}
      <div className="bg-[#58111A] text-white p-8 sm:p-12 relative overflow-hidden border border-[#DEB660]/40 shadow-xl">
        <div className="max-w-2xl space-y-3 relative z-10">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#DEB660]/20 border border-[#DEB660]/50 text-[#DEB660] text-[10px] font-bold uppercase tracking-[0.18em]">
            <Crown className="w-3.5 h-3.5" />
            <span>{config.heroBadge || "VIP ATELIER MEMBERSHIP"}</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-medium tracking-tight text-white">
            {config.programName}
          </h1>
          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            {config.tagline}
          </p>
          {config.exclusiveOffersNote && (
            <p className="text-[11px] text-[#DEB660] font-medium pt-1">
              ✦ {config.exclusiveOffersNote}
            </p>
          )}
        </div>
      </div>

      {/* Active Membership Pass OR Just-Activated Confirmation */}
      {(activeMembership?.isMember || activatedPass) && (
        <div className="bg-gradient-to-r from-amber-50 to-[#FAF7F5] border-2 border-[#DEB660] p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-emerald-600 text-white text-[10px] font-bold uppercase tracking-wider">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Active Member Pass</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#191919]">
              {activeMembership?.planName || activatedPass?.planName}
            </h2>
            <p className="text-xs text-stone-600">
              {activeMembership?.discountPercent > 0 && (
                <span>
                  Automatic <strong>{activeMembership.discountPercent}% Offer</strong> on every order ·{" "}
                </span>
              )}
              {activeMembership?.freeShipping && <span><strong>Free Express Shipping</strong> · </span>}
              {activeMembership?.prioritySupport && <span><strong>Priority Support</strong> · </span>}
              {activeMembership?.expiresAt && (
                <span>Valid until {new Date(activeMembership.expiresAt).toLocaleDateString("en-IN")}</span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {activeMembership?.prioritySupport && (
              <a
                href={vipWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 bg-[#25D366] hover:bg-[#1FB658] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Priority VIP WhatsApp</span>
              </a>
            )}
            <Link
              href="/shop"
              className="px-5 py-3 bg-[#191919] hover:bg-[#58111A] text-white text-xs font-bold uppercase tracking-[0.14em] inline-flex items-center gap-2 transition-colors"
            >
              <span>Shop with Member Perks</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      )}

      {/* Three Key Member Benefits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-[#E7E7E7] p-6 space-y-2">
          <Sparkles className="w-6 h-6 text-[#58111A]" />
          <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#191919]">
            Exclusive Member Offers
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Your extra member savings apply automatically on Cart &amp; Checkout — stackable with store celebrations.
          </p>
        </div>

        <div className="bg-white border border-[#E7E7E7] p-6 space-y-2">
          <Truck className="w-6 h-6 text-[#58111A]" />
          <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#191919]">
            Complimentary Express Shipping
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            {config.freeShippingAlways
              ? "Enjoy zero shipping charges on every order with no minimum cart threshold."
              : "Enjoy member-configured shipping advantages across India."}
          </p>
        </div>

        <div className="bg-white border border-[#E7E7E7] p-6 space-y-2">
          <Headphones className="w-6 h-6 text-[#58111A]" />
          <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-[#191919]">
            {config.prioritySupportLabel || "Priority VIP Support"}
          </h3>
          <p className="text-xs text-stone-600 leading-relaxed">
            Priority order handling and dedicated one-tap WhatsApp stylist &amp; customer care access.
          </p>
        </div>
      </div>

      {/* Membership Plans & Instant Activation Checkout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Plans Column */}
        <div className="lg:col-span-7 space-y-4">
          <div>
            <h2 className="text-xl font-medium uppercase tracking-[0.08em] text-[#191919]">
              Choose Your Membership Tier
            </h2>
            <p className="text-xs text-stone-500 mt-1">
              Instant activation immediately after payment.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(config.plans || []).map((plan: any) => {
              const isSelected = selectedPlan?.id === plan.id;
              return (
                <div
                  key={plan.id}
                  onClick={() => setSelectedPlan(plan)}
                  className={`p-6 border cursor-pointer transition-all flex flex-col justify-between space-y-4 ${
                    isSelected
                      ? "bg-[#FDFBF7] border-[#58111A] ring-2 ring-[#58111A]/15 shadow-md"
                      : "bg-white border-[#E7E7E7] hover:border-[#DEB660]"
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#58111A]">
                        {plan.name}
                      </span>
                      {plan.badgeText && (
                        <span className="px-2 py-0.5 bg-[#DEB660] text-black text-[9px] font-extrabold uppercase tracking-wider">
                          {plan.badgeText}
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold text-[#191919]">
                        ₹{Number(plan.price).toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs text-stone-500">/ {plan.durationDays} days</span>
                    </div>

                    {plan.tagline && <p className="text-xs text-stone-600">{plan.tagline}</p>}

                    <ul className="space-y-2 pt-2 border-t border-[#F0F0F0] text-xs text-[#191919]">
                      {plan.discountPercent > 0 && (
                        <li className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Extra {plan.discountPercent}% instant member discount</span>
                        </li>
                      )}
                      {plan.freeShipping && config.freeShippingAlways && (
                        <li className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Complimentary express shipping</span>
                        </li>
                      )}
                      {plan.prioritySupport && config.prioritySupportEnabled && (
                        <li className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>Priority concierge &amp; order handling</span>
                        </li>
                      )}
                      {(plan.perks || []).map((perk: string, idx: number) => (
                        <li key={idx} className="flex items-start gap-2 text-stone-600">
                          <Check className="w-3.5 h-3.5 text-[#DEB660] shrink-0 mt-0.5" />
                          <span>{perk}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    className={`w-full py-2.5 text-xs font-bold uppercase tracking-[0.16em] transition-colors ${
                      isSelected
                        ? "bg-[#58111A] text-white"
                        : "bg-stone-100 text-[#191919] hover:bg-stone-200"
                    }`}
                  >
                    {isSelected ? "Selected Plan ✓" : "Select Plan"}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Purchase Checkout Form */}
        <div className="lg:col-span-5 bg-white border border-[#E7E7E7] p-6 sm:p-8 shadow-xs space-y-5">
          <div className="border-b border-[#E7E7E7] pb-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#DEB660] block">
              Instant Enrollment
            </span>
            <h3 className="text-lg font-medium uppercase tracking-[0.06em] text-[#191919]">
              {selectedPlan ? `Join ${selectedPlan.name}` : "Complete Membership"}
            </h3>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleJoinSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold uppercase tracking-wider text-[11px] mb-1">
                Full Name *
              </label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 border border-[#E7E7E7] focus:outline-none focus:border-[#58111A]"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-[11px] mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="Used to apply automatic discounts & tracking"
                className="w-full px-3.5 py-2.5 border border-[#E7E7E7] focus:outline-none focus:border-[#58111A]"
              />
            </div>

            <div>
              <label className="block font-semibold uppercase tracking-wider text-[11px] mb-1">
                WhatsApp Mobile Number *
              </label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Mobile number for priority concierge"
                className="w-full px-3.5 py-2.5 border border-[#E7E7E7] focus:outline-none focus:border-[#58111A]"
              />
            </div>

            {selectedPlan && selectedPlan.price > 0 && gateways.length > 0 && (
              <div className="space-y-2 pt-1">
                <label className="block font-semibold uppercase tracking-wider text-[11px]">
                  Payment Method
                </label>
                <div className="space-y-2">
                  {gateways.map((gw: any) => (
                    <label
                      key={gw.provider}
                      className={`flex items-center justify-between p-3 border cursor-pointer ${
                        selectedGateway === gw.provider
                          ? "border-[#58111A] bg-[#FAF7F5]"
                          : "border-[#E7E7E7]"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="radio"
                          name="memGateway"
                          checked={selectedGateway === gw.provider}
                          onChange={() => setSelectedGateway(gw.provider)}
                          className="accent-[#58111A]"
                        />
                        <CreditCard className="w-4 h-4 text-[#58111A]" />
                        <span className="font-semibold text-[#191919]">{gw.title || gw.provider}</span>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !selectedPlan}
              className="w-full py-3.5 bg-[#58111A] hover:bg-[#191919] text-white text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Activating...</span>
                </>
              ) : (
                <>
                  <span>
                    {selectedPlan?.price > 0
                      ? `Buy Membership (₹${Number(selectedPlan.price).toLocaleString("en-IN")})`
                      : "Activate Membership"}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>

            <div className="flex items-center justify-center gap-1.5 text-[10px] text-stone-500 pt-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Secured checkout · Benefits unlock immediately after activation</span>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
