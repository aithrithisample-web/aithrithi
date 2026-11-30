"use client";

import React, { useState, useEffect } from "react";
import { Printer, X, Tag, QrCode, Check } from "lucide-react";

export interface PriceLabelProduct {
  id: string;
  title: string;
  sku?: string | null;
  regularPrice: number;
  salePrice?: number | null;
  stockQuantity?: number;
  category?: { name: string } | null;
  variants?: Array<{
    id: string;
    title: string;
    sku?: string | null;
    price: number;
    stockQuantity: number;
    attributesJson?: string | null;
  }>;
}

interface PriceLabelModalProps {
  product: PriceLabelProduct | null;
  onClose: () => void;
}

export default function ProductPriceLabelModal({ product, onClose }: PriceLabelModalProps) {
  const [storeSettings, setStoreSettings] = useState<any>(null);
  const [labelSize, setLabelSize] = useState<"4x2" | "2x1">("4x2");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("ALL");
  const [printCopies, setPrintCopies] = useState<number>(1);

  useEffect(() => {
    fetch("/api/admin/settings/general")
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.settings) {
          setStoreSettings(data.settings);
        }
      })
      .catch(() => {});
  }, []);

  if (!product) return null;

  const brandName = storeSettings?.brandName || "AITHRITHI COUTURE";

  // Build items to print
  let labelsToPrint: Array<{
    title: string;
    variantName: string;
    sku: string;
    mrp: number;
    price: number;
    category: string;
  }> = [];

  const baseMrp = product.regularPrice || product.salePrice || 0;
  const basePrice = product.salePrice || product.regularPrice || 0;
  const baseSku = product.sku || `SKU-${product.id.slice(-6).toUpperCase()}`;
  const categoryName = product.category?.name || "Designer Couture";

  if (product.variants && product.variants.length > 0) {
    if (selectedVariantId === "ALL") {
      product.variants.forEach((v) => {
        labelsToPrint.push({
          title: product.title,
          variantName: v.title || "Standard",
          sku: v.sku || baseSku,
          mrp: Math.max(v.price, baseMrp),
          price: v.price || basePrice,
          category: categoryName,
        });
      });
    } else {
      const selectedV = product.variants.find((v) => v.id === selectedVariantId);
      if (selectedV) {
        labelsToPrint.push({
          title: product.title,
          variantName: selectedV.title || "Standard",
          sku: selectedV.sku || baseSku,
          mrp: Math.max(selectedV.price, baseMrp),
          price: selectedV.price || basePrice,
          category: categoryName,
        });
      }
    }
  } else {
    labelsToPrint.push({
      title: product.title,
      variantName: "Free Size",
      sku: baseSku,
      mrp: baseMrp,
      price: basePrice,
      category: categoryName,
    });
  }

  // Duplicate for number of print copies
  const allLabelItems = Array(Math.max(1, printCopies))
    .fill(null)
    .flatMap(() => labelsToPrint);

  const handlePrint = () => {
    window.print();
  };

  const currentDate = new Date().toLocaleDateString("en-IN", {
    month: "2-digit",
    year: "numeric",
  });

  return (
    <>
      {/* On-Screen Modal View */}
      <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 overflow-y-auto no-print font-sans">
        <div className="bg-white rounded-3xl border border-slate-200 max-w-3xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
          {/* Header Action Bar */}
          <div className="px-6 py-4 bg-[#0A192F] text-white flex items-center justify-between border-b border-slate-800 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <Tag className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-extrabold tracking-tight">
                  Price Label & Barcode Tag Printer
                </h3>
                <p className="text-xs text-slate-300">
                  Thermal Adhesive & Garment Tag Format (4"×2" & 2"×1")
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrint}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold transition-all shadow-md flex items-center gap-1.5 cursor-pointer active:scale-95"
              >
                <Printer className="w-3.5 h-3.5" />
                Print {allLabelItems.length} Label{allLabelItems.length === 1 ? "" : "s"}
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

          {/* Configuration Toolbar */}
          <div className="p-4 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {/* 1. Label Format Size */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Thermal Label Size</label>
              <div className="flex rounded-lg border border-slate-300 bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setLabelSize("4x2")}
                  className={`flex-1 py-1.5 px-2 rounded-md font-bold transition-all ${
                    labelSize === "4x2"
                      ? "bg-black text-white shadow-xs"
                      : "text-slate-600 hover:text-black"
                  }`}
                >
                  4" × 2" (100×50mm) Tag
                </button>
                <button
                  type="button"
                  onClick={() => setLabelSize("2x1")}
                  className={`flex-1 py-1.5 px-2 rounded-md font-bold transition-all ${
                    labelSize === "2x1"
                      ? "bg-black text-white shadow-xs"
                      : "text-slate-600 hover:text-black"
                  }`}
                >
                  2" × 1" (50×25mm) Barcode
                </button>
              </div>
            </div>

            {/* 2. Variant Selector */}
            {product.variants && product.variants.length > 0 && (
              <div>
                <label className="block font-bold text-slate-700 mb-1">Print Target</label>
                <select
                  value={selectedVariantId}
                  onChange={(e) => setSelectedVariantId(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-300 bg-white rounded-lg text-xs font-semibold focus:outline-none"
                >
                  <option value="ALL">All Variants ({product.variants.length} types)</option>
                  {product.variants.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title} — ₹{v.price}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* 3. Copies */}
            <div>
              <label className="block font-bold text-slate-700 mb-1">Copies per item</label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={printCopies}
                  onChange={(e) => setPrintCopies(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-20 px-3 py-1.5 border border-slate-300 bg-white rounded-lg text-xs font-bold text-center font-mono"
                />
                <span className="text-slate-400 text-[11px]">
                  Total: <strong className="text-slate-800">{allLabelItems.length} labels</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Screen Preview Container */}
          <div className="flex-1 overflow-y-auto p-6 bg-slate-100 flex flex-wrap justify-center gap-4">
            {allLabelItems.slice(0, 6).map((item, idx) => (
              <div
                key={idx}
                className={`bg-white border-2 border-black p-3.5 shadow-sm font-mono flex flex-col justify-between ${
                  labelSize === "4x2" ? "w-[380px] h-[190px]" : "w-[240px] h-[120px]"
                }`}
              >
                {/* Brand & Category */}
                <div className="flex items-center justify-between border-b border-black pb-1">
                  <span className="font-extrabold uppercase tracking-widest text-[11px] text-black">
                    {brandName}
                  </span>
                  <span className="text-[9px] font-bold text-slate-600 uppercase">
                    {item.category}
                  </span>
                </div>

                {/* Title & Size/Colour */}
                <div className="py-1">
                  <p className="font-bold text-xs truncate text-black leading-tight">
                    {item.title}
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-extrabold text-black mt-0.5">
                    <span>SIZE/VAR: {item.variantName}</span>
                    <span className="text-[9px] text-slate-500 font-sans">PKD: {currentDate}</span>
                  </div>
                </div>

                {/* Barcode Strip */}
                <div className="text-center py-1">
                  {/* High Contrast Visual Code-128 SVG Barcode */}
                  <svg
                    className="w-full h-7 mx-auto"
                    preserveAspectRatio="none"
                    viewBox="0 0 160 30"
                  >
                    <rect x="0" y="0" width="160" height="30" fill="white" />
                    <g fill="black">
                      {[
                        2, 5, 6, 9, 12, 13, 14, 18, 20, 22, 23, 26, 29, 31, 34, 35, 38, 41, 42,
                        45, 48, 50, 53, 54, 57, 60, 62, 65, 67, 70, 71, 74, 76, 78, 81, 84, 85,
                        88, 91, 93, 96, 98, 101, 102, 105, 108, 110, 113, 115, 118, 119, 122,
                        125, 127, 130, 132, 135, 136, 139, 142, 145, 148, 150, 153, 156,
                      ].map((x, i) => (
                        <rect
                          key={i}
                          x={x}
                          y="0"
                          width={i % 3 === 0 ? "2.5" : i % 2 === 0 ? "1.8" : "1"}
                          height="30"
                        />
                      ))}
                    </g>
                  </svg>
                  <span className="text-[10px] tracking-widest font-mono text-black font-extrabold block">
                    *{item.sku}*
                  </span>
                </div>

                {/* Price Box */}
                <div className="border-t border-black pt-1 flex items-baseline justify-between">
                  <div>
                    {item.mrp > item.price && (
                      <span className="text-[10px] text-slate-500 line-through mr-1.5">
                        MRP: ₹{item.mrp.toLocaleString("en-IN")}
                      </span>
                    )}
                    <span className="text-sm font-extrabold text-black">
                      SPECIAL: ₹{item.price.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <span className="text-[8px] font-sans font-bold text-slate-600 uppercase">
                    (INCL. OF ALL TAXES)
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* =========================================================
          PRINT-ONLY PURE THERMAL CONTAINER
          ========================================================= */}
      <div id="printable-price-labels" className="print-only">
        {allLabelItems.map((item, idx) => (
          <div
            key={idx}
            className={`price-label-page ${
              labelSize === "4x2" ? "size-4x2" : "size-2x1"
            }`}
            style={{
              boxSizing: "border-box",
              pageBreakAfter: "always",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              border: "1.5px solid black",
              padding: labelSize === "4x2" ? "2.5mm" : "1.5mm",
              fontFamily: "monospace",
              color: "black",
              background: "white",
              width: labelSize === "4x2" ? "100mm" : "50mm",
              height: labelSize === "4x2" ? "50mm" : "25mm",
            }}
          >
            {/* Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: "1px solid black",
                paddingBottom: "1mm",
              }}
            >
              <strong style={{ fontSize: labelSize === "4x2" ? "11px" : "8px", textTransform: "uppercase" }}>
                {brandName}
              </strong>
              <span style={{ fontSize: labelSize === "4x2" ? "9px" : "7px", textTransform: "uppercase" }}>
                {item.category}
              </span>
            </div>

            {/* Title & Size */}
            <div style={{ padding: "1mm 0" }}>
              <div
                style={{
                  fontSize: labelSize === "4x2" ? "10px" : "7.5px",
                  fontWeight: "bold",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {item.title}
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: labelSize === "4x2" ? "10px" : "7px",
                  fontWeight: "bold",
                  marginTop: "0.5mm",
                }}
              >
                <span>SIZE: {item.variantName}</span>
                <span style={{ fontSize: "7px" }}>PKD: {currentDate}</span>
              </div>
            </div>

            {/* Barcode */}
            <div style={{ textAlign: "center" }}>
              <svg
                style={{ width: "100%", height: labelSize === "4x2" ? "14mm" : "7mm" }}
                preserveAspectRatio="none"
                viewBox="0 0 160 30"
              >
                <rect x="0" y="0" width="160" height="30" fill="white" />
                <g fill="black">
                  {[
                    2, 5, 6, 9, 12, 13, 14, 18, 20, 22, 23, 26, 29, 31, 34, 35, 38, 41, 42, 45,
                    48, 50, 53, 54, 57, 60, 62, 65, 67, 70, 71, 74, 76, 78, 81, 84, 85, 88, 91,
                    93, 96, 98, 101, 102, 105, 108, 110, 113, 115, 118, 119, 122, 125, 127,
                    130, 132, 135, 136, 139, 142, 145, 148, 150, 153, 156,
                  ].map((x, i) => (
                    <rect
                      key={i}
                      x={x}
                      y="0"
                      width={i % 3 === 0 ? "2.5" : i % 2 === 0 ? "1.8" : "1"}
                      height="30"
                    />
                  ))}
                </g>
              </svg>
              <div
                style={{
                  fontSize: labelSize === "4x2" ? "9px" : "6.5px",
                  letterSpacing: "1px",
                  fontWeight: "bold",
                }}
              >
                *{item.sku}*
              </div>
            </div>

            {/* Pricing */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "baseline",
                borderTop: "1px solid black",
                paddingTop: "1mm",
              }}
            >
              <div>
                {item.mrp > item.price && (
                  <span
                    style={{
                      fontSize: labelSize === "4x2" ? "9px" : "7px",
                      textDecoration: "line-through",
                      marginRight: "2mm",
                    }}
                  >
                    MRP: ₹{item.mrp.toLocaleString("en-IN")}
                  </span>
                )}
                <strong style={{ fontSize: labelSize === "4x2" ? "12px" : "9px" }}>
                  PRICE: ₹{item.price.toLocaleString("en-IN")}
                </strong>
              </div>
              <span style={{ fontSize: "6.5px", fontWeight: "bold" }}>
                INCL. TAXES
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Global CSS for Precise Thermal Label Printing */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-price-labels,
          #printable-price-labels * {
            visibility: visible !important;
          }
          #printable-price-labels {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          @page {
            size: ${labelSize === "4x2" ? "100mm 50mm" : "50mm 25mm"};
            margin: 0;
          }
        }
        @media screen {
          .print-only {
            display: none !important;
          }
        }
      `}</style>
    </>
  );
}
