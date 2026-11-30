export const dynamic = "force-dynamic";

import prisma from "@/lib/prisma";
import Link from "next/link";
import { ChevronRight, ShieldCheck, AlertCircle } from "lucide-react";
import { getCachedStoreTheme } from "@/lib/theme-cache";

export default async function DisclaimerPage() {
  let theme: any = null;
  let customPage: any = null;
  try {
    const [t, p] = await Promise.all([
      getCachedStoreTheme(),
      prisma.customPage.findUnique({ where: { slug: "disclaimer" } }),
    ]);
    theme = t;
    customPage = p;
  } catch (e) {
    // Database unseeded or unreachable
  }

  const brandName = theme?.brandName || "Aithrithi Designer Store";
  const title = customPage?.title || "Disclaimer & Handloom Authenticity Policy";
  const rawContent =
    customPage?.content ||
    `### 1. Handcrafted Product Variations
Every saree, kurti, and artisanal ensemble showcased on ${brandName} is handcrafted with authentic Kerala handloom and natural silk fibers. Due to the delicate nature of traditional loom weaving, slight variations in zari sheen, thread texture, and organic dye shades are natural characteristics of heirloom handloom couture rather than manufacturing flaws.

### 2. Photography & Color Accuracy
We capture all product catalog imagery under calibrated natural studio lighting to present fabric textures and tones as faithfully as possible. However, display color profiles may vary marginally across individual device screens (OLED, Retina, LCD, and mobile brightness settings).

### 3. Saree Blouse Pieces & Unstitched Fabrics
Unless explicitly specified as pre-stitched or ready-to-wear, our designer sarees include an unstitched 0.8-meter matching blouse fabric attached to the running length. Measurements provided in our standard size guide apply to tailored garments.

### 4. Intellectual Property & Designer Copyrights
All original designs, motif patterns, product photography, and brand media featured on this storefront are the exclusive intellectual property of ${brandName}. Unauthorized reproduction or commercial re-distribution without written permission is strictly prohibited.`;

  const blocks = rawContent.split("\n\n").filter(Boolean);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-8 font-sans">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center gap-1.5 text-xs text-stone-400">
        <Link href="/" className="hover:text-black transition-colors">
          Home
        </Link>
        <ChevronRight className="w-3.5 h-3.5 text-stone-300" />
        <span className="text-black font-semibold">Disclaimer</span>
      </nav>

      {/* Header Banner */}
      <div className="border-b border-[#F0F0F0] pb-6 space-y-2">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#DEB660] bg-[#FAF7F5] border border-[#DEB660]/30 px-2.5 py-0.5">
            Quality & Authenticity
          </span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#222222] tracking-tight">
          {title}
        </h1>
        <p className="text-xs text-stone-500 font-sans">
          Last updated: {new Date(customPage?.updatedAt || Date.now()).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
        </p>
      </div>

      {/* Main Content */}
      <div className="bg-white p-6 sm:p-10 border border-[#F0F0F0] shadow-2xs space-y-6">
        <div className="text-xs sm:text-sm text-stone-700 leading-relaxed space-y-4">
          {blocks.map((block: string, idx: number) => {
            if (block.startsWith("### ")) {
              return (
                <h2 key={idx} className="text-base font-serif font-bold text-[#222222] pt-4">
                  {block.replace("### ", "")}
                </h2>
              );
            }
            if (block.startsWith("## ")) {
              return (
                <h2 key={idx} className="text-lg font-serif font-bold text-[#222222] pt-6">
                  {block.replace("## ", "")}
                </h2>
              );
            }
            return <p key={idx}>{block}</p>;
          })}
        </div>
      </div>
    </div>
  );
}
