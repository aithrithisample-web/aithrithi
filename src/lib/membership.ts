import prisma from "@/lib/prisma";
import jwt from "jsonwebtoken";
import type { NextRequest } from "next/server";

export const MEMBERSHIP_CONFIG_KEY = "customer_membership_config_json";
export const CUSTOMER_MEMBERSHIPS_KEY = "customer_memberships_json";

const JWT_SECRET = process.env.JWT_SECRET || "avro_customer_secret_key_default";

export interface MembershipPlan {
  id: string;
  name: string;
  tagline: string;
  price: number;
  durationDays: number;
  discountPercent: number;
  freeShipping: boolean;
  prioritySupport: boolean;
  badgeText?: string;
  imageUrl?: string;
  perks: string[];
  isActive: boolean;
}

export interface MembershipConfig {
  enabled: boolean;
  programName: string;
  tagline: string;
  heroBadge: string;
  freeShippingAlways: boolean;
  prioritySupportEnabled: boolean;
  prioritySupportLabel: string;
  priorityWhatsAppNumber: string;
  exclusiveOffersNote: string;
  plans: MembershipPlan[];
}

export interface CustomerMembershipRecord {
  id: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  planId: string;
  planName: string;
  pricePaid: number;
  paymentMethod: string;
  transactionId?: string | null;
  discountPercent: number;
  freeShipping: boolean;
  prioritySupport: boolean;
  customOfferLabel?: string;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
  startedAt: string;
  expiresAt: string;
}

export interface ActiveCustomerMembership {
  isMember: boolean;
  recordId?: string;
  planId?: string;
  planName?: string;
  discountPercent: number;
  freeShipping: boolean;
  prioritySupport: boolean;
  prioritySupportLabel: string;
  priorityWhatsAppNumber: string;
  customOfferLabel?: string;
  expiresAt?: string;
  daysRemaining?: number;
}

export const DEFAULT_MEMBERSHIP_CONFIG: MembershipConfig = {
  enabled: true,
  programName: "Aithrithi Royale Club",
  tagline:
    "Exclusive member-only pricing, complimentary express shipping across India, and priority WhatsApp styling concierge.",
  heroBadge: "VIP ATELIER MEMBERSHIP",
  freeShippingAlways: true,
  prioritySupportEnabled: true,
  prioritySupportLabel: "Priority VIP Concierge",
  priorityWhatsAppNumber: "+91 94965 90984",
  exclusiveOffersNote:
    "Active members automatically receive extra savings at checkout plus early access to limited-edition handloom drops.",
  plans: [
    {
      id: "plan-silver-quarterly",
      name: "Silver Loom Pass",
      tagline: "Ideal for seasonal festive shopping",
      price: 499,
      durationDays: 90,
      discountPercent: 5,
      freeShipping: true,
      prioritySupport: true,
      badgeText: "POPULAR",
      perks: [
        "Extra 5% instant member discount on every order",
        "Free express shipping with zero minimum order",
        "Priority WhatsApp & support desk assistance",
      ],
      isActive: true,
    },
    {
      id: "plan-royal-annual",
      name: "Royal Atelier Annual",
      tagline: "Full year boutique privileges & maximum savings",
      price: 1499,
      durationDays: 365,
      discountPercent: 10,
      freeShipping: true,
      prioritySupport: true,
      badgeText: "BEST VALUE",
      perks: [
        "Extra 10% instant member discount on all collections",
        "Unlimited complimentary express shipping across India",
        "Dedicated priority concierge support & custom sizing help",
        "First access to new handloom & bridal capsule releases",
      ],
      isActive: true,
    },
  ],
};

export function normalizeMembershipConfig(raw: any): MembershipConfig {
  const src = raw && typeof raw === "object" ? raw : {};
  const plansRaw = Array.isArray(src.plans) ? src.plans : DEFAULT_MEMBERSHIP_CONFIG.plans;

  const plans: MembershipPlan[] = plansRaw
    .filter((p: any) => p && typeof p === "object")
    .map((p: any, idx: number) => ({
      id: String(p.id || `plan-${idx + 1}`),
      name: String(p.name || `Tier ${idx + 1}`),
      tagline: String(p.tagline || ""),
      price: Math.max(0, Number(p.price) || 0),
      durationDays: Math.max(1, Math.round(Number(p.durationDays) || 30)),
      discountPercent: Math.min(90, Math.max(0, Number(p.discountPercent) || 0)),
      freeShipping: p.freeShipping !== false,
      prioritySupport: p.prioritySupport !== false,
      badgeText: p.badgeText ? String(p.badgeText) : "",
      imageUrl: p.imageUrl ? String(p.imageUrl) : "",
      perks: Array.isArray(p.perks)
        ? p.perks.map((x: any) => String(x)).filter(Boolean)
        : [],
      isActive: p.isActive !== false,
    }));

  return {
    enabled: src.enabled !== false,
    programName: String(src.programName || DEFAULT_MEMBERSHIP_CONFIG.programName),
    tagline: String(src.tagline || DEFAULT_MEMBERSHIP_CONFIG.tagline),
    heroBadge: String(src.heroBadge || DEFAULT_MEMBERSHIP_CONFIG.heroBadge),
    freeShippingAlways:
      src.freeShippingAlways !== undefined
        ? Boolean(src.freeShippingAlways)
        : DEFAULT_MEMBERSHIP_CONFIG.freeShippingAlways,
    prioritySupportEnabled:
      src.prioritySupportEnabled !== undefined
        ? Boolean(src.prioritySupportEnabled)
        : DEFAULT_MEMBERSHIP_CONFIG.prioritySupportEnabled,
    prioritySupportLabel: String(
      src.prioritySupportLabel || DEFAULT_MEMBERSHIP_CONFIG.prioritySupportLabel
    ),
    priorityWhatsAppNumber: String(
      src.priorityWhatsAppNumber || DEFAULT_MEMBERSHIP_CONFIG.priorityWhatsAppNumber
    ),
    exclusiveOffersNote: String(
      src.exclusiveOffersNote || DEFAULT_MEMBERSHIP_CONFIG.exclusiveOffersNote
    ),
    plans: plans.length > 0 ? plans : DEFAULT_MEMBERSHIP_CONFIG.plans,
  };
}

export async function getMembershipConfig(): Promise<MembershipConfig> {
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { key: MEMBERSHIP_CONFIG_KEY },
    });
    if (row?.value) {
      return normalizeMembershipConfig(JSON.parse(row.value));
    }
  } catch {}
  return DEFAULT_MEMBERSHIP_CONFIG;
}

export async function saveMembershipConfig(config: MembershipConfig): Promise<MembershipConfig> {
  const normalized = normalizeMembershipConfig(config);
  await prisma.storeSetting.upsert({
    where: { key: MEMBERSHIP_CONFIG_KEY },
    update: { value: JSON.stringify(normalized) },
    create: { key: MEMBERSHIP_CONFIG_KEY, value: JSON.stringify(normalized) },
  });
  return normalized;
}

export async function getAllCustomerMemberships(): Promise<CustomerMembershipRecord[]> {
  try {
    const row = await prisma.storeSetting.findUnique({
      where: { key: CUSTOMER_MEMBERSHIPS_KEY },
    });
    if (row?.value) {
      const parsed = JSON.parse(row.value);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

export async function saveAllCustomerMemberships(
  records: CustomerMembershipRecord[]
): Promise<CustomerMembershipRecord[]> {
  await prisma.storeSetting.upsert({
    where: { key: CUSTOMER_MEMBERSHIPS_KEY },
    update: { value: JSON.stringify(records) },
    create: { key: CUSTOMER_MEMBERSHIPS_KEY, value: JSON.stringify(records) },
  });
  return records;
}

export function resolveMembershipBenefits(
  record: CustomerMembershipRecord | null | undefined,
  config: MembershipConfig
): ActiveCustomerMembership {
  if (!config.enabled || !record || record.status !== "ACTIVE") {
    return {
      isMember: false,
      discountPercent: 0,
      freeShipping: false,
      prioritySupport: false,
      prioritySupportLabel: config.prioritySupportLabel,
      priorityWhatsAppNumber: config.priorityWhatsAppNumber,
    };
  }

  const expiresMs = new Date(record.expiresAt).getTime();
  const nowMs = Date.now();
  if (!Number.isFinite(expiresMs) || expiresMs <= nowMs) {
    return {
      isMember: false,
      discountPercent: 0,
      freeShipping: false,
      prioritySupport: false,
      prioritySupportLabel: config.prioritySupportLabel,
      priorityWhatsAppNumber: config.priorityWhatsAppNumber,
    };
  }

  // Sync live plan settings if admin updated plan percentages / freeShipping / prioritySupport
  const matchingPlan = config.plans.find((p) => p.id === record.planId);
  const discountPercent = Math.max(
    0,
    Number(record.discountPercent ?? matchingPlan?.discountPercent ?? 0)
  );
  const freeShipping =
    config.freeShippingAlways &&
    Boolean(record.freeShipping ?? matchingPlan?.freeShipping ?? true);
  const prioritySupport =
    config.prioritySupportEnabled &&
    Boolean(record.prioritySupport ?? matchingPlan?.prioritySupport ?? true);

  return {
    isMember: true,
    recordId: record.id,
    planId: record.planId,
    planName: record.planName || matchingPlan?.name || "VIP Member",
    discountPercent,
    freeShipping,
    prioritySupport,
    prioritySupportLabel: config.prioritySupportLabel,
    priorityWhatsAppNumber: config.priorityWhatsAppNumber,
    customOfferLabel: record.customOfferLabel,
    expiresAt: record.expiresAt,
    daysRemaining: Math.max(1, Math.ceil((expiresMs - nowMs) / (1000 * 60 * 60 * 24))),
  };
}

export async function findActiveMembershipForCustomer(params: {
  customerId?: string | null;
  email?: string | null;
}): Promise<ActiveCustomerMembership> {
  const [config, records] = await Promise.all([
    getMembershipConfig(),
    getAllCustomerMemberships(),
  ]);

  if (!config.enabled) {
    return resolveMembershipBenefits(null, config);
  }

  const cleanEmail = params.email?.trim().toLowerCase();
  const nowMs = Date.now();

  const match = records.find((r) => {
    if (r.status !== "ACTIVE") return false;
    const exp = new Date(r.expiresAt).getTime();
    if (!Number.isFinite(exp) || exp <= nowMs) return false;
    if (params.customerId && r.customerId === params.customerId) return true;
    if (cleanEmail && r.customerEmail?.toLowerCase() === cleanEmail) return true;
    return false;
  });

  return resolveMembershipBenefits(match, config);
}

export function extractCustomerFromRequest(req: NextRequest): {
  id: string;
  email?: string;
  name?: string;
} | null {
  try {
    const token = req.cookies.get("customer_token")?.value;
    if (!token) return null;
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    if (decoded?.id) {
      return { id: decoded.id, email: decoded.email, name: decoded.name };
    }
  } catch {}
  return null;
}

export function signCustomerCookieToken(customer: {
  id: string;
  email: string;
  name: string;
  isGuest?: boolean;
}) {
  return jwt.sign(
    {
      id: customer.id,
      email: customer.email,
      name: customer.name,
      isGuest: Boolean(customer.isGuest),
    },
    JWT_SECRET,
    { expiresIn: "30d" }
  );
}

export async function activateMembershipFromPlan(params: {
  customer: { id: string; email: string; name: string; phone?: string | null };
  plan: MembershipPlan;
  paymentMethod?: string;
  transactionId?: string | null;
}) {
  const [config, records] = await Promise.all([
    getMembershipConfig(),
    getAllCustomerMemberships(),
  ]);
  const cleanEmail = params.customer.email.trim().toLowerCase();
  const now = Date.now();

  const updatedRecords: CustomerMembershipRecord[] = records.map((r) => {
    const sameCustomer =
      r.customerId === params.customer.id || r.customerEmail?.toLowerCase() === cleanEmail;
    if (sameCustomer && r.status === "ACTIVE") {
      return { ...r, status: "EXPIRED" };
    }
    return r;
  });

  const newRecord: CustomerMembershipRecord = {
    id: `mem-${now}`,
    customerId: params.customer.id,
    customerEmail: cleanEmail,
    customerName: params.customer.name,
    customerPhone: params.customer.phone || "",
    planId: params.plan.id,
    planName: params.plan.name,
    pricePaid: params.plan.price,
    paymentMethod: params.paymentMethod || "RAZORPAY",
    transactionId: params.transactionId || `MEM_TXN_${now}`,
    discountPercent: params.plan.discountPercent,
    freeShipping: params.plan.freeShipping,
    prioritySupport: params.plan.prioritySupport,
    status: "ACTIVE",
    startedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + params.plan.durationDays * 24 * 60 * 60 * 1000).toISOString(),
  };

  updatedRecords.unshift(newRecord);
  await saveAllCustomerMemberships(updatedRecords);
  const membership = resolveMembershipBenefits(newRecord, config);
  return { record: newRecord, membership };
}
