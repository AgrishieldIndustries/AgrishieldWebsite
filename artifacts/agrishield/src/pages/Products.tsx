import { useState, useEffect } from "react";
import { Heart, Star, Search, X, Check, Building } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useLocation } from "wouter";
import { initializeDatabase, getProducts, Product } from "../lib/dbStore";

import { ALL_PRODUCTS, PRODUCT_DESCRIPTIONS, CATEGORIES } from "../data/products";
export { ALL_PRODUCTS, PRODUCT_DESCRIPTIONS, CATEGORIES };

function ProductDescription({ text }: { text: string }) {
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const hasFeatures = lines.some((line) => line.startsWith("•"));

  if (!hasFeatures) {
    return <>{text}</>;
  }

  return (
    <div className="space-y-3">
      {lines.map((line, index) => {
        if (/^(key features|product overview|effective sheet compatibility|recommended operations|handling & storage)/i.test(line) || line.endsWith(":-")) {
          return (
            <p key={index} className="text-[11.5px] font-bold uppercase tracking-wider text-gray-400 pt-0.5">
              {line.replace(/[:-]+$/, "")}
            </p>
          );
        }

        if (line.startsWith("•")) {
          const content = line.replace(/^•\s*/, "");
          const colonIdx = content.indexOf(": ");
          const dotIdx = content.indexOf(". ");
          const useColon = colonIdx > 0 && colonIdx < 55 && (dotIdx === -1 || colonIdx < dotIdx);
          const splitAt = useColon ? colonIdx : (dotIdx > 0 && dotIdx < 48 ? dotIdx : -1);
          const sep = useColon ? ": " : ". ";
          const title = splitAt > 0 ? content.slice(0, splitAt) : "";
          const body = title ? content.slice(splitAt + 2) : content;

          return (
            <div key={index} className="flex gap-2.5">
              <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" aria-hidden />
              <p>
                {title && <span className="font-semibold text-gray-800">{title}{sep}</span>}
                {body}
              </p>
            </div>
          );
        }

        return <p key={index}>{line}</p>;
      })}
    </div>
  );
}

function ProductCard({ 
  product, 
  index, 
  onSelect 
}: { 
  product: Product; 
  index: number; 
  onSelect: (product: Product) => void;
}) {
  const [liked, setLiked] = useState(false);
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.35, delay: (index % 4) * 0.06 }}
      className="group cursor-pointer bg-white border border-gray-100 hover:border-gray-200 rounded-[14px] p-3 shadow-sm hover:shadow-md transition-all duration-300"
      onClick={() => onSelect(product)}
      data-testid={`card-product-${product.id}`}
    >
      <div className="relative aspect-square rounded-[10px] overflow-hidden mb-3 bg-gray-50 flex items-center justify-center">
        <img
          src={product.img}
          alt={product.name}
          loading="lazy"
          decoding="async"
          className="max-h-[90%] max-w-[90%] object-contain group-hover:scale-105 transition-transform duration-500 rounded"
        />
        {product.badge && (
          <div className="absolute top-2 left-2 bg-[#1f7a3a] text-white rounded-full px-2 py-0.5 text-[9px] font-bold shadow-sm uppercase tracking-wide">
            Dealer Fav
          </div>
        )}
        <button
          className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-full bg-black/5 hover:bg-black/15 transition-colors"
          onClick={(e) => { e.preventDefault(); e.stopPropagation(); setLiked(!liked); }}
          data-testid={`btn-like-${product.id}`}
          aria-label="Save product"
        >
          <Heart
            className={`w-[14px] h-[14px] transition-colors ${liked ? "fill-primary text-primary" : "text-gray-400 drop-shadow-sm"}`}
            strokeWidth={2}
          />
        </button>
      </div>

      <div className="px-0.5">
        <div className="flex items-start justify-between gap-1.5 mb-0.5">
          <span className="text-[13px] font-extrabold text-gray-900 leading-tight line-clamp-2 tracking-tight h-9">{product.name}</span>
          <div className="flex items-center gap-0.5 shrink-0">
            <Star className="w-3 h-3 fill-gray-900 text-gray-900" />
            <span className="text-[12px] font-semibold text-gray-900">{product.rating}</span>
          </div>
        </div>
        <div className="text-[11.5px] text-gray-400 font-medium truncate mt-1">{product.type}</div>
        <div className="text-[11.5px] text-gray-500 font-medium mt-0.5">{product.sizes}</div>
        <div className="text-[12.5px] text-gray-900 mt-2 flex items-baseline justify-between">
          <span className="font-extrabold text-[13.5px]">{product.price}</span>
          <span className="text-[10px] text-gray-400 font-medium">per pack</span>
        </div>
      </div>
    </motion.div>
  );
}

export default function Products() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [location] = useLocation();

  useEffect(() => {
    initializeDatabase();
    const loaded = getProducts();
    setProductsList(loaded);

    // Parse category and product query parameters if present
    const params = new URLSearchParams(window.location.search);
    const categoryParam = params.get("category");
    if (categoryParam) {
      setActiveCategory(categoryParam);
    } else {
      setActiveCategory("All");
    }

    const productParam = params.get("product");
    if (productParam) {
      const targetId = Number(productParam);
      const found = loaded.find((p) => p.id === targetId);
      if (found) setSelectedProduct(found);
    }

    // Force page scroll reset to top of viewport
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location]);

  useEffect(() => {
    if (!selectedProduct) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedProduct(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedProduct]);

  const filtered = productsList.filter((p) => {
    const matchCat = activeCategory === "All" || p.category === activeCategory;
    const q = search.trim().toLowerCase();
    if (!q) return matchCat;
    const desc = (PRODUCT_DESCRIPTIONS[p.name] || "").toLowerCase();
    const matchSearch =
      p.name.toLowerCase().includes(q) ||
      p.type.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      desc.includes(q);
    return matchCat && matchSearch;
  });

  return (
    <div className="w-full bg-white min-h-screen relative">
      {/* Header */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 pt-10 pb-6">
        <h1 className="text-[28px] md:text-[36px] font-bold text-gray-900 mb-2">Our product catalogue</h1>
        <p className="text-[15px] text-gray-500 max-w-xl">
          Biostimulants, NPKs, chelated micronutrients, crop protection, and industrial chemicals engineered for Indian agriculture and industry.
        </p>
      </div>

      {/* Search + Category Strip */}
      <div className="border-b border-gray-100">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6">
          <div className="relative mb-4">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by product name or type..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full md:w-[400px] pl-10 pr-4 h-11 rounded-full border border-gray-200 text-[14px] bg-gray-50 outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/40 transition"
              data-testid="input-product-search"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-4 hide-scrollbar">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                data-testid={`btn-category-${cat.toLowerCase()}`}
                className={`shrink-0 px-5 py-2.5 text-[13px] font-medium rounded-full border transition-colors whitespace-nowrap ${
                  activeCategory === cat
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-200 text-gray-700 hover:border-gray-400"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <span className="text-[14px] text-gray-500">{filtered.length} products</span>
        </div>

        {filtered.length === 0 ? (
          <div className="py-24 text-center">
            <p className="text-gray-400 text-[15px] mb-4">No products match your search.</p>
            <button
              onClick={() => { setSearch(""); setActiveCategory("All"); }}
              className="text-[14px] font-semibold text-primary underline"
              data-testid="btn-clear-filters"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-6">
            {filtered.map((product, i) => (
              <ProductCard 
                key={product.id} 
                product={product} 
                index={i} 
                onSelect={(p) => setSelectedProduct(p)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal Overlay */}
      <AnimatePresence>
        {selectedProduct && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedProduct(null)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />

            {/* Modal Box */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.45, bounce: 0.12 }}
              className="relative bg-white rounded-2xl md:rounded-[24px] max-w-3xl w-full overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[85vh] md:max-h-[90vh] z-10"
            >
              {/* Close Button */}
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-gray-100/80 hover:bg-gray-200 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors z-20"
                aria-label="Close details"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Left Column: Image */}
              <div className="w-full md:w-1/2 h-48 md:h-auto bg-gray-50 flex items-center justify-center p-6 border-b md:border-b-0 md:border-r border-gray-100 shrink-0">
                <img
                  src={selectedProduct.img}
                  alt={selectedProduct.name}
                  className="max-h-full md:max-h-[360px] w-auto object-contain rounded-lg drop-shadow-md"
                />
              </div>

              {/* Right Column: Details */}
              <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto">
                <div className="space-y-4">
                  {/* Category Badges */}
                  <div className="flex flex-wrap gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-primary/10 text-primary px-3 py-1 rounded-full">
                      {selectedProduct.category}
                    </span>
                    {selectedProduct.badge && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-700 border border-amber-200 px-3 py-1 rounded-full">
                        Dealer Favorite
                      </span>
                    )}
                  </div>

                  {/* Product Title */}
                  <div>
                    <h2 className="text-[20px] md:text-[24px] font-extrabold text-gray-900 leading-tight tracking-tight">
                      {selectedProduct.name}
                    </h2>
                    <p className="text-[13.5px] text-gray-500 font-medium mt-1 leading-snug">
                      {selectedProduct.type}
                    </p>
                  </div>

                  {/* Product Description */}
                  <div className="text-[13px] text-gray-600 leading-relaxed border-t border-b border-gray-100/80 py-3.5">
                    <ProductDescription
                      text={
                        PRODUCT_DESCRIPTIONS[selectedProduct.name] ||
                        `${selectedProduct.name} is a high-grade product engineered by Agrishield Industries. Specially designed to optimize crop growth, protect plants from diseases and environmental stress, and improve harvest yield.`
                      }
                    />
                  </div>

                  {/* Agronomy Recommendations */}
                  {(selectedProduct.dosage || selectedProduct.method || selectedProduct.composition) && (
                    <div className="space-y-2">
                      <h3 className="text-[11.5px] font-bold uppercase tracking-wider text-gray-400">
                        Agronomy Recommendations
                      </h3>
                      <div className="bg-gray-50 rounded-xl border border-gray-100 p-3.5 space-y-2 text-[12.5px] leading-relaxed">
                        {selectedProduct.composition && (
                          <div>
                            <span className="font-extrabold text-gray-700">Composition: </span>
                            <span className="text-gray-600">{selectedProduct.composition}</span>
                          </div>
                        )}
                        {selectedProduct.dosage && (
                          <div>
                            <span className="font-extrabold text-gray-700">Dosage: </span>
                            <span className="text-gray-600">{selectedProduct.dosage}</span>
                          </div>
                        )}
                        {selectedProduct.method && (
                          <div>
                            <span className="font-extrabold text-gray-700">Method: </span>
                            <span className="text-gray-600">{selectedProduct.method}</span>
                          </div>
                        )}
                        {selectedProduct.crops && selectedProduct.crops.length > 0 && (
                          <div>
                            <span className="font-extrabold text-gray-700">Supported Crops: </span>
                            <span className="text-gray-600">{selectedProduct.crops.join(", ")}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Packings List */}
                  {selectedProduct.packings && selectedProduct.packings.length > 0 && (
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                        Available Packings &amp; MRP
                      </h3>
                      <div className="bg-gray-50 rounded-xl border border-gray-100 overflow-hidden divide-y divide-gray-200/60">
                        {selectedProduct.packings.map((pkg, idx) => (
                          <div key={idx} className="flex items-center justify-between px-4 py-2.5 text-[13px]">
                            <span className="font-semibold text-gray-700">{pkg.size}</span>
                            <span className="font-extrabold text-gray-900">{pkg.price}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                </div>

                {/* Footer/CTA */}
                <div className="pt-5 border-t border-gray-100 mt-6 flex flex-col gap-2.5">
                  <Link
                    href="/contact"
                    onClick={() => setSelectedProduct(null)}
                    className="w-full bg-primary hover:bg-primary/90 text-white text-[13.5px] font-bold py-3 px-4 rounded-full transition-all text-center flex items-center justify-center gap-2"
                  >
                    <Building className="w-4 h-4" /> Enquire for Products
                  </Link>
                  <p className="text-[10px] text-gray-400 text-center">
                    Customer Care: +91 9021342901 · Pune, MH
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
