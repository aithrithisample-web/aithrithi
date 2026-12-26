"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Crown,
  Check,
  ShoppingBag,
  Sparkles,
  Truck,
  Headphones,
  ArrowRight,
  X,
  Loader2,
  CreditCard,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useCart } from "@/context/cart-context";
import type { MembershipConfig, MembershipPlan } from "@/lib/membership";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

export function HomeMembershipSection({
  config,
  sectionTitle,
  sectionSubtitle,
  cardBgColor = "#FFFFFF",
  textColor = "#222222",
  textMutedColor = "#878787",
  primaryColor = "#58111A",
  accentColor = "#DEB660",
  btnBorderRadius = "0px",
}: {
  config: MembershipConfig;
  sectionTitle?: string;
  sectionSubtitle?: string;
  cardBgColor?: string;
  textColor?: string;
  textMutedColor?: string;
  primaryColor?: string;
  accentColor?: string;
  btnBorderRadius?: string;
}) {
  const { addToCart, membership: activeMem, syncCartPrices } = useCart();

  const [addedPlanId, setAddedPlanId] = useState<string | null>(null);
  const [buyModalPlan, setBuyModalPlan] = useState<MembershipPlan | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [gateways, setGateways] = useState<any[]>([]);
  const [selectedGateway, setSelectedGateway] = useState("RAZORPAY");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [activatedSuccess, setActivatedSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!buyModalPlan) return;
    if (!document.getElementById("razorpay-checkout-script")) {
      const script = document.createElement("script");
      script.id = "razorpay-checkout-script";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }

    fetch("/api/customer/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d.customer) {
          setCustomerName((prev) => prev || d.customer.name || "");
          setCustomerEmail((prev) => prev || d.customer.email || "");
          setCustomerPhone((prev) => prev || d.customer.phone || "");
        }
      })
      .catch(() => {});

    fetch("/api/admin/settings/payments")
      .then((r) => r.json())
      .then((d) => {
        if (d?.success && Array.isArray(d.gateways)) {
          const enabled = d.gateways.filter((g: any) => g.isEnabled);
          setGateways(enabled);
          const pref = enabled.find((g: any) => g.provider === "RAZORPAY") || enabled[0];
          if (pref) setSelectedGateway(pref.provider);
        }
      })
      .catch(() => {});
  }, [buyModalPlan]);

  const activePlans = (config?.plans || []).filter((p) => p.isActive);
  if (!config?.enabled || activePlans.length === 0) {
    return null;
  }

  const handleAddMembershipToBag = (plan: MembershipPlan) => {
    addToCart(
      {
        id: `membership:${plan.id}`,
        productId: `membership:${plan.id}`,
        variantId: null,
        title: `${plan.name}`,
        variantTitle: `${plan.durationDays} Days VIP Membership`,
        price: plan.price,
        sku: `VIP-${plan.id.slice(-6).toUpperCase()}`,
        image: plan.imageUrl || undefined,
        isMembershipItem: true,
        membershipPlanId: plan.id,
      },
      1
    );
    setAddedPlanId(plan.id);
    setTimeout(() => setAddedPlanId(null), 2600);
  };

  const finalizePurchase = async (plan: MembershipPlan, transactionId?: string) => {
    const res = await fetch("/api/store/membership/purchase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        planId: plan.id,
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod: plan.price <= 0 ? "FREE" : selectedGateway,
        transactionId: transactionId || undefined,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Could not activate membership.");
    }
    await syncCartPrices(undefined, customerEmail.trim());
    window.dispatchEvent(new Event("avro-auth-updated"));
    setActivatedSuccess(plan.name);
    setBuyModalPlan(null);
  };

  const handleQuickBuySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!buyModalPlan) return;
    setErrorMsg("");
    setSubmitting(true);

    try {
      if (buyModalPlan.price > 0 && selectedGateway === "RAZORPAY") {
        const rzpGw = gateways.find((g) => g.provider === "RAZORPAY");
        const keyId = rzpGw?.config?.keyId?.trim();
        if (!keyId) {
          throw new Error("Online Razorpay gateway is not configured. Please choose another payment method.");
        }
        if (!window.Razorpay) {
          throw new Error("Razorpay payment window failed to load. Please refresh and try again.");
        }

        const rzp = new window.Razorpay({
          key: keyId,
          amount: Math.round(buyModalPlan.price * 100),
          currency: "INR",
          name: config.programName || "VIP Membership",
          description: `${buyModalPlan.name} (${buyModalPlan.durationDays} Days)`,
          handler: async function (response: any) {
            try {
              await finalizePurchase(buyModalPlan, response.razorpay_payment_id || `MEM_RZP_${Date.now()}`);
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
          theme: { color: primaryColor },
          modal: { ondismiss: () => setSubmitting(false) },
        });
        rzp.on("payment.failed", (resp: any) => {
          setErrorMsg(resp.error?.description || "Payment failed.");
          setSubmitting(false);
        });
        rzp.open();
        return;
      }

      await finalizePurchase(buyModalPlan, `MEM_${selectedGateway}_${Date.now()}`);
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to activate membership.");
    } finally {
      if (selectedGateway !== "RAZORPAY" || buyModalPlan.price <= 0) {
        setSubmitting(false);
      }
    }
  };

  return (
    <section
      id="membership"
      className="avro-section-defer max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 mt-12 sm:mt-16 pt-8 sm:pt-10 border-t border-[#E7E7E7]"
    >
      {/* Header matching Storefront Editorial Style */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span
            className="text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-[0.18em] block mb-1"
            style={{ color: accentColor }}
          >
            ★ {config.heroBadge || "VIP MEMBERSHIP"}
          </span>
          <h2 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight" style={{ color: textColor }}>
            {sectionTitle || config.programName || "VIP Membership Passes"}
          </h2>
          <p className="text-xs font-sans tracking-wide mt-1 max-w-2xl" style={{ color: textMutedColor }}>
            {sectionSubtitle || config.tagline}
          </p>
        </div>
        <Link
          href="/membership"
          style={{ color: textColor }}
          className="text-xs font-sans font-bold tracking-[0.14em] uppercase hover:opacity-75 transition-opacity flex items-center gap-1 shrink-0"
        >
          <span>Compare Member Perks</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Activation Notice */}
      {(activatedSuccess || activeMem?.isMember) && (
        <div className="p-3.5 bg-amber-50 border border-[#DEB660] text-xs text-amber-950 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>{activatedSuccess || activeMem.planName} Active!</strong>
              {activeMem?.discountPercent > 0 ? ` ${activeMem.discountPercent}% Member Savings` : ""}
              {activeMem?.freeShipping ? " · Free Express Shipping" : ""}
              {activeMem?.prioritySupport ? " · Priority VIP Support" : ""} unlocked automatically at checkout.
            </span>
          </div>
          <Link href="/account" className="font-bold underline text-[#58111A]">
            View Pass →
          </Link>
        </div>
      )}

      {/* Product-Style Grid of Membership Plans */}
      <div
        className={`grid grid-cols-2 ${
          activePlans.length === 2
            ? "lg:grid-cols-2 max-w-3xl mx-auto"
            : activePlans.length === 3
            ? "lg:grid-cols-3"
            : "lg:grid-cols-4"
        } gap-3 sm:gap-6`}
      >
        {activePlans.map((plan) => {
          const isAdded = addedPlanId === plan.id;
          return (
            <div
              key={plan.id}
              className="group rounded-none transition-all duration-300 flex flex-col justify-between relative border border-[#E7E7E7] p-2.5 sm:p-3 hover:border-[#DEB660] hover:shadow-md"
              style={{ backgroundColor: cardBgColor }}
            >
              <div>
                {/* 2:3 Portrait Card Media (Just like ProductCard!) */}
                <div
                  onClick={() => setBuyModalPlan(plan)}
                  className="block relative aspect-[2/3] overflow-hidden cursor-pointer"
                  style={{ backgroundColor: primaryColor }}
                >
                  {plan.imageUrl ? (
                    <img
                      src={plan.imageUrl}
                      alt={plan.name}
                      className="w-full h-full object-cover transform-gpu transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div
                      className="w-full h-full p-4 sm:p-6 flex flex-col items-center justify-between text-center text-white relative"
                      style={{
                        background: `linear-gradient(155deg, ${primaryColor} 0%, #24070B 100%)`,
                      }}
                    >
                      <div className="w-full flex items-center justify-between text-[9px] uppercase tracking-[0.16em] text-white/75">
                        <span>ROYAL PASS</span>
                        <span>{plan.durationDays}D</span>
                      </div>

                      <div className="space-y-2.5 my-auto">
                        <div
                          className="w-11 h-11 sm:w-12 sm:h-12 mx-auto rounded-full flex items-center justify-center border"
                          style={{ borderColor: accentColor, backgroundColor: "rgba(222,182,96,0.12)" }}
                        >
                          <Crown className="w-5 h-5 sm:w-6 sm:h-6" style={{ color: accentColor }} />
                        </div>
                        <span
                          className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.18em] block"
                          style={{ color: accentColor }}
                        >
                          {plan.name}
                        </span>
                        {plan.discountPercent > 0 && (
                          <div className="text-xl sm:text-3xl font-bold tracking-tight text-white">
                            {plan.discountPercent}% OFF
                          </div>
                        )}
                      </div>

                      <div className="w-full pt-2.5 border-t border-white/15 space-y-1 text-[9px] sm:text-[10px] text-white/85">
                        {plan.freeShipping && config.freeShippingAlways && (
                          <div className="flex items-center justify-center gap-1">
                            <Truck className="w-3 h-3" style={{ color: accentColor }} />
                            <span>Free Express Shipping</span>
                          </div>
                        )}
                        {plan.prioritySupport && config.prioritySupportEnabled && (
                          <div className="flex items-center justify-center gap-1">
                            <Headphones className="w-3 h-3" style={{ color: accentColor }} />
                            <span>Priority VIP Support</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Corner Badge just like ProductCard Sale/Sold Out */}
                  <div className="absolute top-2.5 left-2.5 z-10">
                    <span
                      className="px-2 py-0.5 text-[9px] font-sans font-semibold tracking-[0.12em] uppercase"
                      style={{
                        backgroundColor: accentColor,
                        color: "#191919",
                      }}
                    >
                      {plan.badgeText || "MEMBERSHIP"}
                    </span>
                  </div>
                </div>

                {/* Product Info Typography Matching ProductCard */}
                <div className="pt-2.5 sm:pt-3 space-y-1 text-left">
                  <button
                    type="button"
                    onClick={() => setBuyModalPlan(plan)}
                    className="text-left w-full cursor-pointer"
                  >
                    <h3
                      className="font-sans font-medium text-[12px] sm:text-[14px] uppercase tracking-[0.08em] leading-[1.45] line-clamp-2 hover:opacity-80"
                      style={{ color: textColor }}
                    >
                      {plan.name} ({plan.durationDays} Days)
                    </h3>
                  </button>

                  <div className="pt-0.5 flex items-baseline gap-2">
                    <span className="text-xs sm:text-[14px] font-semibold font-sans" style={{ color: textColor }}>
                      Rs. {Number(plan.price).toLocaleString("en-IN")}.00
                    </span>
                    {plan.discountPercent > 0 && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                        +{plan.discountPercent}% Extra Savings
                      </span>
                    )}
                  </div>

                  <p className="text-[10.5px] line-clamp-2 leading-relaxed pt-0.5" style={{ color: textMutedColor }}>
                    {[
                      plan.freeShipping && config.freeShippingAlways ? "Free Shipping" : null,
                      plan.prioritySupport && config.prioritySupportEnabled ? "Priority Support" : null,
                      plan.tagline || null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
              </div>

              {/* Action Buttons (Buy Now & Add to Bag just like a product!) */}
              <div className="pt-3 mt-2 border-t border-[#F0F0F0] grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setBuyModalPlan(plan)}
                  style={{
                    backgroundColor: primaryColor,
                    borderRadius: btnBorderRadius,
                  }}
                  className="py-2 px-2 text-white text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-[0.12em] hover:opacity-90 transition-opacity cursor-pointer text-center"
                >
                  Buy Now
                </button>
                <button
                  type="button"
                  onClick={() => handleAddMembershipToBag(plan)}
                  style={{
                    borderRadius: btnBorderRadius,
                    borderColor: textColor,
                    color: textColor,
                  }}
                  className="py-2 px-2 border bg-white hover:bg-[#DEB660] hover:border-[#DEB660] hover:text-black text-[10px] sm:text-[11px] font-sans font-bold uppercase tracking-[0.1em] transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <ShoppingBag className="w-3 h-3" />
                  <span>{isAdded ? "Added ✓" : "Add Bag"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Added to Bag Quick Bar */}
      {addedPlanId && (
        <div className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 z-50 bg-[#191919] text-white px-5 py-3 shadow-2xl flex items-center gap-4 text-xs">
          <span className="font-medium">Membership pass added to your Shopping Bag!</span>
          <Link href="/checkout" className="font-bold uppercase tracking-wider text-[#DEB660] underline">
            Checkout Now →
          </Link>
        </div>
      )}

      {/* Quick Buy Membership Modal */}
      {buyModalPlan && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full border border-[#E7E7E7] shadow-2xl overflow-hidden text-xs">
            <div
              className="px-5 py-4 text-white flex items-center justify-between"
              style={{ backgroundColor: primaryColor }}
            >
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4" style={{ color: accentColor }} />
                <div>
                  <strong className="text-sm block leading-tight">{buyModalPlan.name}</strong>
                  <span className="text-[10px] text-white/80">
                    ₹{Number(buyModalPlan.price).toLocaleString("en-IN")} · {buyModalPlan.durationDays} Days Access
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBuyModalPlan(null)}
                className="p-1 text-white/80 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleQuickBuySubmit} className="p-5 space-y-3.5">
              {/* Included Perks Pill Summary */}
              <div className="p-3 bg-[#FAF7F5] border border-[#E7E7E7] space-y-1">
                {buyModalPlan.discountPercent > 0 && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#191919]">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Extra {buyModalPlan.discountPercent}% automatic discount on orders</span>
                  </div>
                )}
                {buyModalPlan.freeShipping && config.freeShippingAlways && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#191919]">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Complimentary free shipping across India</span>
                  </div>
                )}
                {buyModalPlan.prioritySupport && config.prioritySupportEnabled && (
                  <div className="flex items-center gap-1.5 text-[11px] text-[#191919]">
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Priority VIP support &amp; WhatsApp concierge</span>
                  </div>
                )}
              </div>

              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 flex items-center gap-2 text-[11px]">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full px-3 py-2 border border-[#E7E7E7] focus:outline-none focus:border-[#58111A]"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email to activate VIP perks"
                  className="w-full px-3 py-2 border border-[#E7E7E7] focus:outline-none focus:border-[#58111A]"
                />
              </div>

              <div>
                <label className="block font-semibold uppercase tracking-wider text-[10px] mb-1">
                  WhatsApp Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="WhatsApp number for priority support"
                  className="w-full px-3 py-2 border border-[#E7E7E7] focus:outline-none focus:border-[#58111A]"
                />
              </div>

              {buyModalPlan.price > 0 && gateways.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block font-semibold uppercase tracking-wider text-[10px]">
                    Payment Method
                  </label>
                  <div className="grid grid-cols-1 gap-1.5">
                    {gateways.map((gw: any) => (
                      <label
                        key={gw.provider}
                        className={`flex items-center gap-2 p-2.5 border cursor-pointer ${
                          selectedGateway === gw.provider ? "border-[#58111A] bg-[#FAF7F5]" : "border-[#E7E7E7]"
                        }`}
                      >
                        <input
                          type="radio"
                          name="quickMemGw"
                          checked={selectedGateway === gw.provider}
                          onChange={() => setSelectedGateway(gw.provider)}
                          className="accent-[#58111A]"
                        />
                        <CreditCard className="w-3.5 h-3.5 text-[#58111A]" />
                        <span className="font-semibold text-[#191919]">{gw.title || gw.provider}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: primaryColor }}
                className="w-full py-3 text-white text-xs font-bold uppercase tracking-[0.16em] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Processing...</span>
                  </>
                ) : (
                  <span>
                    {buyModalPlan.price > 0
                      ? `Pay & Activate (₹${Number(buyModalPlan.price).toLocaleString("en-IN")})`
                      : "Activate Free Membership"}
                  </span>
                )}
              </button>

              <div className="flex items-center justify-between pt-1 text-[10px] text-stone-500">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Instant activation
                </span>
                <button
                  type="button"
                  onClick={() => {
                    handleAddMembershipToBag(buyModalPlan);
                    setBuyModalPlan(null);
                  }}
                  className="underline font-semibold text-[#58111A] cursor-pointer"
                >
                  Or Add to Shopping Bag
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
}
