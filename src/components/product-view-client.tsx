"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/context/cart-context";
import { useWishlist } from "@/context/wishlist-context";
import {
  ShoppingBag,
  Check,
  ShieldCheck,
  Truck,
  RotateCcw,
  Zap,
  Heart,
  Play,
  Film,
  Star,
  ChevronDown,
  ChevronUp,
  Ruler,
  X,
  MessageCircle,
  PackagePlus,
  Plus,
  ArrowRight,
} from "lucide-react";
import { ProductReviews } from "@/components/product-reviews";
import { ProductCard } from "@/components/product-card";

export function ProductViewClient({
  product,
  allowReviews = true,
  similarProducts = [],
  comboData = null,
}: {
  product: any;
  allowReviews?: boolean;
  similarProducts?: any[];
  comboData?: {
    comboTitle?: string;
    discountPercent?: number;
    bundledProducts: any[];
  } | null;
}) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  const isSaved = isInWishlist(product.id);

  const initialImage =
    product.images?.[0]?.url ||
    "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=800&q=80";

  const [selectedImg, setSelectedImg] = useState<string>(initialImage);
  const [activeMediaType, setActiveMediaType] = useState<"image" | "video">("image");
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);

  // Accordion state
  const [openAccordions, setOpenAccordions] = useState<{ [key: string]: boolean }>({
    details: true,
    care: false,
    shipping: false,
    returns: false,
  });

  const toggleAccordion = (key: string) => {
    setOpenAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Parse structured variant attributes (Size, Colour, Hex)
  const parsedVariants = useMemo(() => {
    return (product.variants || []).map((v: any) => {
      let size = "";
      let color = "";
      let colorHex = "";
      if (v.attributesJson) {
        try {
          const attrs = JSON.parse(v.attributesJson);
          size = attrs.size || attrs.Size || "";
          color = attrs.color || attrs.Color || "";
          colorHex = attrs.colorHex || "";
        } catch {}
      }
      if (!size && !color && v.title) {
        const parts = v.title.split("/").map((s: string) => s.trim());
        if (parts.length >= 2) {
          size = parts[0];
          color = parts[1];
        } else {
          size = v.title;
        }
      }
      return {
        ...v,
        size: size.trim(),
        color: color.trim(),
        colorHex: colorHex || "#58111A",
      };
    });
  }, [product.variants]);

  const availableSizes = useMemo(() => {
    const list: string[] = [];
    parsedVariants.forEach((v: any) => {
      if (v.size && !list.includes(v.size)) list.push(v.size);
    });
    return list;
  }, [parsedVariants]);

  const availableColors = useMemo(() => {
    const map = new Map<string, string>();
    parsedVariants.forEach((v: any) => {
      if (v.color && !map.has(v.color)) {
        map.set(v.color, v.colorHex || "#58111A");
      }
    });
    return Array.from(map.entries()).map(([name, hex]) => ({ name, hex }));
  }, [parsedVariants]);

  const [selectedSize, setSelectedSize] = useState<string>(() => {
    return parsedVariants[0]?.size || "";
  });
  const [selectedColor, setSelectedColor] = useState<string>(() => {
    return parsedVariants[0]?.color || "";
  });

  const [selectedVariant, setSelectedVariant] = useState<any | null>(
    product.variants?.length > 0 ? product.variants[0] : null
  );

  // Synchronize selectedVariant when selectedSize or selectedColor changes
  useEffect(() => {
    if (parsedVariants.length === 0) return;

    let match = parsedVariants.find(
      (v: any) =>
        (!selectedSize || v.size === selectedSize) &&
        (!selectedColor || v.color === selectedColor)
    );

    if (!match && selectedSize) {
      match = parsedVariants.find((v: any) => v.size === selectedSize);
      if (match && match.color) setSelectedColor(match.color);
    }

    if (!match && selectedColor) {
      match = parsedVariants.find((v: any) => v.color === selectedColor);
      if (match && match.size) setSelectedSize(match.size);
    }

    if (match) {
      setSelectedVariant(match);
    }
  }, [selectedSize, selectedColor, parsedVariants]);

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  // Combo Deal state & calculations
  const [selectedComboIds, setSelectedComboIds] = useState<string[]>(() => {
    if (!comboData || !comboData.bundledProducts || comboData.bundledProducts.length === 0) {
      return [product.id];
    }
    return [product.id, ...comboData.bundledProducts.map((p: any) => p.id)];
  });

  const [comboAdded, setComboAdded] = useState(false);

  const toggleComboProduct = (id: string) => {
    setSelectedComboIds((prev) => {
      if (prev.includes(id)) {
        if (prev.length <= 1) return prev;
        return prev.filter((item) => item !== id);
      } else {
        return [...prev, id];
      }
    });
  };

  // Compile full list of items in the combo offer
  const allComboItems = useMemo(() => {
    const list: any[] = [
      {
        id: product.id,
        title: product.title,
        price: Number(selectedVariant?.price || product.salePrice || product.regularPrice || product.price || 0),
        regularPrice: Number(product.compareAtPrice || product.regularPrice || product.price || 0),
        image: product.images?.[0]?.url || initialImage,
        sku: selectedVariant?.sku || product.sku,
        slug: product.slug,
        isMain: true,
      },
    ];

    if (comboData?.bundledProducts) {
      comboData.bundledProducts.forEach((bp: any) => {
        list.push({
          id: bp.id,
          title: bp.title,
          price: Number(bp.salePrice || bp.price || bp.regularPrice || 0),
          regularPrice: Number(bp.compareAtPrice || bp.regularPrice || bp.price || 0),
          image: bp.images?.[0]?.url || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=600&q=80",
          sku: bp.sku,
          slug: bp.slug,
          isMain: false,
        });
      });
    }

    return list;
  }, [product, selectedVariant, comboData, initialImage]);

  const comboDiscountPercent = comboData?.discountPercent || 10;
  const isBundleDiscountEligible = selectedComboIds.length >= 2;

  const rawComboTotal = useMemo(() => {
    return allComboItems
      .filter((item) => selectedComboIds.includes(item.id))
      .reduce((sum, item) => sum + item.price, 0);
  }, [allComboItems, selectedComboIds]);

  const discountedComboTotal = useMemo(() => {
    if (!isBundleDiscountEligible) return rawComboTotal;
    const discount = Math.round(rawComboTotal * (comboDiscountPercent / 100));
    return rawComboTotal - discount;
  }, [rawComboTotal, isBundleDiscountEligible, comboDiscountPercent]);

  const comboSavings = rawComboTotal - discountedComboTotal;

  const handleAddComboToCart = () => {
    const itemsToAdd = allComboItems.filter((item) => selectedComboIds.includes(item.id));
    if (itemsToAdd.length === 0) return;

    itemsToAdd.forEach((item) => {
      const finalItemPrice = isBundleDiscountEligible
        ? Math.round(item.price * (1 - comboDiscountPercent / 100))
        : item.price;

      addToCart(
        {
          id: item.id,
          productId: item.id,
          title: item.title,
          price: finalItemPrice,
          sku: item.sku,
          image: item.image,
        },
        1
      );
    });

    setComboAdded(true);
    setTimeout(() => setComboAdded(false), 2500);
  };

  const currentPrice = selectedVariant
    ? selectedVariant.price
    : product.salePrice || product.regularPrice;

  const currentSku = selectedVariant ? selectedVariant.sku : product.sku;
  const currentStock = selectedVariant
    ? selectedVariant.stockQuantity
    : product.stockQuantity;
  const isOutOfStock = Number(currentStock ?? 0) <= 0;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    addToCart(
      {
        id: selectedVariant ? selectedVariant.id : product.id,
        productId: product.id,
        variantId: selectedVariant ? selectedVariant.id : null,
        title: product.title,
        variantTitle: selectedVariant ? selectedVariant.title : null,
        price: currentPrice,
        sku: currentSku,
        image: selectedImg,
      },
      qty
    );

    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  const handleBuyNow = () => {
    if (isOutOfStock) return;
    handleAddToCart();
    router.push("/checkout");
  };

  // Helper for YouTube/Vimeo embed URL
  const getEmbedVideoUrl = (url: string) => {
    if (!url) return null;
    const ytMatch = url.match(
      /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
    );
    if (ytMatch && ytMatch[1]) {
      return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1&rel=0`;
    }
    const vimeoMatch = url.match(
      /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/[^\/]*\/videos\/|album\/(?:\d+\/)?video\/|video\/|)(\d+)/
    );
    if (vimeoMatch && vimeoMatch[1]) {
      return `https://player.vimeo.com/video/${vimeoMatch[1]}?autoplay=1`;
    }
    return null;
  };

  const embedUrl = product.videoUrl ? getEmbedVideoUrl(product.videoUrl) : null;

  // Review statistics
  const reviewsList = product.reviews || [];
  const reviewCount = reviewsList.length;
  const avgRating =
    reviewCount > 0
      ? (reviewsList.reduce((s: number, r: any) => s + r.rating, 0) / reviewCount).toFixed(1)
      : "5.0";

  // WhatsApp Concierge message
  const handleWhatsAppInquiry = () => {
    const text = encodeURIComponent(
      `Hello Aithrithi Boutique, I would like to inquire about the piece "${product.title}" (SKU: ${currentSku || "N/A"}) priced at Rs. ${currentPrice.toLocaleString("en-IN")}. Is custom sizing or tailoring available?`
    );
    window.open(`https://wa.me/919447000000?text=${text}`, "_blank");
  };

  return (
    <div className="space-y-12 sm:space-y-16 font-sans">
      {/* Breadcrumb Navigation (Vedhika Style) */}
      <nav className="flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-stone-400 border-b border-[#F0F0F0] pb-4">
        <Link href="/" className="hover:text-black transition-colors">
          Home
        </Link>
        <span>/</span>
        <Link
          href={`/shop?category=${encodeURIComponent(product.category?.slug || "")}`}
          className="hover:text-black transition-colors"
        >
          {product.category?.name || "Catalog"}
        </Link>
        <span>/</span>
        <span className="text-black font-semibold truncate max-w-[200px] sm:max-w-none">
          {product.title}
        </span>
      </nav>

      {/* Main Grid: Gallery (Left) + Boutique Purchase Details (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
        {/* =========================================================
            LEFT COLUMN: LUXURY 3:4 PORTRAIT GALLERY (Vedhika Style)
            ========================================================= */}
        <div className="lg:col-span-7 flex flex-col-reverse md:flex-row gap-3 sm:gap-4 items-start">
          {/* Vertical Thumbnail Strip (Left side on desktop, bottom scroll on mobile) */}
          <div className="w-full md:w-20 lg:w-24 flex-shrink-0 flex md:flex-col gap-2.5 overflow-x-auto md:overflow-y-auto md:max-h-[700px] no-scrollbar py-1 pr-1">
            {product.images?.map((img: any, idx: number) => {
              const isActive = activeMediaType === "image" && selectedImg === img.url;
              return (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => {
                    setSelectedImg(img.url);
                    setActiveMediaType("image");
                  }}
                  className={`w-16 sm:w-20 md:w-full aspect-[3/4] overflow-hidden border transition-all flex-shrink-0 relative group bg-stone-50 cursor-pointer ${
                    isActive
                      ? "border-black ring-1 ring-black"
                      : "border-stone-200 hover:border-black/50 opacity-75 hover:opacity-100"
                  }`}
                  title={img.altText || `View picture ${idx + 1}`}
                >
                  <img
                    src={img.url}
                    alt={img.altText || ""}
                    className="w-full h-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                </button>
              );
            })}

            {/* Video Demonstration Thumbnail */}
            {product.videoUrl && (
              <button
                type="button"
                onClick={() => setActiveMediaType("video")}
                className={`w-16 sm:w-20 md:w-full aspect-[3/4] overflow-hidden border transition-all flex-shrink-0 relative group bg-black flex flex-col items-center justify-center text-white cursor-pointer ${
                  activeMediaType === "video"
                    ? "border-[#DEB660] ring-1 ring-[#DEB660]"
                    : "border-stone-800 opacity-80 hover:opacity-100"
                }`}
                title={product.videoTitle || "Play Video"}
              >
                {product.images?.[0]?.url && (
                  <img
                    src={product.images[0].url}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:scale-105 transition-transform"
                  />
                )}
                <div className="relative z-10 w-8 h-8 rounded-full bg-white text-black flex items-center justify-center shadow-md">
                  <Play className="w-3.5 h-3.5 fill-black ml-0.5" />
                </div>
                <span className="relative z-10 text-[9px] font-bold uppercase tracking-wider text-[#DEB660] mt-1.5">
                  Video
                </span>
              </button>
            )}
          </div>

          {/* Main Active Portrait Viewport (3:4 ratio for authentic fashion couture) */}
          <div className="flex-1 w-full aspect-[3/4] bg-stone-100 border border-[#EDEDED] overflow-hidden shadow-xs relative flex items-center justify-center">
            {activeMediaType === "video" && product.videoUrl ? (
              embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={product.videoTitle || product.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={product.videoUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="w-full h-full object-contain bg-black"
                />
              )
            ) : (
              <img
                src={selectedImg}
                alt={product.title}
                className="w-full h-full object-cover object-top transition-transform duration-500"
              />
            )}

            {/* Video Active Label */}
            {activeMediaType === "video" && product.videoTitle && (
              <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-xs px-3 py-1 text-[11px] font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Film className="w-3.5 h-3.5 text-[#DEB660]" />
                <span>{product.videoTitle}</span>
              </div>
            )}
          </div>
        </div>

        {/* =========================================================
            RIGHT COLUMN: BOUTIQUE PRODUCT DETAILS (Vedhika Style)
            ========================================================= */}
        <div className="lg:col-span-5 space-y-6">
          {/* Collection Tag & Title */}
          <div className="space-y-2 border-b border-[#F0F0F0] pb-4">
            {product.category && (
              <span className="text-[11px] font-sans font-bold uppercase tracking-[0.2em] text-[#DEB660] block">
                {product.category.name}
              </span>
            )}

            <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#222222] tracking-tight leading-snug">
              {product.title}
            </h1>

            {/* SKU and Review Link */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5 text-xs">
              <span className="text-stone-400 font-mono">SKU: {currentSku}</span>
              {allowReviews && (
                <>
                  <span className="text-stone-300">•</span>
                  <a
                    href="#product-reviews"
                    className="inline-flex items-center gap-1.5 font-sans font-medium text-stone-700 hover:text-black transition-colors"
                  >
                    <div className="flex items-center gap-0.5">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <Star
                          key={s}
                          className={`w-3.5 h-3.5 ${
                            s <= Math.round(Number(avgRating))
                              ? "fill-[#DEB660] text-[#DEB660]"
                              : "text-stone-300"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="font-bold text-black">{avgRating}</span>
                    <span className="text-stone-500 underline decoration-stone-300">
                      ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
                    </span>
                  </a>
                </>
              )}
            </div>
          </div>

          {/* Pricing & Shipping Notice (Vedhika Format: Rs. XX,XXX.00) */}
          <div className="space-y-1.5 border-b border-[#F0F0F0] pb-5">
            <div className="flex items-baseline gap-3">
              <span className="text-2xl sm:text-3xl font-sans font-bold text-[#222222] tracking-tight">
                Rs. {Number(currentPrice).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              {product.salePrice && product.regularPrice > product.salePrice && (
                <span className="text-sm text-stone-400 line-through">
                  Rs. {Number(product.regularPrice).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              )}
            </div>
            <p className="text-xs text-stone-500 font-sans tracking-wide">
              Shipping calculated at checkout.
            </p>
          </div>

          {/* Size Selector with Size Chart Link (Vedhika Style) */}
          {availableSizes.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#222222]">
                  Size: <span className="font-extrabold text-black">{selectedSize || "Select"}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsSizeChartOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs text-[#222222] hover:text-[#DEB660] underline underline-offset-4 tracking-wider cursor-pointer"
                >
                  <Ruler className="w-3.5 h-3.5 text-[#DEB660]" />
                  <span>Size Chart</span>
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                {availableSizes.map((sz) => {
                  const isSelected = selectedSize === sz;
                  const matchingVariants = parsedVariants.filter((v: any) => v.size === sz);
                  const totalStockForSize = matchingVariants.reduce(
                    (sum: number, v: any) => sum + (Number(v.stockQuantity) || 0),
                    0
                  );
                  const isSizeSoldOut = totalStockForSize <= 0;

                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSelectedSize(sz)}
                      className={`min-w-[48px] px-3.5 py-2.5 text-xs font-sans font-bold uppercase tracking-wider rounded-none border transition-all cursor-pointer ${
                        isSelected
                          ? "bg-black text-white border-black shadow-xs ring-1 ring-black"
                          : isSizeSoldOut
                          ? "bg-stone-50 text-stone-400 border-stone-200 line-through opacity-60"
                          : "bg-white text-[#222222] border-stone-300 hover:border-black"
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Colour Selector */}
          {availableColors.length > 0 && (
            <div className="space-y-2.5 pt-1">
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#222222] block">
                Colour: <span className="font-extrabold text-black">{selectedColor || "Select"}</span>
              </span>
              <div className="flex flex-wrap gap-2.5">
                {availableColors.map((col) => {
                  const isSelected = selectedColor === col.name;
                  return (
                    <button
                      key={col.name}
                      type="button"
                      onClick={() => setSelectedColor(col.name)}
                      className={`flex items-center gap-2 px-3 py-1.5 rounded-none border text-xs font-sans font-semibold transition-all cursor-pointer ${
                        isSelected
                          ? "border-black bg-stone-50 text-black shadow-xs ring-1 ring-black font-bold"
                          : "border-stone-300 bg-white text-stone-700 hover:border-black"
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-black/20 shrink-0"
                        style={{ backgroundColor: col.hex }}
                      />
                      <span>{col.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stock Dispatch Notice */}
          <div className="text-xs pt-1">
            {!isOutOfStock ? (
              <span className="text-emerald-800 font-medium flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 animate-pulse shrink-0" />
                <span>
                  In Stock — Ready to dispatch in 24 to 48 hours
                  {selectedSize ? ` (${selectedSize})` : ""}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-none text-xs font-bold uppercase tracking-wider bg-rose-50 text-rose-700 border border-rose-200">
                <span className="w-2 h-2 rounded-full bg-rose-600" />
                Sold Out {selectedSize ? `in ${selectedSize}` : ""}
              </span>
            )}
          </div>

          {/* Quantity Stepper & Add to Cart / Buy Now (Vedhika Buttons) */}
          <div className="space-y-3 pt-2">
            {/* Quantity Stepper */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500 block">
                Quantity
              </label>
              <div
                className={`inline-flex items-center border border-stone-300 bg-white rounded-none ${
                  isOutOfStock ? "opacity-40 pointer-events-none" : ""
                }`}
              >
                <button
                  type="button"
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  className="w-10 h-10 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold transition-colors cursor-pointer"
                  aria-label="Decrease quantity"
                >
                  -
                </button>
                <span className="w-12 h-10 flex items-center justify-center font-sans font-bold text-xs text-black border-x border-stone-200">
                  {qty}
                </span>
                <button
                  type="button"
                  onClick={() => setQty(qty + 1)}
                  className="w-10 h-10 flex items-center justify-center text-stone-600 hover:bg-stone-100 font-bold transition-colors cursor-pointer"
                  aria-label="Increase quantity"
                >
                  +
                </button>
              </div>
            </div>

            {/* ADD TO CART & WISHLIST */}
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isOutOfStock}
                onClick={handleAddToCart}
                className={`flex-1 py-3.5 sm:py-4 px-6 rounded-none font-sans font-bold text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 transition-all shadow-md active:scale-98 ${
                  isOutOfStock
                    ? "bg-stone-200 text-stone-400 cursor-not-allowed border border-stone-300"
                    : added
                    ? "bg-emerald-700 text-white"
                    : "bg-[#222222] hover:bg-[#DEB660] text-white hover:text-black cursor-pointer"
                }`}
              >
                {isOutOfStock ? (
                  <span>Sold Out</span>
                ) : added ? (
                  <>
                    <Check className="w-4 h-4" /> Added to Cart
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" /> Add to Cart
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product)}
                className={`w-12 h-12 sm:w-13 sm:h-13 rounded-none border flex items-center justify-center transition-all cursor-pointer ${
                  isSaved
                    ? "bg-rose-50 border-rose-300 text-rose-600"
                    : "border-stone-300 bg-white hover:border-black text-stone-700"
                }`}
                title={isSaved ? "Saved in Wishlist" : "Save to Wishlist"}
                aria-label="Wishlist"
              >
                <Heart className={`w-5 h-5 ${isSaved ? "fill-rose-500 text-rose-500" : ""}`} />
              </button>
            </div>

            {/* BUY IT NOW (Vedhika Gold Luxury Button) */}
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleBuyNow}
              className={`w-full py-3.5 sm:py-4 rounded-none font-sans font-bold text-xs uppercase tracking-[0.18em] transition-all shadow-md active:scale-98 cursor-pointer ${
                isOutOfStock
                  ? "bg-stone-100 text-stone-400 border border-stone-200 cursor-not-allowed"
                  : "bg-[#DEB660] hover:bg-[#c99f48] text-black"
              }`}
            >
              {isOutOfStock ? "Product Currently Unavailable" : "Buy It Now"}
            </button>

            {/* Direct WhatsApp Concierge Inquiry Button */}
            <button
              type="button"
              onClick={handleWhatsAppInquiry}
              className="w-full py-2.5 rounded-none border border-stone-300 bg-white hover:bg-stone-50 text-[#222222] font-sans font-medium text-xs tracking-wider flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <MessageCircle className="w-4 h-4 text-emerald-600" />
              <span>Inquire about this piece on WhatsApp</span>
            </button>
          </div>

          {/* Assurances Strip */}
          <div className="grid grid-cols-2 gap-3 pt-5 border-t border-[#F0F0F0] text-[11px] text-stone-600">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#DEB660]" />
              <span>Express Dispatch Across India</span>
            </div>
            <div className="flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#DEB660]" />
              <span>7-Day Boutique Exchange</span>
            </div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#DEB660]" />
              <span>100% Handloom & Authenticity</span>
            </div>
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-[#DEB660]" />
              <span>Secure Encrypted Checkout</span>
            </div>
          </div>

          {/* =========================================================
              COLLAPSIBLE ACCORDIONS (Vedhika Luxury Product Spec Drawer)
              ========================================================= */}
          <div className="divide-y divide-[#F0F0F0] border-y border-[#F0F0F0] pt-2">
            {/* 1. Product Details & Fabric */}
            <div>
              <button
                type="button"
                onClick={() => toggleAccordion("details")}
                className="w-full py-4 flex items-center justify-between text-left text-xs font-bold uppercase tracking-[0.14em] text-[#222222] hover:text-[#DEB660] transition-colors cursor-pointer"
              >
                <span>Product Details & Specifications</span>
                {openAccordions.details ? (
                  <ChevronUp className="w-4 h-4 text-stone-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-500" />
                )}
              </button>
              {openAccordions.details && (
                <div className="pb-4 text-xs text-stone-600 leading-relaxed space-y-2.5">
                  <p className="whitespace-pre-line">{product.description}</p>
                  {product.shortDescription && (
                    <p className="text-stone-500 italic">{product.shortDescription}</p>
                  )}
                </div>
              )}
            </div>

            {/* 2. Fabric & Care Instructions */}
            <div>
              <button
                type="button"
                onClick={() => toggleAccordion("care")}
                className="w-full py-4 flex items-center justify-between text-left text-xs font-bold uppercase tracking-[0.14em] text-[#222222] hover:text-[#DEB660] transition-colors cursor-pointer"
              >
                <span>Fabric & Care Instructions</span>
                {openAccordions.care ? (
                  <ChevronUp className="w-4 h-4 text-stone-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-500" />
                )}
              </button>
              {openAccordions.care && (
                <div className="pb-4 text-xs text-stone-600 leading-relaxed space-y-2">
                  <ul className="list-disc list-inside space-y-1">
                    <li>Dry clean only recommended for pure handlooms & silks.</li>
                    <li>Store wrapped in clean white muslin cloth.</li>
                    <li>Avoid direct perfume sprays on gold zari borders.</li>
                    <li>Iron on low heat with protective cloth on the reverse side.</li>
                  </ul>
                </div>
              )}
            </div>

            {/* 3. Shipping & Delivery */}
            <div>
              <button
                type="button"
                onClick={() => toggleAccordion("shipping")}
                className="w-full py-4 flex items-center justify-between text-left text-xs font-bold uppercase tracking-[0.14em] text-[#222222] hover:text-[#DEB660] transition-colors cursor-pointer"
              >
                <span>Shipping & Express Dispatch</span>
                {openAccordions.shipping ? (
                  <ChevronUp className="w-4 h-4 text-stone-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-500" />
                )}
              </button>
              {openAccordions.shipping && (
                <div className="pb-4 text-xs text-stone-600 leading-relaxed space-y-2">
                  <p>
                    All ready-to-ship orders are dispatched within 24-48 business hours from our Kerala atelier.
                  </p>
                  <p>
                    Domestic delivery takes 3-5 business days via premium air courier. Live tracking link is sent via WhatsApp and SMS immediately upon dispatch.
                  </p>
                </div>
              )}
            </div>

            {/* 4. Exchange & Returns Policy */}
            <div>
              <button
                type="button"
                onClick={() => toggleAccordion("returns")}
                className="w-full py-4 flex items-center justify-between text-left text-xs font-bold uppercase tracking-[0.14em] text-[#222222] hover:text-[#DEB660] transition-colors cursor-pointer"
              >
                <span>Boutique Exchange & Return Policy</span>
                {openAccordions.returns ? (
                  <ChevronUp className="w-4 h-4 text-stone-500" />
                ) : (
                  <ChevronDown className="w-4 h-4 text-stone-500" />
                )}
              </button>
              {openAccordions.returns && (
                <div className="pb-4 text-xs text-stone-600 leading-relaxed space-y-2">
                  <p>
                    We want you to love your designer ensemble. We offer hassle-free size and design exchanges within 7 days of delivery.
                  </p>
                  <p>
                    Item must be unworn with all original tags attached. Reach out to our concierge on WhatsApp to arrange quick doorstep pickup.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================
          FREQUENTLY BOUGHT TOGETHER / COMBO DEAL (Vedhika Luxury Bundle)
          ===================================================== */}
      {comboData && comboData.bundledProducts && comboData.bundledProducts.length > 0 && (
        <section className="border-t border-[#EDEDED] pt-12 sm:pt-16">
          <div className="bg-[#FAF8F5] border border-[#E8E4DF] p-6 sm:p-8 md:p-10">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8E4DF] pb-5 mb-6 sm:mb-8">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-[#222222] text-[#DEB660] flex items-center justify-center shrink-0">
                  <PackagePlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg sm:text-2xl font-semibold tracking-tight text-[#222222]">
                    {comboData.comboTitle || "Frequently Bought Together · Luxury Ensemble"}
                  </h3>
                  <p className="text-xs text-stone-500 font-sans mt-0.5">
                    Pair these complementary handcrafts and unlock an instant {comboDiscountPercent}% styling privilege.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#222222] text-[#DEB660] text-xs font-bold uppercase tracking-[0.14em]">
                <Zap className="w-3.5 h-3.5 fill-[#DEB660]" />
                <span>SAVE {comboDiscountPercent}% BUNDLE OFFER</span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              {/* Left Column: Visual Stacking Carousel / Product Thumbnails (lg:col-span-7) */}
              <div className="lg:col-span-7">
                <div className="flex items-center gap-3 sm:gap-4 overflow-x-auto pb-4 no-scrollbar">
                  {allComboItems.map((item, idx) => {
                    const isSelected = selectedComboIds.includes(item.id);
                    return (
                      <div key={item.id} className="flex items-center gap-3 sm:gap-4 shrink-0">
                        {idx > 0 && (
                          <div className="w-7 h-7 rounded-full bg-white border border-[#E0DCD6] flex items-center justify-center text-stone-500 shadow-xs">
                            <Plus className="w-4 h-4" />
                          </div>
                        )}
                        <div
                          className={`relative w-28 sm:w-36 bg-white border transition-all duration-300 p-2 cursor-pointer ${
                            isSelected
                              ? "border-[#222222] shadow-sm ring-1 ring-[#222222]"
                              : "border-[#E0DCD6] opacity-60 hover:opacity-100"
                          }`}
                          onClick={() => toggleComboProduct(item.id)}
                        >
                          <div className="relative aspect-[2/3] overflow-hidden bg-stone-100 mb-2">
                            <img
                              src={item.image}
                              alt={item.title}
                              className="w-full h-full object-cover"
                            />
                            {item.isMain && (
                              <span className="absolute top-1 left-1 bg-[#222222] text-[#DEB660] text-[8px] font-bold uppercase px-1.5 py-0.5 tracking-wider">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-medium text-[#222222] line-clamp-2 leading-tight">
                            {item.title}
                          </p>
                          <p className="text-xs font-bold text-[#222222] mt-1">
                            Rs. {item.price.toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Checkbox itemized list */}
                <div className="space-y-3 mt-4 pt-4 border-t border-[#E8E4DF]">
                  {allComboItems.map((item) => {
                    const isSelected = selectedComboIds.includes(item.id);
                    return (
                      <label
                        key={item.id}
                        className="flex items-center gap-3 text-xs text-[#222222] cursor-pointer group"
                      >
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleComboProduct(item.id)}
                          className="w-4 h-4 accent-[#222222] rounded-none border-[#D0CCC6] cursor-pointer"
                        />
                        <span className="group-hover:text-[#DEB660] transition-colors leading-relaxed">
                          {item.isMain ? (
                            <strong className="font-semibold text-black">This item: </strong>
                          ) : null}
                          {item.title} —{" "}
                          <strong className="font-semibold">
                            Rs. {item.price.toLocaleString("en-IN")}.00
                          </strong>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Right Column: Pricing Summary & CTA Box (lg:col-span-5) */}
              <div className="lg:col-span-5 bg-white border border-[#E0DCD6] p-6 sm:p-7 shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-stone-500 mb-1">
                  Combo Price Summary
                </p>
                <div className="flex items-baseline gap-3 mb-2">
                  <span className="text-2xl sm:text-3xl font-bold font-sans text-[#222222]">
                    Rs. {discountedComboTotal.toLocaleString("en-IN")}.00
                  </span>
                  {isBundleDiscountEligible && comboSavings > 0 && (
                    <span className="text-sm sm:text-base text-stone-400 line-through font-sans">
                      Rs. {rawComboTotal.toLocaleString("en-IN")}.00
                    </span>
                  )}
                </div>

                {isBundleDiscountEligible && comboSavings > 0 ? (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-emerald-50 text-emerald-800 text-[11px] font-bold uppercase tracking-wider mb-5 border border-emerald-200">
                    <Check className="w-3.5 h-3.5" />
                    You save Rs. {comboSavings.toLocaleString("en-IN")}.00 ({comboDiscountPercent}% OFF)
                  </div>
                ) : (
                  <p className="text-xs text-stone-500 mb-5">
                    Select 2 or more pieces to activate your {comboDiscountPercent}% ensemble discount.
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleAddComboToCart}
                  disabled={selectedComboIds.length === 0}
                  className={`w-full py-3.5 px-6 rounded-none font-sans font-bold text-xs uppercase tracking-[0.16em] transition-all duration-300 flex items-center justify-center shadow-sm active:scale-98 ${
                    comboAdded
                      ? "bg-emerald-700 text-white"
                      : "bg-[#222222] hover:bg-[#DEB660] text-white hover:text-black cursor-pointer"
                  }`}
                >
                  {comboAdded ? (
                    <span className="flex items-center gap-2">
                      <Check className="w-4 h-4" />
                      Ensemble Added to Bag!
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4" />
                      Add Selected ({selectedComboIds.length}) to Bag
                    </span>
                  )}
                </button>

                <p className="text-[10px] text-center text-stone-400 uppercase tracking-widest mt-3">
                  All items packaged in premium Aithrithi boutique boxes
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* =====================================================
          SIMILAR PRODUCTS / YOU MAY ALSO LIKE (Vedhika Atelier Grid)
          ===================================================== */}
      {similarProducts && similarProducts.length > 0 && (
        <section className="border-t border-[#EDEDED] pt-12 sm:pt-16">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-10">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#DEB660] mb-1">
                Handpicked Pairings
              </p>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-serif font-bold tracking-tight text-[#222222]">
                Similar Handcrafted Creations
              </h2>
              <p className="text-xs text-stone-500 font-sans mt-1">
                Complementary drapes and silhouettes inspired by this artisanal ensemble.
              </p>
            </div>
            <Link
              href="/shop"
              className="mt-4 sm:mt-0 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-[#222222] hover:text-[#DEB660] transition-colors"
            >
              <span>Explore Full Catalog</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-6">
            {similarProducts.slice(0, 4).map((simProduct: any) => (
              <ProductCard key={simProduct.id} product={simProduct} />
            ))}
          </div>
        </section>
      )}

      {/* Verified Customer Reviews Section */}
      {allowReviews && (
        <div id="product-reviews" className="border-t border-[#F0F0F0] pt-12">
          <ProductReviews
            productId={product.id}
            productTitle={product.title}
            initialReviews={reviewsList}
          />
        </div>
      )}

      {/* SIZE CHART MODAL (Vedhika Standard Measurements) */}
      {isSizeChartOpen && (
        <div className="fixed inset-0 z-[100010] flex items-center justify-center p-4">
          <div
            onClick={() => setIsSizeChartOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs animate-in fade-in"
            aria-hidden="true"
          />
          <div className="relative bg-white max-w-lg w-full p-6 shadow-2xl z-10 animate-in zoom-in-95 duration-200 font-sans border border-[#EDEDED]">
            <div className="flex items-center justify-between border-b border-[#F0F0F0] pb-3 mb-4">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#DEB660]" />
                <h3 className="font-bold text-sm uppercase tracking-[0.16em] text-[#222222]">
                  Standard Size Guide (Inches)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSizeChartOpen(false)}
                className="w-8 h-8 rounded-full border border-stone-200 flex items-center justify-center hover:bg-stone-100 transition-colors"
                aria-label="Close size chart"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF7F5] border-b border-stone-200 text-stone-700">
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider">Size</th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider">Bust</th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider">Waist</th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider">Hip</th>
                    <th className="py-2.5 px-3 font-bold uppercase tracking-wider">Length</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-800">
                  <tr>
                    <td className="py-2 px-3 font-bold">XS</td>
                    <td className="py-2 px-3">32"</td>
                    <td className="py-2 px-3">26"</td>
                    <td className="py-2 px-3">36"</td>
                    <td className="py-2 px-3">44"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold">S</td>
                    <td className="py-2 px-3">34"</td>
                    <td className="py-2 px-3">28"</td>
                    <td className="py-2 px-3">38"</td>
                    <td className="py-2 px-3">45"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold">M</td>
                    <td className="py-2 px-3">36"</td>
                    <td className="py-2 px-3">30"</td>
                    <td className="py-2 px-3">40"</td>
                    <td className="py-2 px-3">45"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold">L</td>
                    <td className="py-2 px-3">38"</td>
                    <td className="py-2 px-3">32"</td>
                    <td className="py-2 px-3">42"</td>
                    <td className="py-2 px-3">46"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold">XL</td>
                    <td className="py-2 px-3">40"</td>
                    <td className="py-2 px-3">34"</td>
                    <td className="py-2 px-3">44"</td>
                    <td className="py-2 px-3">46"</td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-bold">XXL</td>
                    <td className="py-2 px-3">42"</td>
                    <td className="py-2 px-3">36"</td>
                    <td className="py-2 px-3">46"</td>
                    <td className="py-2 px-3">47"</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-[11px] text-stone-500 mt-4 leading-relaxed">
              * Note: Saree lengths are standard 5.5 meters with 0.8 meter unstitched blouse piece. For tailored fit inquiries, connect with our master tailors directly via WhatsApp.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
