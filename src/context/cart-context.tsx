"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  computeShippingFee,
  DEFAULT_SHIPPING_CONFIG,
  StoreShippingConfig,
} from "@/lib/pricing";

export interface CartItem {
  id: string; // productId or variantId
  productId: string;
  variantId?: string | null;
  title: string;
  variantTitle?: string | null;
  price: number;
  quantity: number;
  sku: string;
  image?: string;
  isComboItem?: boolean;
  comboDiscountPercent?: number;
  isMembershipItem?: boolean;
  membershipPlanId?: string;
}

export interface MemberBenefits {
  isMember: boolean;
  planName?: string;
  discountPercent: number;
  freeShipping: boolean;
  prioritySupport: boolean;
  prioritySupportLabel?: string;
  expiresAt?: string;
}

export interface SyncedCartTotals {
  items: CartItem[];
  subtotal: number;
  couponDiscount: number;
  memberDiscount: number;
  discount: number;
  shippingFee: number;
  total: number;
  membership: MemberBenefits;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeFromCart: (id: string) => void;
  clearCart: () => void;
  syncCartPrices: (overrideItems?: CartItem[], customerEmail?: string) => Promise<SyncedCartTotals>;
  shippingConfig: StoreShippingConfig;
  membership: MemberBenefits;
  appliedCoupon: { code: string; discountType: string; discountValue: number } | null;
  applyCoupon: (code: string) => Promise<{ success: boolean; message: string }>;
  removeCoupon: () => void;
  subtotal: number;
  couponDiscount: number;
  memberDiscount: number;
  discount: number;
  shippingFee: number;
  total: number;
  itemCount: number;
}

const DEFAULT_MEMBER_BENEFITS: MemberBenefits = {
  isMember: false,
  discountPercent: 0,
  freeShipping: false,
  prioritySupport: false,
};

const CartContext = createContext<CartContextType | undefined>(undefined);

function computeTotalsForItems(
  cartItems: CartItem[],
  coupon: { code: string; discountType: string; discountValue: number } | null,
  shippingConfig: StoreShippingConfig,
  membership: MemberBenefits
): SyncedCartTotals {
  const subtotal = cartItems.reduce((acc, i) => acc + Number(i.price || 0) * Number(i.quantity || 1), 0);
  const productSubtotal = cartItems
    .filter((i) => !i.isMembershipItem)
    .reduce((acc, i) => acc + Number(i.price || 0) * Number(i.quantity || 1), 0);
  const hasOnlyMembership = cartItems.length > 0 && cartItems.every((i) => Boolean(i.isMembershipItem));
  let couponDiscount = 0;
  if (coupon) {
    couponDiscount =
      coupon.discountType === "PERCENTAGE"
        ? (subtotal * coupon.discountValue) / 100
        : coupon.discountValue;
  }
  const memberDiscount =
    membership?.isMember && membership.discountPercent > 0
      ? Math.round((productSubtotal * membership.discountPercent) / 100)
      : 0;
  const discount = Math.min(couponDiscount + memberDiscount, subtotal);
  const shippingFee = hasOnlyMembership
    ? 0
    : computeShippingFee(subtotal, shippingConfig, {
        isMemberFreeShipping: Boolean(membership?.isMember && membership?.freeShipping),
      });
  const total = Math.max(0, subtotal - discount + shippingFee);
  return { items: cartItems, subtotal, couponDiscount, memberDiscount, discount, shippingFee, total, membership };
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [shippingConfig, setShippingConfig] = useState<StoreShippingConfig>(
    DEFAULT_SHIPPING_CONFIG
  );
  const [membership, setMembership] = useState<MemberBenefits>(DEFAULT_MEMBER_BENEFITS);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountType: string;
    discountValue: number;
  } | null>(null);

  const syncCartPrices = async (
    overrideItems?: CartItem[],
    customerEmail?: string
  ): Promise<SyncedCartTotals> => {
    const sourceItems = overrideItems ?? items;
    try {
      const res = await fetch("/api/store/cart-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: sourceItems,
          ...(customerEmail ? { customerEmail } : {}),
        }),
      });
      const data = await res.json();
      const nextShipping: StoreShippingConfig = data.shippingConfig || shippingConfig;
      const nextMembership: MemberBenefits = data.membership || membership;
      if (data.shippingConfig) {
        setShippingConfig(nextShipping);
      }
      if (data.membership) {
        setMembership(nextMembership);
      }
      if (data.success && Array.isArray(data.items) && sourceItems.length > 0) {
        setItems(data.items);
        return computeTotalsForItems(data.items, appliedCoupon, nextShipping, nextMembership);
      }
      return computeTotalsForItems(sourceItems, appliedCoupon, nextShipping, nextMembership);
    } catch {}

    return computeTotalsForItems(sourceItems, appliedCoupon, shippingConfig, membership);
  };

  // Load from localStorage and refresh live DB prices + shipping + membership rules immediately
  useEffect(() => {
    try {
      const saved = localStorage.getItem("avro_store_cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
          syncCartPrices(parsed);
          return;
        }
      }
      syncCartPrices([]);
    } catch (e) {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onAuthChange = () => {
      syncCartPrices();
    };
    window.addEventListener("avro-auth-updated", onAuthChange);
    return () => window.removeEventListener("avro-auth-updated", onAuthChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, appliedCoupon]);

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem("avro_store_cart", JSON.stringify(items));
    } catch (e) {}
  }, [items]);

  const addToCart = (item: Omit<CartItem, "quantity">, quantity = 1) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) =>
          i.id === item.id ? { ...i, ...item, quantity: i.quantity + quantity } : i
        );
      }
      return [...prev, { ...item, quantity }];
    });
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    setItems((prev) =>
      prev.map((i) => (i.id === id ? { ...i, quantity } : i))
    );
  };

  const removeFromCart = (id: string) => {
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearCart = () => {
    setItems([]);
    setAppliedCoupon(null);
  };

  const applyCoupon = async (code: string) => {
    const clean = code.trim().toUpperCase();
    if (clean === "WELCOME10") {
      setAppliedCoupon({ code: "WELCOME10", discountType: "PERCENTAGE", discountValue: 10 });
      return { success: true, message: "Coupon WELCOME10 applied (10% off)!" };
    } else if (clean === "AVRO500") {
      setAppliedCoupon({ code: "AVRO500", discountType: "FIXED", discountValue: 500 });
      return { success: true, message: "Coupon AVRO500 applied (₹500 flat off)!" };
    }
    return { success: false, message: "Invalid or expired coupon code." };
  };

  const removeCoupon = () => {
    setAppliedCoupon(null);
  };

  const computed = computeTotalsForItems(items, appliedCoupon, shippingConfig, membership);
  const { subtotal, couponDiscount, memberDiscount, discount, shippingFee, total } = computed;
  const itemCount = items.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
        syncCartPrices,
        shippingConfig,
        membership,
        appliedCoupon,
        applyCoupon,
        removeCoupon,
        subtotal,
        couponDiscount,
        memberDiscount,
        discount,
        shippingFee,
        total,
        itemCount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
}
