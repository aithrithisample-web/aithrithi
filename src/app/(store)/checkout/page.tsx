"use client";

import { useState, useEffect } from "react";
import { useCart } from "@/context/cart-context";
import Link from "next/link";
import {
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Truck,
  CreditCard,
  ArrowRight,
  Printer,
  ShoppingBag,
  Loader2,
  Building2,
} from "lucide-react";

declare global {
  interface Window {
    Razorpay?: any;
  }
}

const FALLBACK_GATEWAYS = [
  {
    provider: "COD",
    title: "Cash on Delivery (COD)",
    description: "Pay with cash or UPI QR scan upon doorstep courier delivery.",
    isEnabled: true,
    isTestMode: false,
    config: {},
  },
];

export default function StoreCheckoutPage() {
  const {
    items,
    subtotal,
    couponDiscount,
    memberDiscount,
    discount,
    shippingFee,
    total,
    membership,
    appliedCoupon,
    clearCart,
    syncCartPrices,
  } = useCart();

  const [availableGateways, setAvailableGateways] = useState<any[]>(FALLBACK_GATEWAYS);
  const [selectedGateway, setSelectedGateway] = useState("COD");
  const [loadingGateways, setLoadingGateways] = useState(true);

  // Form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [addressLine1, setAddressLine1] = useState("");
  const [addressLine2, setAddressLine2] = useState("");
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [postalCode, setPostalCode] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  // Capture abandoned checkout once customer starts filling contact info
  useEffect(() => {
    if (confirmedOrder || items.length === 0) return;
    if (!email.trim() && phone.replace(/\D/g, "").length < 8) return;

    const timer = setTimeout(() => {
      fetch("/api/store/abandoned", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: name,
          customerEmail: email,
          customerPhone: phone,
          items,
          totalValue: total,
        }),
      }).catch(() => {});
    }, 1500);

    return () => clearTimeout(timer);
  }, [name, email, phone, items, total, confirmedOrder]);

  // Load Razorpay script dynamically
  useEffect(() => {
    if (!document.getElementById("razorpay-checkout-script")) {
      const script = document.createElement("script");
      script.id = "razorpay-checkout-script";
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      document.body.appendChild(script);
    }
  }, []);

  useEffect(() => {
    syncCartPrices();
    fetch("/api/customer/auth/me")
      .then((res) => res.json())
      .then((d) => {
        if (d?.authenticated && d.customer) {
          setName((prev) => prev || d.customer.name || "");
          setEmail((prev) => prev || d.customer.email || "");
          setPhone((prev) => prev || d.customer.phone || "");
        }
      })
      .catch(() => {});
    fetch("/api/admin/settings/payments")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.gateways) && data.gateways.length > 0) {
          const enabled = data.gateways.filter((g: any) => g.isEnabled);
          if (enabled.length > 0) {
            setAvailableGateways(enabled);
            setSelectedGateway(enabled[0].provider);
          }
        }
      })
      .catch(() => {})
      .finally(() => setLoadingGateways(false));
  }, []);

  // Re-evaluate membership perks if user enters a member email during checkout
  useEffect(() => {
    const clean = email.trim();
    if (!clean.includes("@")) return;
    const t = setTimeout(() => {
      syncCartPrices(undefined, clean);
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email]);

  // Submit order to backend
  const submitOrderToBackend = async (transactionId?: string, overrideTotals?: { items: any[]; subtotal: number; couponDiscount?: number; discount: number; shippingFee: number; total: number }) => {
    const activeItems = overrideTotals?.items ?? items;
    const activeSubtotal = overrideTotals?.subtotal ?? subtotal;
    const activeCouponDiscount = overrideTotals?.couponDiscount ?? couponDiscount;
    const activeDiscount = overrideTotals?.discount ?? discount;
    const activeShippingFee = overrideTotals?.shippingFee ?? shippingFee;
    const activeTotal = overrideTotals?.total ?? total;

    const res = await fetch("/api/store/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: name,
        customerEmail: email,
        customerPhone: phone,
        shippingAddress: {
          addressLine1,
          addressLine2,
          city,
          state,
          postalCode,
        },
        billingAddress: {
          addressLine1,
          addressLine2,
          city,
          state,
          postalCode,
        },
        items: activeItems,
        paymentMethod: selectedGateway,
        transactionId: transactionId || null,
        couponCode: appliedCoupon?.code,
        subtotal: activeSubtotal,
        couponDiscount: activeCouponDiscount,
        discount: activeDiscount,
        shippingFee: activeShippingFee,
        total: activeTotal,
        notes: customerNotes,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Order placement failed.");
    }

    setConfirmedOrder(data.order);
    clearCart();
    if (data.membership) {
      window.dispatchEvent(new Event("avro-auth-updated"));
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setLoading(true);
    setErrorMsg("");

    try {
      // Always synchronize cart item prices & membership perks with live DB before payment
      const freshTotals = await syncCartPrices(undefined, email.trim() || undefined);

      // 1. If Razorpay is selected and available
      if (selectedGateway === "RAZORPAY") {
        const selectedGwObj = availableGateways.find((g) => g.provider === "RAZORPAY");
        const keyId = selectedGwObj?.config?.keyId?.trim();
        if (!keyId) {
          throw new Error("Razorpay Key ID is missing. Please configure Razorpay in Admin -> Payment Gateways.");
        }

        if (window.Razorpay) {
          const options = {
            key: keyId,
            amount: Math.round(freshTotals.total * 100), // live synced amount in paise
            currency: "INR",
            name: "Aithrithi Designer Boutique",
            description: `Order Payment for ${freshTotals.items.length} item(s)`,
            image: "/aithrithi-nav-logo-maroon.png",
            handler: async function (response: any) {
              try {
                await submitOrderToBackend(response.razorpay_payment_id || `RZP_${Date.now()}`, freshTotals);
              } catch (err: any) {
                setErrorMsg(err.message || "Failed to confirm payment on server.");
              } finally {
                setLoading(false);
              }
            },
            prefill: {
              name: name,
              email: email,
              contact: phone,
            },
            theme: {
              color: "#58111A",
            },
            modal: {
              ondismiss: function () {
                setLoading(false);
              },
            },
          };

          const rzpInstance = new window.Razorpay(options);
          rzpInstance.on("payment.failed", function (response: any) {
            setErrorMsg(response.error?.description || "Payment failed. Please try another method.");
            setLoading(false);
          });
          rzpInstance.open();
          return;
        } else {
          throw new Error("Razorpay checkout script failed to load. Please refresh and try again.");
        }
      } else {
        // COD, Bank Transfer, PhonePe, etc.
        await submitOrderToBackend(undefined, freshTotals);
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Failed to process checkout.");
      setLoading(false);
    }
  };

  // 1. Confirmed Order Screen with 4-inch Thermal & Standard Receipt Support
  if (confirmedOrder) {
    const orderItems = confirmedOrder.items || items;
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 font-sans text-[#191919]">
        <div className="bg-white border border-[#E7E7E7] p-6 sm:p-10 shadow-2xs space-y-6 text-center animate-fadeIn">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#DEB660]">
              Order Placed Successfully
            </span>
            <h1 className="text-2xl sm:text-3xl font-sans font-medium tracking-tight text-[#191919]">
              Thank You, {confirmedOrder.customerName || name}!
            </h1>
            <p className="text-xs text-[#878787] max-w-md mx-auto leading-relaxed">
              Your order reference is{" "}
              <strong className="font-semibold text-[#191919] tabular-nums">{confirmedOrder.orderNumber}</strong>. We have dispatched a confirmation email to{" "}
              <strong className="font-medium text-[#191919]">{confirmedOrder.customerEmail || email}</strong>.
            </p>
          </div>

          {/* Printable Receipt Box (Supports Standard & 4-inch Thermal Roll) */}
          <div id="customer-printable-receipt" className="p-5 bg-[#FAFAFA] border border-[#E7E7E7] text-xs text-left space-y-3 max-w-lg mx-auto">
            <div className="border-b border-[#E7E7E7] pb-2 flex items-center justify-between">
              <span className="font-sans font-medium uppercase tracking-[0.12em] text-sm text-[#191919]">Aithrithi Designer Store</span>
              <span className="text-[10px] uppercase tracking-[0.14em] text-[#878787]">Invoice Slip</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-[#878787] block text-[9px] uppercase tracking-[0.12em] font-medium">Order No</span>
                <strong className="font-semibold text-[#191919] tabular-nums">{confirmedOrder.orderNumber}</strong>
              </div>
              <div className="text-right">
                <span className="text-[#878787] block text-[9px] uppercase tracking-[0.12em] font-medium">Payment Method</span>
                <strong className="font-medium text-[#191919]">{confirmedOrder.paymentMethod}</strong>
              </div>
            </div>

            {/* Itemized List */}
            <div className="border-t border-[#E7E7E7] pt-2 space-y-1.5">
              <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[#878787] block">
                Purchased Pieces:
              </span>
              {orderItems.map((it: any, idx: number) => (
                <div key={idx} className="flex justify-between text-[11px] text-[#191919]">
                  <span className="truncate max-w-[240px]">
                    {it.quantity}x {it.title} {it.variantTitle ? `(${it.variantTitle})` : ""}
                  </span>
                  <span className="font-medium tabular-nums">
                    ₹{(Number(it.price) * Number(it.quantity)).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="border-t border-[#E7E7E7] pt-2 space-y-1 text-[11px]">
              <div className="flex justify-between text-[#878787]">
                <span>Subtotal</span>
                <span className="tabular-nums">₹{Number(confirmedOrder.subtotal || subtotal).toLocaleString("en-IN")}</span>
              </div>
              {Number(confirmedOrder.discount || discount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="tabular-nums">-₹{Number(confirmedOrder.discount || discount).toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between text-[#878787]">
                <span>Shipping</span>
                <span className="tabular-nums">
                  {Number(confirmedOrder.shippingFee || shippingFee) === 0
                    ? "FREE"
                    : `₹${Number(confirmedOrder.shippingFee || shippingFee).toLocaleString("en-IN")}`}
                </span>
              </div>
              <div className="flex justify-between font-semibold text-sm text-[#191919] pt-1 border-t border-[#E7E7E7]">
                <span>Total Amount Paid / Due</span>
                <span className="tabular-nums">₹{Number(confirmedOrder.total || total).toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="border-t border-[#E7E7E7] pt-2 text-[10px] text-[#878787]">
              <span>Delivery to: {addressLine1 || "Customer Address"}, {city} - {postalCode}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 bg-white border border-[#E7E7E7] hover:border-[#191919] text-[#191919] text-xs font-medium uppercase tracking-[0.14em] transition-colors flex items-center gap-2 cursor-pointer rounded-none"
            >
              <Printer className="w-4 h-4 text-[#DEB660]" />
              <span>Print 4&quot; Thermal Receipt</span>
            </button>
            <Link
              href="/track"
              className="px-6 py-2.5 bg-[#191919] hover:bg-[#58111A] text-white text-xs font-medium uppercase tracking-[0.14em] transition-colors cursor-pointer rounded-none"
            >
              Track Order Status
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // 2. Empty Bag Screen
  if (items.length === 0) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center space-y-4 font-sans">
        <div className="w-16 h-16 rounded-full bg-[#FAFAFA] border border-[#E7E7E7] flex items-center justify-center mx-auto text-[#878787]">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-sans font-medium uppercase tracking-[0.08em] text-[#191919]">
          Your bag is currently empty
        </h2>
        <p className="text-xs text-[#878787]">
          Explore our curated handloom couture and add items to begin checkout.
        </p>
        <Link
          href="/shop"
          className="px-6 py-3 bg-[#191919] hover:bg-[#58111A] text-white text-xs font-medium uppercase tracking-[0.16em] inline-block transition-colors rounded-none"
        >
          Explore Collections
        </Link>
      </div>
    );
  }

  // 3. Checkout Form
  const selectedGwObj = availableGateways.find((g) => g.provider === selectedGateway);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 font-sans text-[#191919]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form: Details & Gateways */}
        <div className="lg:col-span-7 bg-white border border-[#E7E7E7] p-6 sm:p-8 shadow-2xs space-y-6 rounded-none">
          <div className="border-b border-[#E7E7E7] pb-4 space-y-1">
            <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#58111A] block">
              Secure Checkout
            </span>
            <h1 className="text-xl sm:text-2xl font-sans font-medium uppercase tracking-[0.08em] text-[#191919]">
              Customer &amp; Delivery Information
            </h1>
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2 rounded-none">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handlePlaceOrder} className="space-y-6">
            {/* 1. Customer Details */}
            <div className="space-y-3.5">
              <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#191919] flex items-center gap-2">
                <span>1. Contact Details</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full name"
                    className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                    Mobile Number (WhatsApp) *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Mobile number"
                    className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                    Email Address (For Invoices) *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="space-y-3.5 pt-4 border-t border-[#E7E7E7]">
              <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#191919]">
                2. Doorstep Delivery Address
              </h3>
              <div className="space-y-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                    Flat / Villa / Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="House / flat no., building, street address"
                    className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                    Landmark / Locality
                  </label>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Landmark / locality (optional)"
                    className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="State"
                      className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="PIN Code"
                      className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-medium uppercase tracking-[0.1em] text-[#191919] mb-1.5">
                    Order Notes / Custom Blouse Stitching Requests
                  </label>
                  <textarea
                    rows={2}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Order notes or custom requests (optional)"
                    className="w-full px-3.5 py-2.5 border border-[#E7E7E7] bg-white text-[13px] font-sans text-[#191919] placeholder:text-[#9A9A9A] focus:outline-none focus:border-[#58111A] rounded-none transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* 3. Payment Method Selection */}
            <div className="space-y-3.5 pt-4 border-t border-[#E7E7E7]">
              <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#191919]">
                3. Choose Payment Method
              </h3>
              <div className="space-y-2.5 text-xs">
                {availableGateways.map((gw) => (
                  <label
                    key={gw.provider}
                    className={`flex items-start justify-between p-4 border cursor-pointer transition-all rounded-none ${
                      selectedGateway === gw.provider
                        ? "border-[#58111A] bg-[#FAF8F6] ring-1 ring-[#58111A]"
                        : "border-[#E7E7E7] bg-white hover:border-[#191919]"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={gw.provider}
                        checked={selectedGateway === gw.provider}
                        onChange={(e) => setSelectedGateway(e.target.value)}
                        className="mt-0.5 accent-[#58111A]"
                      />
                      <div>
                        <strong className="text-[#191919] font-sans font-medium tracking-wide block">
                          {gw.title}
                        </strong>
                        {gw.description && (
                          <span className="text-[11px] text-[#878787] block mt-0.5 leading-snug">
                            {gw.description}
                          </span>
                        )}

                        {/* Special Details for Bank Transfer */}
                        {gw.provider === "BANK_TRANSFER" && selectedGateway === "BANK_TRANSFER" && (
                          <div className="mt-2.5 p-3 bg-white border border-[#E7E7E7] text-[11px] space-y-1">
                            <span className="font-medium text-[#58111A] block uppercase tracking-[0.12em] text-[10px]">
                              Store Bank Account Details:
                            </span>
                            <div className="grid grid-cols-2 gap-1 text-[#878787]">
                              <span>Account Name:</span>
                              <strong className="text-[#191919] font-medium">{gw.config?.accountName || "—"}</strong>
                              <span>Account Number:</span>
                              <strong className="text-[#191919] font-medium tabular-nums">{gw.config?.accountNumber || "—"}</strong>
                              <span>IFSC Code:</span>
                              <strong className="text-[#191919] font-medium">{gw.config?.ifscCode || "—"}</strong>
                              <span>Bank &amp; Branch:</span>
                              <strong className="text-[#191919] font-medium">
                                {[gw.config?.bankName, gw.config?.branch].filter(Boolean).join(", ") || "—"}
                              </strong>
                            </div>
                            <span className="text-[10px] text-[#878787] block pt-1">
                              * After transferring, WhatsApp payment screenshot to our helpline for instant dispatch confirmation.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {gw.isTestMode && gw.provider !== "COD" && gw.provider !== "BANK_TRANSFER" && (
                      <span className="text-[9px] font-medium text-amber-700 bg-amber-100 px-2 py-0.5 uppercase tracking-wider shrink-0">
                        Sandboxed
                      </span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-[#191919] hover:bg-[#58111A] text-white text-xs font-sans font-medium uppercase tracking-[0.2em] flex items-center justify-center gap-2 transition-colors shadow-sm rounded-none cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Processing Order...
                </>
              ) : (
                <>
                  Complete Order (₹{total.toLocaleString("en-IN")})
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>

        {/* Right Summary: Selected Items & Totals */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E7E7E7] p-6 shadow-2xs space-y-4 rounded-none">
            <h3 className="text-xs font-medium uppercase tracking-[0.16em] text-[#191919] border-b border-[#E7E7E7] pb-3">
              Order Summary ({items.length} {items.length === 1 ? "Piece" : "Pieces"})
            </h3>

            <div className="divide-y divide-[#E7E7E7] max-h-72 overflow-y-auto no-scrollbar text-xs">
              {items.map((it) => (
                <div key={it.id} className="py-3 flex items-center gap-3">
                  {it.image && (
                    <img
                      src={it.image}
                      alt={it.title}
                      className="w-12 h-16 object-cover object-top border border-[#E7E7E7] shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-[#191919] truncate">{it.title}</p>
                    {it.variantTitle && (
                      <p className="text-[11px] text-[#878787]">{it.variantTitle}</p>
                    )}
                    <span className="text-[#878787] text-[10px]">Qty: {it.quantity}</span>
                  </div>
                  <span className="font-sans font-medium text-[#191919] text-xs shrink-0 tabular-nums">
                    ₹{(it.price * it.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E7E7E7] pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-[#878787]">
                <span>Subtotal</span>
                <span className="font-sans font-medium text-[#191919] tabular-nums">
                  ₹{subtotal.toLocaleString("en-IN")}
                </span>
              </div>
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount ({appliedCoupon?.code})</span>
                  <span className="font-sans font-medium tabular-nums">
                    -₹{couponDiscount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              {memberDiscount > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span>
                    {membership.planName || "VIP Member"} ({membership.discountPercent}% Offer)
                  </span>
                  <span className="font-sans font-medium tabular-nums">
                    -₹{memberDiscount.toLocaleString("en-IN")}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#878787]">
                <span>
                  Express Courier Shipping
                  {membership?.isMember && membership?.freeShipping ? " (VIP Free)" : ""}
                </span>
                <span className="font-medium text-[#191919] tabular-nums">
                  {shippingFee === 0 ? "COMPLIMENTARY" : `₹${shippingFee.toLocaleString("en-IN")}`}
                </span>
              </div>
              {membership?.isMember ? (
                <div className="p-2.5 bg-amber-50 border border-amber-200 text-[11px] text-amber-950 flex items-center justify-between">
                  <span className="font-semibold">
                    {membership.planName || "VIP Member"} · Priority Fulfillment
                  </span>
                  <span className="text-[10px] uppercase tracking-wider font-bold text-amber-700">ACTIVE</span>
                </div>
              ) : (
                <Link
                  href="/membership"
                  className="block p-2.5 bg-[#FAF7F5] border border-[#E7E7E7] hover:border-[#DEB660] text-[11px] text-[#58111A] font-medium transition-colors"
                >
                  Save extra &amp; unlock free shipping with VIP Membership →
                </Link>
              )}
              <div className="flex justify-between font-medium text-base text-[#191919] pt-2 border-t border-[#E7E7E7]">
                <span>Total Amount</span>
                <span className="font-sans font-semibold tabular-nums">
                  ₹{total.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
