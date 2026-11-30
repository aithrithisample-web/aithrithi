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
  Lock,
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
  {
    provider: "RAZORPAY",
    title: "Razorpay (Cards, UPI, NetBanking, Wallets)",
    description: "Instant secure checkout via UPI, Google Pay, PhonePe, Cards & NetBanking.",
    isEnabled: true,
    isTestMode: true,
    config: { keyId: "rzp_test_1DP5mmOlF5G5ag" },
  },
  {
    provider: "BANK_TRANSFER",
    title: "Direct Bank Transfer (NEFT / IMPS)",
    description: "Transfer directly to our boutique current account. Dispatched upon bank receipt.",
    isEnabled: true,
    isTestMode: false,
    config: {
      accountName: "Aithrithi Designer Store",
      accountNumber: "50200088991122",
      ifscCode: "HDFC0001234",
      bankName: "HDFC Bank Ltd",
      branch: "MG Road, Kochi",
    },
  },
];

export default function StoreCheckoutPage() {
  const { items, subtotal, discount, shippingFee, total, appliedCoupon, clearCart } = useCart();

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

  // Submit order to backend
  const submitOrderToBackend = async (transactionId?: string) => {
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
        items,
        paymentMethod: selectedGateway,
        transactionId: transactionId || null,
        couponCode: appliedCoupon?.code,
        subtotal,
        discount,
        shippingFee,
        total,
        notes: customerNotes,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || "Order placement failed.");
    }

    setConfirmedOrder(data.order);
    clearCart();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    setLoading(true);
    setErrorMsg("");

    try {
      // 1. If Razorpay is selected and available
      if (selectedGateway === "RAZORPAY") {
        const selectedGwObj = availableGateways.find((g) => g.provider === "RAZORPAY");
        const keyId = selectedGwObj?.config?.keyId || "rzp_test_1DP5mmOlF5G5ag";

        if (window.Razorpay) {
          const options = {
            key: keyId,
            amount: Math.round(total * 100), // amount in paise
            currency: "INR",
            name: "Aithrithi Designer Boutique",
            description: `Order Payment for ${items.length} item(s)`,
            image: "/aithrithi-nav-logo-maroon.png",
            handler: async function (response: any) {
              try {
                await submitOrderToBackend(response.razorpay_payment_id || `RZP_${Date.now()}`);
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
          // Razorpay script still loading or blocked by adblock: simulate test transaction
          const simTxnId = `RZP_TEST_${Date.now()}`;
          await submitOrderToBackend(simTxnId);
        }
      } else {
        // COD, Bank Transfer, PhonePe, etc.
        await submitOrderToBackend();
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
      <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 font-sans">
        <div className="bg-white border border-[#EDEDED] p-6 sm:p-10 shadow-sm space-y-6 text-center animate-fadeIn">
          <div className="w-14 h-14 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#DEB660]">
              Order Placed Successfully
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#222222]">
              Thank You, {confirmedOrder.customerName || name}!
            </h1>
            <p className="text-xs text-stone-500 max-w-md mx-auto">
              Your order reference is{" "}
              <strong className="font-mono text-black">{confirmedOrder.orderNumber}</strong>. We have dispatched a confirmation email to{" "}
              <strong>{confirmedOrder.customerEmail || email}</strong>.
            </p>
          </div>

          {/* Printable Receipt Box (Supports Standard & 4-inch Thermal Roll) */}
          <div id="customer-printable-receipt" className="p-5 bg-[#FAF7F5] border border-[#E5E5E5] text-xs text-left space-y-3 max-w-lg mx-auto">
            <div className="border-b border-stone-200 pb-2 flex items-center justify-between">
              <span className="font-serif font-bold text-sm text-[#222222]">Aithrithi Designer Store</span>
              <span className="text-[10px] text-stone-500 font-mono">Invoice Slip</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-stone-400 block text-[9px] uppercase font-bold">Order No</span>
                <strong className="font-mono text-black">{confirmedOrder.orderNumber}</strong>
              </div>
              <div className="text-right">
                <span className="text-stone-400 block text-[9px] uppercase font-bold">Payment Method</span>
                <strong className="text-black">{confirmedOrder.paymentMethod}</strong>
              </div>
            </div>

            {/* Itemized List */}
            <div className="border-t border-stone-200 pt-2 space-y-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-stone-500 block">
                Purchased Pieces:
              </span>
              {orderItems.map((it: any, idx: number) => (
                <div key={idx} className="flex justify-between text-[11px]">
                  <span className="truncate max-w-[240px]">
                    {it.quantity}x {it.title} {it.variantTitle ? `(${it.variantTitle})` : ""}
                  </span>
                  <span className="font-mono">
                    ₹{(Number(it.price) * Number(it.quantity)).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            {/* Financial Summary */}
            <div className="border-t border-stone-200 pt-2 space-y-1 text-[11px]">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span>₹{Number(confirmedOrder.subtotal || subtotal).toLocaleString("en-IN")}</span>
              </div>
              {Number(confirmedOrder.discount || discount) > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span>-₹{Number(confirmedOrder.discount || discount).toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Shipping</span>
                <span>
                  {Number(confirmedOrder.shippingFee || shippingFee) === 0
                    ? "FREE"
                    : `₹${Number(confirmedOrder.shippingFee || shippingFee).toLocaleString("en-IN")}`}
                </span>
              </div>
              <div className="flex justify-between font-bold text-sm text-[#222222] pt-1 border-t border-stone-300">
                <span>Total Amount Paid / Due</span>
                <span>₹{Number(confirmedOrder.total || total).toLocaleString("en-IN")}</span>
              </div>
            </div>

            <div className="border-t border-stone-200 pt-2 text-[10px] text-stone-500">
              <span>Delivery to: {addressLine1 || "Customer Address"}, {city} - {postalCode}</span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 bg-white border border-stone-300 hover:border-black text-black text-xs font-bold uppercase tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#DEB660]" />
              <span>Print 4" Thermal Receipt</span>
            </button>
            <Link
              href="/track"
              className="px-6 py-2.5 bg-[#222222] hover:bg-[#DEB660] hover:text-black text-white text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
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
        <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center mx-auto text-stone-400">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-serif font-bold text-[#222222]">Your bag is currently empty</h2>
        <p className="text-xs text-stone-500">Explore our curated handloom couture and add items to begin checkout.</p>
        <Link
          href="/shop"
          className="px-6 py-3 bg-[#222222] text-white hover:bg-[#DEB660] hover:text-black text-xs font-bold uppercase tracking-wider inline-block transition-colors rounded-none"
        >
          Explore Collections
        </Link>
      </div>
    );
  }

  // 3. Checkout Form
  const selectedGwObj = availableGateways.find((g) => g.provider === selectedGateway);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 font-sans">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Form: Details & Gateways */}
        <div className="lg:col-span-7 bg-white border border-[#EDEDED] p-6 sm:p-8 shadow-xs space-y-6">
          <div className="border-b border-[#F0F0F0] pb-4">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#DEB660] block">
              Secure Checkout
            </span>
            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#222222]">
              Customer & Delivery Information
            </h1>
          </div>

          {errorMsg && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handlePlaceOrder} className="space-y-6">
            {/* 1. Customer Details */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#222222] flex items-center gap-2">
                <span>1. Contact Details</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ananya Menon"
                    className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Mobile Number (WhatsApp) *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 94965 90984"
                    className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none font-mono"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-medium text-stone-700 mb-1">Email Address (For Invoices) *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="ananya@example.com"
                    className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none"
                  />
                </div>
              </div>
            </div>

            {/* 2. Shipping Address */}
            <div className="space-y-3 pt-3 border-t border-[#F0F0F0]">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#222222]">
                2. Doorstep Delivery Address
              </h3>
              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Flat / Villa / Street Address *</label>
                  <input
                    type="text"
                    required
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    placeholder="e.g. 4B, Emerald Woods, Marine Drive"
                    className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Landmark / Locality</label>
                  <input
                    type="text"
                    value={addressLine2}
                    onChange={(e) => setAddressLine2(e.target.value)}
                    placeholder="Near High Court Junction"
                    className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none"
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Kochi"
                      className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">State *</label>
                    <input
                      type="text"
                      required
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="Kerala"
                      className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none"
                    />
                  </div>
                  <div>
                    <label className="block font-medium text-stone-700 mb-1">PIN Code *</label>
                    <input
                      type="text"
                      required
                      value={postalCode}
                      onChange={(e) => setPostalCode(e.target.value)}
                      placeholder="682031"
                      className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none font-mono"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-medium text-stone-700 mb-1">Order Notes / Custom Blouse Stitching Requests</label>
                  <textarea
                    rows={2}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Any special notes or tailoring requests for our concierge team..."
                    className="w-full px-3 py-2 border border-stone-300 focus:outline-none focus:border-black rounded-none text-xs"
                  />
                </div>
              </div>
            </div>

            {/* 3. Payment Method Selection */}
            <div className="space-y-3 pt-3 border-t border-[#F0F0F0]">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#222222]">
                3. Choose Payment Method
              </h3>
              <div className="space-y-2.5 text-xs">
                {availableGateways.map((gw) => (
                  <label
                    key={gw.provider}
                    className={`flex items-start justify-between p-3.5 border cursor-pointer transition-all ${
                      selectedGateway === gw.provider
                        ? "border-black bg-[#FAF7F5] ring-1 ring-black"
                        : "border-[#E5E5E5] hover:border-black"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={gw.provider}
                        checked={selectedGateway === gw.provider}
                        onChange={(e) => setSelectedGateway(e.target.value)}
                        className="mt-0.5 accent-black"
                      />
                      <div>
                        <strong className="text-[#222222] font-sans font-bold block">{gw.title}</strong>
                        {gw.description && (
                          <span className="text-[11px] text-stone-500 block mt-0.5 leading-snug">
                            {gw.description}
                          </span>
                        )}

                        {/* Special Details for Bank Transfer */}
                        {gw.provider === "BANK_TRANSFER" && selectedGateway === "BANK_TRANSFER" && (
                          <div className="mt-2.5 p-3 bg-white border border-stone-200 text-[11px] space-y-1">
                            <span className="font-bold text-[#DEB660] block uppercase tracking-wider text-[10px]">
                              Boutique Bank Account Details:
                            </span>
                            <div className="grid grid-cols-2 gap-1 text-stone-700">
                              <span>Account Name:</span>
                              <strong className="text-black font-mono">Aithrithi Designer Store</strong>
                              <span>Account Number:</span>
                              <strong className="text-black font-mono">50200088991122</strong>
                              <span>IFSC Code:</span>
                              <strong className="text-black font-mono">HDFC0001234</strong>
                              <span>Bank & Branch:</span>
                              <strong className="text-black">HDFC Bank Ltd, MG Road</strong>
                            </div>
                            <span className="text-[10px] text-stone-400 block pt-1">
                              * After transferring, WhatsApp payment screenshot to our helpline for instant dispatch confirmation.
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {gw.isTestMode && gw.provider !== "COD" && gw.provider !== "BANK_TRANSFER" && (
                      <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 uppercase tracking-wider shrink-0">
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
              className="w-full py-4 bg-[#222222] hover:bg-[#DEB660] text-white hover:text-black text-xs font-sans font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-colors shadow-md rounded-none cursor-pointer"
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
          <div className="bg-white border border-[#EDEDED] p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[#222222] border-b border-[#F0F0F0] pb-3">
              Order Summary ({items.length} {items.length === 1 ? "Piece" : "Pieces"})
            </h3>

            <div className="divide-y divide-[#F0F0F0] max-h-72 overflow-y-auto no-scrollbar text-xs">
              {items.map((it) => (
                <div key={it.id} className="py-3 flex items-center gap-3">
                  {it.image && (
                    <img
                      src={it.image}
                      alt={it.title}
                      className="w-12 h-16 object-cover object-top border border-stone-200 shrink-0"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-black truncate">{it.title}</p>
                    {it.variantTitle && (
                      <p className="text-[11px] text-stone-500">{it.variantTitle}</p>
                    )}
                    <span className="text-stone-400 text-[10px]">Qty: {it.quantity}</span>
                  </div>
                  <span className="font-mono font-bold text-black text-xs shrink-0">
                    ₹{(it.price * it.quantity).toLocaleString("en-IN")}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-[#F0F0F0] pt-3 space-y-1.5 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <span className="font-mono">₹{subtotal.toLocaleString("en-IN")}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon Discount</span>
                  <span className="font-mono">-₹{discount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between text-stone-600">
                <span>Express Courier Shipping</span>
                <span>{shippingFee === 0 ? "COMPLIMENTARY" : `₹${shippingFee.toLocaleString("en-IN")}`}</span>
              </div>
              <div className="flex justify-between font-bold text-base text-[#222222] pt-2 border-t border-stone-200">
                <span>Total Amount</span>
                <span className="font-mono">₹{total.toLocaleString("en-IN")}</span>
              </div>
              <p className="text-[10px] text-stone-400 tracking-wide text-right">
                All applicable taxes included
              </p>
            </div>
          </div>

          {/* Luxury Assurances */}
          <div className="p-4 bg-[#FAF7F5] border border-[#E5E5E5] space-y-2 text-xs text-stone-600">
            <div className="flex items-center gap-2 text-stone-800 font-semibold text-[11px] uppercase tracking-wider">
              <Lock className="w-3.5 h-3.5 text-[#DEB660]" />
              <span>Direct Atelier Dispatch</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Every garment is steam-pressed and packaged in protective cotton wrapping before express dispatch.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
