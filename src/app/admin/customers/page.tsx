export const dynamic = "force-dynamic";

import Link from "next/link";
import prisma from "@/lib/prisma";
import { getAllCustomerMemberships, getMembershipConfig, resolveMembershipBenefits } from "@/lib/membership";

export default async function CustomersAdminPage() {
  let customers: any[] = [];
  let membershipConfig: any = null;
  let membershipRecords: any[] = [];

  try {
    const [custRows, cfg, recs] = await Promise.all([
      prisma.storeCustomer.findMany({
        include: {
          addresses: true,
          orders: {
            orderBy: { createdAt: "desc" },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      getMembershipConfig(),
      getAllCustomerMemberships(),
    ]);
    customers = custRows;
    membershipConfig = cfg;
    membershipRecords = recs;
  } catch (err: any) {
    console.warn("Notice: Store customers database query deferred:", err.message);
  }

  return (
    <div className="space-y-6 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0A192F]">Store Customers</h1>
          <p className="text-xs text-slate-500 mt-1">
            Registered buyers, active VIP memberships, spending profiles, and shipping address records.
          </p>
        </div>
        <Link
          href="/admin/membership"
          className="px-4 py-2 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-xs font-bold self-start sm:self-auto"
        >
          Manage VIP Memberships →
        </Link>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase text-[11px] tracking-wider">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Membership &amp; Perks</th>
                <th className="py-3.5 px-4">Contact Phone</th>
                <th className="py-3.5 px-4">Orders Placed</th>
                <th className="py-3.5 px-4">Total Spent</th>
                <th className="py-3.5 px-4">Default Address</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-400">
                    No store customers registered yet.
                  </td>
                </tr>
              ) : (
                customers.map((c: any) => {
                  const totalSpent = (c.orders || []).reduce((acc: number, o: any) => acc + (o.total || 0), 0);
                  const defAddr = c.addresses?.[0];
                  const matchedRec = membershipRecords.find(
                    (r: any) =>
                      r.status === "ACTIVE" &&
                      (r.customerId === c.id || r.customerEmail?.toLowerCase() === c.email?.toLowerCase())
                  );
                  const activeMem = membershipConfig ? resolveMembershipBenefits(matchedRec, membershipConfig) : null;

                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <strong className="text-slate-900 block">{c.name}</strong>
                        <span className="text-[10px] text-slate-400">{c.email}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        {activeMem?.isMember ? (
                          <div className="space-y-0.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-amber-100 text-amber-900 border border-amber-300">
                              ★ {activeMem.planName}
                            </span>
                            <span className="block text-[10px] text-slate-500">
                              {activeMem.discountPercent > 0 ? `${activeMem.discountPercent}% Off` : ""}
                              {activeMem.freeShipping ? " · Free Shipping" : ""}
                              {activeMem.prioritySupport ? " · Priority" : ""}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">Standard Buyer</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        {c.phone || "—"}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-800">
                        {c.orders?.length || 0} order(s)
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-[#0A192F]">
                        ₹{totalSpent.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 text-[11px] max-w-xs truncate">
                        {defAddr
                          ? `${defAddr.addressLine1}, ${defAddr.city}, ${defAddr.state} - ${defAddr.postalCode}`
                          : "No address recorded"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
