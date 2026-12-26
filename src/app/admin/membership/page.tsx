"use client";

import { useEffect, useState } from "react";
import {
  Crown,
  Save,
  Plus,
  Trash2,
  CheckCircle2,
  Loader2,
  Users,
  Truck,
  Headphones,
  Tag,
  ExternalLink,
  CalendarPlus,
  XCircle,
} from "lucide-react";

export default function MembershipAdminPage() {
  const [config, setConfig] = useState<any>(null);
  const [records, setRecords] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [stats, setStats] = useState({ activeMembers: 0, totalEnrollments: 0, membershipRevenue: 0 });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [tab, setTab] = useState<"SETTINGS" | "PLANS" | "MEMBERS">("SETTINGS");

  // Manual Grant Form State
  const [grantEmail, setGrantEmail] = useState("");
  const [grantName, setGrantName] = useState("");
  const [grantPhone, setGrantPhone] = useState("");
  const [grantPlanId, setGrantPlanId] = useState("");
  const [grantDiscount, setGrantDiscount] = useState<number>(10);
  const [grantDays, setGrantDays] = useState<number>(90);
  const [grantFreeShipping, setGrantFreeShipping] = useState(true);
  const [grantPriority, setGrantPriority] = useState(true);
  const [granting, setGranting] = useState(false);
  const [uploadingPlanImgIdx, setUploadingPlanImgIdx] = useState<number | null>(null);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/membership");
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        setRecords(data.records || []);
        setCustomers(data.customers || []);
        setStats(data.stats || { activeMembers: 0, totalEnrollments: 0, membershipRevenue: 0 });
        if (data.config?.plans?.[0] && !grantPlanId) {
          setGrantPlanId(data.config.plans[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveConfig = async () => {
    if (!config) return;
    setSaving(true);
    try {
      const res = await fetch("/api/admin/membership", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ config }),
      });
      const data = await res.json();
      if (data.success) {
        setConfig(data.config);
        showNotice("Membership settings & tiers published to storefront!");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleAddPlan = () => {
    if (!config) return;
    const newPlan = {
      id: `plan-${Date.now()}`,
      name: "Gold Couture Pass",
      tagline: "Exclusive offers + complimentary express shipping",
      price: 999,
      durationDays: 180,
      discountPercent: 8,
      freeShipping: true,
      prioritySupport: true,
      badgeText: "NEW",
      perks: [
        "Extra 8% instant member savings on checkout",
        "Complimentary express shipping across India",
        "VIP priority support access",
      ],
      isActive: true,
    };
    setConfig({ ...config, plans: [...(config.plans || []), newPlan] });
  };

  const handleUpdatePlan = (idx: number, field: string, value: any) => {
    const nextPlans = [...(config?.plans || [])];
    nextPlans[idx] = { ...nextPlans[idx], [field]: value };
    setConfig({ ...config, plans: nextPlans });
  };

  const handleDeletePlan = (idx: number) => {
    const nextPlans = (config?.plans || []).filter((_: any, i: number) => i !== idx);
    setConfig({ ...config, plans: nextPlans });
  };

  const handleGrantMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!grantEmail.trim()) return;
    setGranting(true);
    try {
      const res = await fetch("/api/admin/membership", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grant",
          customerEmail: grantEmail,
          customerName: grantName,
          customerPhone: grantPhone,
          planId: grantPlanId,
          durationDays: grantDays,
          discountPercent: grantDiscount,
          freeShipping: grantFreeShipping,
          prioritySupport: grantPriority,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setRecords(data.records || []);
        setGrantEmail("");
        setGrantName("");
        setGrantPhone("");
        showNotice(data.message || "Membership activated!");
        loadAll();
      }
    } finally {
      setGranting(false);
    }
  };

  const handleMemberAction = async (payload: any) => {
    const res = await fetch("/api/admin/membership", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (data.success) {
      setRecords(data.records || []);
      showNotice(data.message || "Updated member record.");
    }
  };

  if (loading || !config) {
    return (
      <div className="py-20 text-center text-xs text-slate-500 flex flex-col items-center gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
        <span>Loading Customer Membership Console...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-sans">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-amber-100 text-amber-900 border border-amber-300">
              VIP Program
            </span>
          </div>
          <h1 className="text-2xl font-black text-[#0A192F] mt-1 flex items-center gap-2">
            <Crown className="w-6 h-6 text-amber-600" />
            Customer Memberships &amp; VIP Perks
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure membership plans customers buy on the website, member discount percentages, free shipping rules, and priority support.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="/membership"
            target="_blank"
            className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5"
          >
            <span>View /membership</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={handleSaveConfig}
            disabled={saving}
            className="px-4 py-2 rounded-xl bg-[#0A192F] hover:bg-[#1E293B] text-white text-xs font-bold flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>{saving ? "Saving..." : "Save Rules & Plans"}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400 block">Active Members</span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">{stats.activeMembers}</strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400 block">Total Enrollments</span>
          <strong className="text-2xl font-black text-slate-900 mt-1 block">{stats.totalEnrollments}</strong>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] font-bold uppercase text-slate-400 block">Membership Revenue</span>
          <strong className="text-2xl font-black text-emerald-700 mt-1 block">
            ₹{Number(stats.membershipRevenue || 0).toLocaleString("en-IN")}
          </strong>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex items-center gap-1 bg-slate-200/70 p-1 rounded-xl w-fit text-xs font-bold">
        {[
          { key: "SETTINGS", label: "Rules & Priority Support" },
          { key: "PLANS", label: `Plans & Offers (${(config.plans || []).length})` },
          { key: "MEMBERS", label: `Enrolled Members (${records.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as any)}
            className={`px-3.5 py-1.5 rounded-lg transition-all cursor-pointer ${
              tab === t.key ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: RULES & PRIORITY SUPPORT */}
      {tab === "SETTINGS" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 text-xs">
          <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <strong className="text-sm text-slate-900 block">Enable Customer Membership Feature</strong>
              <span className="text-[11px] text-slate-500">
                Allow customers to purchase memberships from the website and automatically unlock benefits.
              </span>
            </div>
            <input
              type="checkbox"
              checked={config.enabled !== false}
              onChange={(e) => setConfig({ ...config, enabled: e.target.checked })}
              className="w-5 h-5 accent-[#58111A] cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Program Name</label>
              <input
                type="text"
                value={config.programName || ""}
                onChange={(e) => setConfig({ ...config, programName: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Header Badge</label>
              <input
                type="text"
                value={config.heroBadge || ""}
                onChange={(e) => setConfig({ ...config, heroBadge: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Program Tagline</label>
            <textarea
              rows={2}
              value={config.tagline || ""}
              onChange={(e) => setConfig({ ...config, tagline: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Exclusive Offers Description Note</label>
            <input
              type="text"
              value={config.exclusiveOffersNote || ""}
              onChange={(e) => setConfig({ ...config, exclusiveOffersNote: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
            <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.freeShippingAlways !== false}
                onChange={(e) => setConfig({ ...config, freeShippingAlways: e.target.checked })}
                className="w-4 h-4 mt-0.5 accent-[#58111A]"
              />
              <div>
                <strong className="text-slate-900 flex items-center gap-1.5">
                  <Truck className="w-4 h-4 text-emerald-600" />
                  Free Shipping for Active Members
                </strong>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  When enabled, plans with Free Shipping automatically waive delivery charges on Cart &amp; Checkout.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-4 rounded-xl border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={config.prioritySupportEnabled !== false}
                onChange={(e) => setConfig({ ...config, prioritySupportEnabled: e.target.checked })}
                className="w-4 h-4 mt-0.5 accent-[#58111A]"
              />
              <div>
                <strong className="text-slate-900 flex items-center gap-1.5">
                  <Headphones className="w-4 h-4 text-amber-600" />
                  Priority Concierge Support
                </strong>
                <span className="text-[11px] text-slate-500 block mt-0.5">
                  Members receive a VIP badge on WhatsApp, priority message tags, and VIP tagging on Orders &amp; Customers.
                </span>
              </div>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority Support Label</label>
              <input
                type="text"
                value={config.prioritySupportLabel || ""}
                onChange={(e) => setConfig({ ...config, prioritySupportLabel: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Priority Support WhatsApp Number</label>
              <input
                type="text"
                value={config.priorityWhatsAppNumber || ""}
                onChange={(e) => setConfig({ ...config, priorityWhatsAppNumber: e.target.value })}
                placeholder="+91 94965 90984"
                className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: PLANS & OFFERS */}
      {tab === "PLANS" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleAddPlan}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Membership Plan</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {(config.plans || []).map((plan: any, idx: number) => (
              <div key={plan.id || idx} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <strong className="text-sm text-slate-900">{plan.name || `Plan #${idx + 1}`}</strong>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-[11px] font-bold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={plan.isActive !== false}
                        onChange={(e) => handleUpdatePlan(idx, "isActive", e.target.checked)}
                        className="accent-emerald-600"
                      />
                      Active
                    </label>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(idx)}
                      className="p-1 text-rose-600 hover:bg-rose-50 rounded"
                      title="Delete Plan"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Plan Name</label>
                    <input
                      type="text"
                      value={plan.name || ""}
                      onChange={(e) => handleUpdatePlan(idx, "name", e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Badge Text</label>
                    <input
                      type="text"
                      value={plan.badgeText || ""}
                      onChange={(e) => handleUpdatePlan(idx, "badgeText", e.target.value)}
                      placeholder="POPULAR / BEST VALUE"
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Price (₹)</label>
                    <input
                      type="number"
                      min={0}
                      value={plan.price}
                      onChange={(e) => handleUpdatePlan(idx, "price", Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Duration (Days)</label>
                    <input
                      type="number"
                      min={1}
                      value={plan.durationDays}
                      onChange={(e) => handleUpdatePlan(idx, "durationDays", Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-600 mb-1">Member Discount %</label>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      value={plan.discountPercent}
                      onChange={(e) => handleUpdatePlan(idx, "discountPercent", Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-bold text-emerald-700"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-6 py-1">
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plan.freeShipping !== false}
                      onChange={(e) => handleUpdatePlan(idx, "freeShipping", e.target.checked)}
                      className="accent-[#58111A]"
                    />
                    Free Shipping Benefit
                  </label>
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plan.prioritySupport !== false}
                      onChange={(e) => handleUpdatePlan(idx, "prioritySupport", e.target.checked)}
                      className="accent-[#58111A]"
                    />
                    Priority Support Benefit
                  </label>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Perks List (one per line)</label>
                  <textarea
                    rows={3}
                    value={(plan.perks || []).join("\n")}
                    onChange={(e) =>
                      handleUpdatePlan(
                        idx,
                        "perks",
                        e.target.value
                          .split("\n")
                          .map((s) => s.trim())
                          .filter(Boolean)
                      )
                    }
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-600">Membership Card Image (Optional · Product Style)</label>
                    <label className="text-[11px] font-bold text-blue-600 hover:underline cursor-pointer">
                      {uploadingPlanImgIdx === idx ? "Uploading..." : "Upload Image"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setUploadingPlanImgIdx(idx);
                          try {
                            const fd = new FormData();
                            fd.append("file", file);
                            const res = await fetch("/api/admin/media", { method: "POST", body: fd });
                            const d = await res.json();
                            if (d.success && d.url) {
                              handleUpdatePlan(idx, "imageUrl", d.url);
                            }
                          } finally {
                            setUploadingPlanImgIdx(null);
                          }
                        }}
                      />
                    </label>
                  </div>
                  <input
                    type="text"
                    value={plan.imageUrl || ""}
                    onChange={(e) => handleUpdatePlan(idx, "imageUrl", e.target.value)}
                    placeholder="https://... (uses luxury Royal Pass artwork if empty)"
                    className="w-full px-2.5 py-1.5 border border-slate-200 rounded-lg font-mono text-[11px]"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: ENROLLED MEMBERS & GRANT */}
      {tab === "MEMBERS" && (
        <div className="space-y-6">
          {/* Admin Grant Membership Form */}
          <form onSubmit={handleGrantMembership} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 text-xs">
            <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
              <Users className="w-4 h-4 text-amber-600" />
              Grant or Upgrade Customer Membership Manually
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Customer Email *</label>
                <input
                  type="email"
                  required
                  list="store-customers-datalist"
                  value={grantEmail}
                  onChange={(e) => {
                    const val = e.target.value;
                    setGrantEmail(val);
                    const hit = customers.find((c: any) => c.email?.toLowerCase() === val.toLowerCase());
                    if (hit) {
                      setGrantName(hit.name || "");
                      setGrantPhone(hit.phone || "");
                    }
                  }}
                  placeholder="customer@email.com"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
                <datalist id="store-customers-datalist">
                  {customers.map((c: any) => (
                    <option key={c.id} value={c.email}>
                      {c.name}
                    </option>
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Name</label>
                <input
                  type="text"
                  value={grantName}
                  onChange={(e) => setGrantName(e.target.value)}
                  placeholder="Customer full name"
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Membership Plan</label>
                <select
                  value={grantPlanId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setGrantPlanId(id);
                    const p = (config.plans || []).find((pl: any) => pl.id === id);
                    if (p) {
                      setGrantDiscount(p.discountPercent);
                      setGrantDays(p.durationDays);
                      setGrantFreeShipping(p.freeShipping);
                      setGrantPriority(p.prioritySupport);
                    }
                  }}
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white"
                >
                  {(config.plans || []).map((p: any) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (₹{p.price})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Offer %</label>
                  <input
                    type="number"
                    min={0}
                    max={90}
                    value={grantDiscount}
                    onChange={(e) => setGrantDiscount(Number(e.target.value))}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Days</label>
                  <input
                    type="number"
                    min={1}
                    value={grantDays}
                    onChange={(e) => setGrantDays(Number(e.target.value))}
                    className="w-full px-2.5 py-2 border border-slate-200 rounded-xl font-bold"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-5">
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grantFreeShipping}
                    onChange={(e) => setGrantFreeShipping(e.target.checked)}
                    className="accent-[#58111A]"
                  />
                  Free Shipping
                </label>
                <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={grantPriority}
                    onChange={(e) => setGrantPriority(e.target.checked)}
                    className="accent-[#58111A]"
                  />
                  Priority Support
                </label>
              </div>

              <button
                type="submit"
                disabled={granting}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                {granting ? "Granting..." : "Grant Membership Now"}
              </button>
            </div>
          </form>

          {/* Enrolled Members Table */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10px] font-bold tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Member</th>
                    <th className="py-3 px-4">Plan</th>
                    <th className="py-3 px-4">Perks (Decided by Admin)</th>
                    <th className="py-3 px-4">Expires</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {records.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        No customers enrolled yet. Customers can join on /membership or be granted above.
                      </td>
                    </tr>
                  ) : (
                    records.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4">
                          <strong className="text-slate-900 block">{r.customerName}</strong>
                          <span className="text-[11px] text-slate-500 block">{r.customerEmail}</span>
                          {r.customerPhone && <span className="text-[10px] font-mono text-slate-400">{r.customerPhone}</span>}
                        </td>
                        <td className="py-3 px-4">
                          <strong className="block text-slate-800">{r.planName}</strong>
                          <span className="text-[10px] text-slate-400">Paid: ₹{Number(r.pricePaid || 0).toLocaleString("en-IN")}</span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold text-[10px] inline-flex items-center gap-1">
                              <Tag className="w-3 h-3" /> {r.discountPercent}% Off
                            </span>
                            {r.freeShipping && (
                              <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-800 font-bold text-[10px]">
                                Free Ship
                              </span>
                            )}
                            {r.prioritySupport && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold text-[10px]">
                                Priority
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-[11px] text-slate-600">
                          {new Date(r.expiresAt).toLocaleDateString("en-IN")}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              r.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            {r.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right space-x-1.5">
                          <button
                            type="button"
                            onClick={() => handleMemberAction({ action: "extend", recordId: r.id, days: 30 })}
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                            title="Extend +30 Days"
                          >
                            <CalendarPlus className="w-3 h-3" /> +30d
                          </button>
                          {r.status === "ACTIVE" && (
                            <button
                              type="button"
                              onClick={() => handleMemberAction({ action: "revoke", recordId: r.id })}
                              className="px-2 py-1 rounded bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-[10px] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <XCircle className="w-3 h-3" /> Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
