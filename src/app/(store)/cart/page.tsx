"use client";

import { useCart } from "@/context/cart-context";
import Link from "next/link";
import { useState } from "react";
import { Trash2, ArrowRight, ShoppingBag, Tag, CheckCircle2, AlertCircle } from "lucide-react";

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeFromCart,
    subtotal,
    couponDiscount,
    memberDiscount,
    discount,
    shippingFee,
    total,
    membership,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [couponMsg, setCouponMsg] = useState("");
  const [couponSuccess, setCouponSuccess] = useState(false);

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput) return;
    const res = await applyCoupon(couponInput);
    setCouponMsg(res.message);
    setCouponSuccess(res.success);
    if (res.success) setCouponInput("");
  };

  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4 font-sans">
        <div className="w-16 h-16 rounded-full bg-[#FAF8F5] border border-[#E8E4DF] text-stone-400 flex items-center justify-center mx-auto">
          <ShoppingBag className="w-7 h-7 text-[#222222]" />
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#222222] tracking-tight">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-xs text-stone-500 max-w-sm mx-auto leading-relaxed">
          You have not added any handcrafted designer pieces to your shopping bag yet. Explore our latest arrivals and timeless drapes.
        </p>
        <div className="pt-2">
          <Link
            href="/shop"
            className="px-8 py-3.5 rounded-none bg-[#222222] hover:bg-[#DEB660] text-white hover:text-black text-xs font-bold uppercase tracking-[0.16em] inline-flex items-center gap-2 transition-colors cursor-pointer shadow-sm"
          >
            Explore Collections
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6 sm:space-y-8 font-sans">
      <div className="border-b border-[#F0F0F0] pb-4">
        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#DEB660] block">
          Artisanal Bag
        </span>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#222222] tracking-tight">
          Shopping Bag ({items.length})
        </h1>
        <p className="text-xs text-stone-500 mt-1">
          Review your selected handcrafted couture pieces before proceeding to secure checkout.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left List */}
        <div className="lg:col-span-8 bg-white rounded-none border border-[#EDEDED] shadow-2xs divide-y divide-[#F0F0F0]">
          {items.map((it) => (
            <div key={it.id} className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-18 h-24 aspect-[3/4] rounded-none bg-stone-100 overflow-hidden border border-[#EDEDED] flex-shrink-0">
                  {it.image && (
                    <img src={it.image} alt={it.title} className="w-full h-full object-cover object-top" />
                  )}
                </div>
                <div className="space-y-1">
                  <h3 className="font-semibold text-xs sm:text-sm text-[#222222] tracking-wide uppercase line-clamp-1">
                    {it.title}
                  </h3>
                  {it.variantTitle && (
                    <span className="text-[11px] text-stone-500 block">Variant: {it.variantTitle}</span>
                  )}
                  {it.sku && (
                    <span className="text-[10px] text-stone-400 font-mono block">SKU: {it.sku}</span>
                  )}
                  <span className="text-xs font-bold text-[#222222] sm:hidden block pt-1">
                    Rs. {Number(it.price).toLocaleString("en-IN")}.00
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-5">
                {/* Quantity Controls */}
                <div className="flex items-center border border-stone-300 rounded-none bg-white">
                  <button
                    type="button"
                    onClick={() => updateQuantity(it.id, it.quantity - 1)}
                    className="w-8 h-8 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold transition-colors cursor-pointer"
                    aria-label="Decrease quantity"
                  >
                    -
                  </button>
                  <span className="w-10 h-8 flex items-center justify-center text-xs font-bold text-[#222222] border-x border-stone-200">
                    {it.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => updateQuantity(it.id, it.quantity + 1)}
                    className="w-8 h-8 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold transition-colors cursor-pointer"
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>

                <span className="text-sm font-bold text-[#222222] min-w-[6rem] text-right">
                  Rs. {(it.price * it.quantity).toLocaleString("en-IN")}.00
                </span>

                <button
                  type="button"
                  onClick={() => removeFromCart(it.id)}
                  className="text-stone-400 hover:text-rose-600 p-1.5 transition-colors cursor-pointer"
                  title="Remove item"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Right Summary */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-[#FAF8F5] rounded-none border border-[#E8E4DF] p-6 space-y-5">
            <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-[#222222] border-b border-[#E8E4DF] pb-3">
              Order Summary
            </h3>

            {/* Price breakdown */}
            <div className="space-y-3 text-xs border-b border-[#E8E4DF] pb-4">
              <div className="flex justify-between text-stone-600">
                <span>Subtotal</span>
                <strong className="text-[#222222]">Rs. {subtotal.toLocaleString("en-IN")}.00</strong>
              </div>

              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Privilege Savings ({appliedCoupon?.code})</span>
                  <strong>-Rs. {couponDiscount.toLocaleString("en-IN")}.00</strong>
                </div>
              )}

              {memberDiscount > 0 && (
                <div className="flex justify-between text-amber-800">
                  <span>
                    {membership.planName || "VIP Member"} ({membership.discountPercent}% Offer)
                  </span>
                  <strong>-Rs. {memberDiscount.toLocaleString("en-IN")}.00</strong>
                </div>
              )}

              <div className="flex justify-between text-stone-600">
                <span>
                  Estimated Shipping
                  {membership?.isMember && membership?.freeShipping ? " (VIP Free)" : ""}
                </span>
                <strong className="text-[#222222]">
                  {shippingFee === 0 ? "Complimentary" : `Rs. ${shippingFee.toLocaleString("en-IN")}.00`}
                </strong>
              </div>
            </div>

            {membership?.isMember ? (
              <div className="p-3 border border-amber-200 bg-amber-50/70 text-[11px] text-amber-950 space-y-0.5">
                <strong className="block uppercase tracking-wider text-[10px]">
                  {membership.planName || "VIP Member"} Active
                </strong>
                <span>
                  {membership.discountPercent > 0 ? `${membership.discountPercent}% member savings` : "Member perks"}
                  {membership.freeShipping ? " · Free shipping unlocked" : ""}
                  {membership.prioritySupport ? " · Priority support" : ""}
                </span>
              </div>
            ) : (
              <Link
                href="/membership"
                className="block p-3 border border-[#DEB660]/50 bg-[#FDFBF7] hover:bg-[#FAF5EB] text-[11px] text-[#222222] transition-colors"
              >
                <strong className="block uppercase tracking-wider text-[10px] text-[#58111A]">
                  Unlock VIP Member Perks →
                </strong>
                <span className="text-stone-600">
                  Get extra member offers, complimentary shipping &amp; priority concierge.
                </span>
              </Link>
            )}

            {/* Coupon Box */}
            <div className="space-y-2">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-700 block">
                Promo Voucher
              </span>
              {appliedCoupon ? (
                <div className="p-2.5 rounded-none bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs text-emerald-800">
                  <span className="font-bold">{appliedCoupon.code} Applied</span>
                  <button type="button" onClick={removeCoupon} className="text-xs text-rose-600 font-bold hover:underline cursor-pointer">
                    Remove
                  </button>
                </div>
              ) : (
                <form onSubmit={handleCouponSubmit} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="ENTER COUPON CODE"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="flex-1 px-3 py-2 text-xs border border-stone-300 rounded-none uppercase focus:outline-none focus:border-black tracking-wider bg-white"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-none bg-[#222222] hover:bg-[#DEB660] text-white hover:text-black text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </form>
              )}
              {couponMsg && (
                <span
                  className={`text-[11px] block ${
                    couponSuccess ? "text-emerald-700 font-medium" : "text-rose-600 font-medium"
                  }`}
                >
                  {couponMsg}
                </span>
              )}
            </div>

            {/* Final Total */}
            <div className="pt-2 flex items-baseline justify-between border-t border-[#E8E4DF]">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-stone-700">Estimated Total</span>
              <span className="text-2xl font-bold font-sans text-[#222222]">
                Rs. {total.toLocaleString("en-IN")}.00
              </span>
            </div>

            <Link
              href="/checkout"
              className="w-full py-4 rounded-none bg-[#222222] hover:bg-[#DEB660] text-white hover:text-black text-xs font-bold uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all shadow-sm active:scale-98 cursor-pointer"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </Link>

            <p className="text-[10px] text-center text-stone-400 uppercase tracking-widest pt-1">
              Complimentary luxury packaging on all orders
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
