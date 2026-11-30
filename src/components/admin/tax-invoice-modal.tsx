"use client";

import { useState, useEffect } from "react";
import {
  Printer,
  X,
  FileText,
  CheckCircle2,
  Building,
  Calendar,
  User,
  ShoppingBag,
  CreditCard,
  Hash,
  ArrowRight,
  ShieldCheck,
  Receipt,
  Store,
} from "lucide-react";

interface OrderItem {
  id: string;
  title: string;
  variantTitle?: string | null;
  sku: string;
  price: number;
  quantity: number;
}

interface TaxInvoiceOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddressJson: string;
  billingAddressJson?: string | null;
  paymentMethod: string;
  paymentStatus: string;
  status: string;
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  couponCode?: string | null;
  createdAt: string | Date;
  items: OrderItem[];
}

interface TaxInvoiceModalProps {
  order: TaxInvoiceOrder;
  onClose: () => void;
}

export default function TaxInvoiceModal({ order, onClose }: TaxInvoiceModalProps) {
  const [storeSettings, setStoreSettings] = useState<any>(null);
  const [invoiceFormat, setInvoiceFormat] = useState<"THERMAL_4INCH" | "A4">("THERMAL_4INCH");

  useEffect(() => {
    fetch("/api/admin/settings/general")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setStoreSettings(data.settings);
        }
      })
      .catch((e) => console.error("Could not load store settings for invoice:", e));
  }, []);

  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  const parseAddress = (jsonStr?: string) => {
    if (jsonStr) {
      try {
        const parsed = JSON.parse(jsonStr);
        return {
          fullName: parsed.fullName || order.customerName,
          addressLine1: parsed.addressLine1 || "Customer Address Line",
          addressLine2: parsed.addressLine2 || "",
          city: parsed.city || "New Delhi",
          state: parsed.state || "Delhi",
          postalCode: parsed.postalCode || "110001",
          country: parsed.country || "India",
          phone: parsed.phone || order.customerPhone,
        };
      } catch (e) {}
    }
    return {
      fullName: order.customerName,
      addressLine1: "Customer Street Address",
      addressLine2: "",
      city: "New Delhi",
      state: "Delhi",
      postalCode: "110001",
      country: "India",
      phone: order.customerPhone,
    };
  };

  const shippingAddress = parseAddress(order.shippingAddressJson);
  const billingAddress = parseAddress(order.billingAddressJson || order.shippingAddressJson);

  const brandName = storeSettings?.brandName || "Aithrithi Designer Store";
  const logoUrl = storeSettings?.logoUrl || null;
  const companyAddress = storeSettings?.companyAddress || "MG Road, Marine Drive";
  const companyCity = storeSettings?.companyCity || "Kochi";
  const companyState = storeSettings?.companyState || "Kerala";
  const companyPostalCode = storeSettings?.companyPostalCode || "682016";
  const companyCountry = storeSettings?.companyCountry || "India";
  const supportEmail = storeSettings?.supportEmail || "info@aithrithi.in";
  const supportPhone = storeSettings?.supportPhone || "+91 94965 90984";

  // Check if tax is enabled in store settings
  const enableTax = Boolean(storeSettings?.enableTax === true);
  const taxId = enableTax ? (storeSettings?.taxId || "") : "";

  // Financial calculations
  const taxableAmount = Math.max(0, order.subtotal - (order.discount || 0));
  const taxRate = 0.18;
  const netBase = taxableAmount / (1 + taxRate);
  const totalTax = taxableAmount - netBase;
  const cgst = totalTax / 2;
  const sgst = totalTax / 2;

  const invoiceDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const invoiceTime = new Date(order.createdAt).toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <>
      {/* On-screen Modal View */}
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto no-print font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
          {/* Header Action Bar */}
          <div className="px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold tracking-tight">
                  {enableTax ? `Tax Invoice #${order.orderNumber}` : `Invoice #${order.orderNumber}`}
                </h3>
                <p className="text-xs text-slate-300">
                  {enableTax ? "GST-Compliant Document" : "Official Retail Bill"} · Professional 4" Thermal & A4 Formats
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Printer className="w-3.5 h-3.5" />
                Print {invoiceFormat === "THERMAL_4INCH" ? "4\" Thermal Slip" : "A4 Invoice"}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Format Switcher Bar */}
          <div className="px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-bold text-slate-700">Invoice Format:</span>
              <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setInvoiceFormat("THERMAL_4INCH")}
                  className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer ${
                    invoiceFormat === "THERMAL_4INCH"
                      ? "bg-black text-white shadow-xs"
                      : "text-slate-600 hover:text-black"
                  }`}
                >
                  4" (100mm) Thermal POS Roll
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceFormat("A4")}
                  className={`py-1 px-3 rounded-md font-bold transition-all cursor-pointer ${
                    invoiceFormat === "A4"
                      ? "bg-black text-white shadow-xs"
                      : "text-slate-600 hover:text-black"
                  }`}
                >
                  A4 Corporate Sheet
                </button>
              </div>
            </div>

            <span className="text-[11px] text-slate-500">
              {invoiceFormat === "THERMAL_4INCH"
                ? "Formatted for 100mm POS / TSC / Zebra thermal receipt printers"
                : "Formatted for standard deskjet / laser A4 printers"}
            </span>
          </div>

          {/* Modal Content Preview */}
          <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-100 flex justify-center">
            {/* ========================================================
                1. PREVIEW: 4-INCH THERMAL POS INVOICE SLIP (100mm)
                ======================================================== */}
            {invoiceFormat === "THERMAL_4INCH" ? (
              <div className="bg-white w-full max-w-[400px] border-2 border-black p-4 font-mono text-black text-xs space-y-3 shadow-md">
                {/* Brand Header */}
                <div className="text-center border-b-2 border-dashed border-black pb-3 space-y-1">
                  <h2 className="text-base font-extrabold uppercase tracking-wider">{brandName}</h2>
                  <p className="text-[10px] leading-tight">
                    {companyAddress}, {companyCity}, {companyState} - {companyPostalCode}
                  </p>
                  {enableTax && taxId && (
                    <p className="text-[10px] font-bold">GSTIN: {taxId}</p>
                  )}
                  <p className="text-[10px]">Helpline: {supportPhone} | {supportEmail}</p>
                  <div className="pt-1.5">
                    <span className="inline-block px-3 py-0.5 bg-black text-white text-[10px] font-extrabold uppercase tracking-widest">
                      {enableTax ? "TAX INVOICE / CASH BILL" : "RETAIL INVOICE / CASH BILL"}
                    </span>
                  </div>
                </div>

                {/* Metadata */}
                <div className="grid grid-cols-2 gap-1 text-[10px] border-b border-black pb-2">
                  <div>
                    <span>INV NO: </span>
                    <strong>INV-{order.orderNumber}</strong>
                  </div>
                  <div className="text-right">
                    <span>DATE: </span>
                    <strong>{invoiceDate}</strong>
                  </div>
                  <div>
                    <span>ORDER: </span>
                    <strong className="font-mono">{order.orderNumber}</strong>
                  </div>
                  <div className="text-right">
                    <span>TIME: </span>
                    <strong>{invoiceTime}</strong>
                  </div>
                  <div className="col-span-2 pt-1 font-bold flex items-center justify-between text-[10.5px]">
                    <span>PAYMENT: {order.paymentMethod}</span>
                    <span className="px-1.5 py-0.2 bg-black text-white">
                      {order.paymentStatus === "PAID" ? "PAID" : "COD PENDING"}
                    </span>
                  </div>
                </div>

                {/* Customer Details */}
                <div className="text-[10.5px] border-b border-black pb-2 space-y-0.5">
                  <span className="font-bold uppercase text-[9px] text-slate-600 block">BILLED & SHIPPED TO:</span>
                  <p className="font-extrabold">{shippingAddress.fullName}</p>
                  <p className="leading-tight">
                    {shippingAddress.addressLine1} {shippingAddress.addressLine2}
                  </p>
                  <p>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.postalCode}</p>
                  <p className="font-bold">TEL: {shippingAddress.phone}</p>
                </div>

                {/* Itemized Table */}
                <div className="border-b border-black pb-2">
                  <div className="flex justify-between font-extrabold text-[10px] border-b border-black pb-1 mb-1">
                    <span className="w-1/2">ITEM / DESC</span>
                    <span className="w-1/6 text-center">QTY</span>
                    <span className="w-1/6 text-right">RATE</span>
                    <span className="w-1/6 text-right">TOTAL</span>
                  </div>
                  <div className="space-y-1.5 text-[10px]">
                    {order.items?.map((it, idx) => (
                      <div key={idx} className="flex justify-between items-start">
                        <div className="w-1/2 pr-1">
                          <p className="font-bold leading-tight truncate">{it.title}</p>
                          {it.variantTitle && (
                            <span className="text-[9px] text-slate-600">[{it.variantTitle}]</span>
                          )}
                        </div>
                        <div className="w-1/6 text-center font-bold">{it.quantity}</div>
                        <div className="w-1/6 text-right font-mono">₹{it.price.toLocaleString("en-IN")}</div>
                        <div className="w-1/6 text-right font-mono font-bold">
                          ₹{(it.price * it.quantity).toLocaleString("en-IN")}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Financial Summary */}
                <div className="text-[10px] space-y-1 border-b-2 border-dashed border-black pb-2">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-mono">₹{order.subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {order.discount > 0 && (
                    <div className="flex justify-between">
                      <span>Discount ({order.couponCode || "Coupon"}):</span>
                      <span className="font-mono">-₹{order.discount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Courier Shipping:</span>
                    <span className="font-mono">{order.shippingFee === 0 ? "FREE" : `₹${order.shippingFee}`}</span>
                  </div>
                  {enableTax && (
                    <div className="flex justify-between text-[9px] text-slate-600 pt-0.5">
                      <span>CGST (9%) + SGST (9%):</span>
                      <span className="font-mono">₹{totalTax.toFixed(2)}</span>
                    </div>
                  )}
                </div>

                {/* Grand Total Block */}
                <div className="border-2 border-black p-2 flex justify-between items-center text-sm font-extrabold bg-slate-50">
                  <span>NET PAYABLE:</span>
                  <span className="text-base font-mono">₹{order.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                </div>

                {/* Barcode & Footer */}
                <div className="text-center pt-1 space-y-1">
                  <svg className="w-48 h-6 mx-auto" preserveAspectRatio="none" viewBox="0 0 160 30">
                    <rect x="0" y="0" width="160" height="30" fill="white" />
                    <g fill="black">
                      {[2, 5, 6, 9, 12, 13, 14, 18, 20, 22, 23, 26, 29, 31, 34, 35, 38, 41, 42, 45, 48, 50, 53, 54, 57, 60, 62, 65, 67, 70, 71, 74, 76, 78, 81, 84, 85, 88, 91, 93, 96, 98, 101, 102, 105, 108, 110, 113, 115, 118, 119, 122, 125, 127, 130, 132, 135, 136, 139, 142, 145, 148, 150, 153, 156].map((x, i) => (
                        <rect key={i} x={x} y="0" width={i % 3 === 0 ? "2.5" : i % 2 === 0 ? "1.8" : "1"} height="30" />
                      ))}
                    </g>
                  </svg>
                  <p className="text-[9px] tracking-widest font-mono">*{order.orderNumber}*</p>
                  <p className="text-[9px] font-sans pt-1">
                    Thank you for choosing {brandName}! Handcrafted luxury with authentic Kerala heritage.
                  </p>
                </div>
              </div>
            ) : (
              /* ========================================================
                  2. PREVIEW: A4 FULL TAX INVOICE
                  ======================================================== */
              <div className="bg-white w-full max-w-[800px] border border-slate-200 rounded-2xl shadow-sm p-6 sm:p-10 font-sans text-slate-800 text-xs space-y-6">
                {/* Top Section */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
                  <div className="space-y-1">
                    <span className="text-lg font-black tracking-tight text-slate-900 uppercase">
                      {brandName}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                      {enableTax ? "Tax Invoice / Commercial Bill of Supply" : "Invoice / Retail Bill of Supply"}
                    </span>
                  </div>

                  <div className="text-left sm:text-right space-y-0.5">
                    <span className="inline-block px-2 py-0.5 rounded text-[10px] font-extrabold bg-slate-100 text-slate-800 uppercase tracking-wider">
                      ORIGINAL FOR RECIPIENT
                    </span>
                    <div className="text-sm font-black text-slate-900 font-mono mt-1">
                      INV-{order.orderNumber}
                    </div>
                    <div className="text-slate-500 text-[11px]">Date: {invoiceDate}</div>
                  </div>
                </div>

                {/* Seller & Buyer Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pb-6 border-b border-slate-200">
                  <div className="space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      Sold By (Seller):
                    </span>
                    <strong className="text-slate-900 font-extrabold text-xs block">{brandName}</strong>
                    <p className="text-slate-600 leading-tight">
                      {companyAddress}, {companyCity}, {companyState} - {companyPostalCode}
                    </p>
                    {enableTax && taxId && (
                      <p className="text-slate-600 font-mono text-[11px] pt-1">
                        <strong>GSTIN:</strong> {taxId}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1 sm:text-right">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 block">
                      Billed & Shipped To (Buyer):
                    </span>
                    <strong className="text-slate-900 font-extrabold text-xs block">{shippingAddress.fullName}</strong>
                    <p className="text-slate-600 leading-tight">
                      {shippingAddress.addressLine1} {shippingAddress.addressLine2}
                    </p>
                    <p className="text-slate-600 leading-tight">
                      {shippingAddress.city}, {shippingAddress.state} - {shippingAddress.postalCode}
                    </p>
                    <p className="text-slate-600 font-mono text-[11px]">
                      <strong>Phone:</strong> {shippingAddress.phone}
                    </p>
                  </div>
                </div>

                {/* Items Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-700 text-[11px] border-b border-slate-200">
                        <th className="py-2.5 px-3 font-bold uppercase">Item & Description</th>
                        <th className="py-2.5 px-3 font-bold uppercase">SKU</th>
                        <th className="py-2.5 px-3 font-bold uppercase text-center">Qty</th>
                        <th className="py-2.5 px-3 font-bold uppercase text-right">Price</th>
                        <th className="py-2.5 px-3 font-bold uppercase text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[11px]">
                      {order.items?.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2.5 px-3 font-medium text-slate-900">
                            {it.title} {it.variantTitle ? `(${it.variantTitle})` : ""}
                          </td>
                          <td className="py-2.5 px-3 font-mono text-slate-500">{it.sku}</td>
                          <td className="py-2.5 px-3 text-center font-bold">{it.quantity}</td>
                          <td className="py-2.5 px-3 text-right font-mono">₹{it.price.toLocaleString("en-IN")}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold">
                            ₹{(it.price * it.quantity).toLocaleString("en-IN")}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Grand Total */}
                <div className="flex justify-end pt-4 border-t border-slate-200">
                  <div className="w-64 space-y-1.5 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal:</span>
                      <span className="font-mono">₹{order.subtotal.toLocaleString("en-IN")}</span>
                    </div>
                    {order.discount > 0 && (
                      <div className="flex justify-between text-emerald-600 font-medium">
                        <span>Discount:</span>
                        <span className="font-mono">-₹{order.discount.toLocaleString("en-IN")}</span>
                      </div>
                    )}
                    <div className="flex justify-between text-slate-600">
                      <span>Shipping Fee:</span>
                      <span className="font-mono">{order.shippingFee === 0 ? "FREE" : `₹${order.shippingFee}`}</span>
                    </div>
                    {enableTax && (
                      <div className="flex justify-between text-slate-600 text-[11px]">
                        <span>GST (CGST 9% + SGST 9%):</span>
                        <span className="font-mono">₹{totalTax.toFixed(2)}</span>
                      </div>
                    )}
                    <div className="flex justify-between font-extrabold text-sm text-slate-900 pt-2 border-t border-slate-300">
                      <span>Grand Total:</span>
                      <span className="font-mono">₹{order.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================
          PRINT-ONLY PURE THERMAL & A4 CONTAINER
          ========================================================= */}
      <div id="printable-tax-invoice" className="print-only">
        {invoiceFormat === "THERMAL_4INCH" ? (
          /* 4-INCH (100mm) THERMAL PRINT OUTPUT */
          <div
            style={{
              width: "100mm",
              boxSizing: "border-box",
              padding: "2mm",
              fontFamily: "monospace",
              color: "black",
              background: "white",
              fontSize: "10px",
              lineHeight: "1.3",
            }}
          >
            {/* Header */}
            <div style={{ textAlign: "center", borderBottom: "1.5px dashed black", paddingBottom: "2mm", marginBottom: "2mm" }}>
              <div style={{ fontSize: "14px", fontWeight: "900", textTransform: "uppercase" }}>{brandName}</div>
              <div>{companyAddress}, {companyCity}</div>
              <div>{enableTax && taxId ? `GSTIN: ${taxId} | ` : ""}TEL: {supportPhone}</div>
              <div style={{ marginTop: "1.5mm" }}>
                <span style={{ border: "1px solid black", padding: "1px 6px", fontWeight: "900", textTransform: "uppercase", fontSize: "9px" }}>
                  {enableTax ? "TAX INVOICE / CASH BILL" : "RETAIL INVOICE / CASH BILL"}
                </span>
              </div>
            </div>

            {/* Meta */}
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid black", paddingBottom: "1.5mm", marginBottom: "1.5mm", fontSize: "9px" }}>
              <div>
                <div>INV: <strong>INV-{order.orderNumber}</strong></div>
                <div>ORD: <strong>{order.orderNumber}</strong></div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div>DATE: <strong>{invoiceDate}</strong></div>
                <div>TIME: <strong>{invoiceTime}</strong></div>
              </div>
            </div>

            <div style={{ borderBottom: "1px solid black", paddingBottom: "1.5mm", marginBottom: "1.5mm", fontSize: "9.5px" }}>
              <span style={{ fontSize: "8px", fontWeight: "bold" }}>CUSTOMER:</span>
              <strong style={{ display: "block" }}>{shippingAddress.fullName}</strong>
              <div>{shippingAddress.addressLine1} {shippingAddress.addressLine2}</div>
              <div>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.postalCode}</div>
              <div>TEL: <strong>{shippingAddress.phone}</strong></div>
            </div>

            {/* Items */}
            <div style={{ borderBottom: "1px solid black", paddingBottom: "1.5mm", marginBottom: "1.5mm" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: "bold", borderBottom: "1px solid black", paddingBottom: "1mm", fontSize: "9px" }}>
                <span style={{ width: "50%" }}>ITEM</span>
                <span style={{ width: "15%", textAlign: "center" }}>QTY</span>
                <span style={{ width: "15%", textAlign: "right" }}>RATE</span>
                <span style={{ width: "20%", textAlign: "right" }}>TOTAL</span>
              </div>
              {order.items?.map((it, idx) => (
                <div key={idx} style={{ display: "flex", justifyContent: "space-between", fontSize: "9px", paddingTop: "1mm" }}>
                  <div style={{ width: "50%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {it.title}
                  </div>
                  <div style={{ width: "15%", textAlign: "center" }}>{it.quantity}</div>
                  <div style={{ width: "15%", textAlign: "right" }}>₹{it.price}</div>
                  <div style={{ width: "20%", textAlign: "right", fontWeight: "bold" }}>₹{it.price * it.quantity}</div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div style={{ fontSize: "9.5px", borderBottom: "1.5px dashed black", paddingBottom: "2mm", marginBottom: "2mm" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Subtotal:</span>
                <span>₹{order.subtotal.toFixed(2)}</span>
              </div>
              {order.discount > 0 && (
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Discount:</span>
                  <span>-₹{order.discount.toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <span>Shipping:</span>
                <span>{order.shippingFee === 0 ? "FREE" : `₹${order.shippingFee}`}</span>
              </div>
              {enableTax && (
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "8.5px" }}>
                  <span>GST (CGST 9% + SGST 9%):</span>
                  <span>₹{totalTax.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div style={{ border: "2px solid black", padding: "1.5mm", display: "flex", justifyContent: "space-between", fontWeight: "900", fontSize: "12px", marginBottom: "2mm" }}>
              <span>TOTAL DUE/PAID:</span>
              <span>₹{order.total.toFixed(2)}</span>
            </div>

            <div style={{ textAlign: "center", fontSize: "8.5px" }}>
              <div>PAYMENT: <strong>{order.paymentMethod} ({order.paymentStatus})</strong></div>
              <div style={{ marginTop: "1.5mm" }}>* Thank you for shopping with {brandName}! *</div>
            </div>
          </div>
        ) : (
          /* A4 STANDARD CORPORATE PRINT OUTPUT */
          <div
            style={{
              width: "210mm",
              boxSizing: "border-box",
              padding: "10mm",
              fontFamily: "sans-serif",
              color: "black",
              background: "white",
              fontSize: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "2px solid #0f172a", paddingBottom: "4mm", marginBottom: "4mm" }}>
              <div>
                <h1 style={{ fontSize: "20px", fontWeight: "900", margin: 0 }}>{brandName}</h1>
                <p style={{ margin: 0, fontSize: "10px", color: "#64748b" }}>
                  {enableTax ? "TAX INVOICE / BILL OF SUPPLY" : "RETAIL INVOICE / BILL OF SUPPLY"}
                </p>
                <p style={{ margin: "2mm 0 0", fontSize: "11px" }}>{companyAddress}, {companyCity}, {companyState} - {companyPostalCode}</p>
                <p style={{ margin: 0, fontSize: "11px" }}>{enableTax && taxId ? `GSTIN: ${taxId} | ` : ""}TEL: {supportPhone}</p>
              </div>
              <div style={{ textAlign: "right" }}>
                <h2 style={{ fontSize: "16px", fontWeight: "900", margin: 0, fontFamily: "monospace" }}>INV-{order.orderNumber}</h2>
                <p style={{ margin: "1mm 0 0", fontSize: "11px" }}>Date: <strong>{invoiceDate}</strong></p>
                <p style={{ margin: 0, fontSize: "11px" }}>Order: <strong>{order.orderNumber}</strong></p>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", borderBottom: "1px solid #e2e8f0", paddingBottom: "4mm", marginBottom: "4mm" }}>
              <div>
                <strong style={{ fontSize: "10px", textTransform: "uppercase", color: "#64748b" }}>BUYER DETAILS:</strong>
                <p style={{ margin: "1mm 0 0", fontWeight: "bold" }}>{shippingAddress.fullName}</p>
                <p style={{ margin: 0 }}>{shippingAddress.addressLine1} {shippingAddress.addressLine2}</p>
                <p style={{ margin: 0 }}>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.postalCode}</p>
                <p style={{ margin: "1mm 0 0" }}>Phone: {shippingAddress.phone}</p>
              </div>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", marginBottom: "4mm" }}>
              <thead>
                <tr style={{ background: "#f8fafc", borderBottom: "2px solid #cbd5e1", fontSize: "11px" }}>
                  <th style={{ padding: "2mm", textAlign: "left" }}>ITEM</th>
                  <th style={{ padding: "2mm", textAlign: "left" }}>SKU</th>
                  <th style={{ padding: "2mm", textAlign: "center" }}>QTY</th>
                  <th style={{ padding: "2mm", textAlign: "right" }}>PRICE</th>
                  <th style={{ padding: "2mm", textAlign: "right" }}>TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {order.items?.map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "2mm" }}>
                      <strong>{it.title}</strong>
                      {it.variantTitle && <span style={{ color: "#64748b", marginLeft: "4px" }}>({it.variantTitle})</span>}
                    </td>
                    <td style={{ padding: "2mm", fontFamily: "monospace", color: "#64748b" }}>{it.sku}</td>
                    <td style={{ padding: "2mm", textAlign: "center" }}>{it.quantity}</td>
                    <td style={{ padding: "2mm", textAlign: "right", fontFamily: "monospace" }}>₹{it.price.toLocaleString("en-IN")}</td>
                    <td style={{ padding: "2mm", textAlign: "right", fontFamily: "monospace", fontWeight: "bold" }}>
                      ₹{(it.price * it.quantity).toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{ width: "65mm", fontSize: "11px", borderTop: "1px solid #cbd5e1", paddingTop: "2mm" }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
                  <span>Subtotal:</span>
                  <span style={{ fontFamily: "monospace" }}>₹{order.subtotal.toFixed(2)}</span>
                </div>
                {order.discount > 0 && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm", color: "#059669" }}>
                    <span>Discount:</span>
                    <span style={{ fontFamily: "monospace" }}>-₹{order.discount.toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm" }}>
                  <span>Shipping:</span>
                  <span style={{ fontFamily: "monospace" }}>{order.shippingFee === 0 ? "FREE" : `₹${order.shippingFee.toFixed(2)}`}</span>
                </div>
                {enableTax && (
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "1mm", color: "#64748b" }}>
                    <span>GST Breakdown:</span>
                    <span style={{ fontFamily: "monospace" }}>₹{totalTax.toFixed(2)}</span>
                  </div>
                )}
                <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #0f172a", paddingTop: "2mm", fontWeight: "900", fontSize: "13px" }}>
                  <span>Grand Total:</span>
                  <span style={{ fontFamily: "monospace" }}>₹{order.total.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Global CSS for Precise Thermal Slip Printing */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-tax-invoice,
          #printable-tax-invoice * {
            visibility: visible !important;
          }
          #printable-tax-invoice {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: ${invoiceFormat === "THERMAL_4INCH" ? "100mm" : "210mm"} !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          @page {
            size: ${invoiceFormat === "THERMAL_4INCH" ? "100mm auto" : "A4 portrait"};
            margin: ${invoiceFormat === "THERMAL_4INCH" ? "0mm" : "10mm"};
          }
        }
      `}</style>
    </>
  );
}
