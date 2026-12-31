
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

export default function ShopCatalogue({ products, categories }) {
    const [activeCategory, setActiveCategory] = useState("all");

    const filteredProducts = useMemo(() => {
        if (activeCategory === "all") {
            return products;
        }

        return products.filter(
            (product) => product.category_id === activeCategory
        );
    }, [products, activeCategory]);

    function formatPrice(price, currency = "INR") {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(price);
    }

    return (
        <section className="px-5 pb-16 md:px-8">

            {/* Catalogue heading */}
            <div className="mb-7 flex items-end justify-between border-b border-neutral-200 pb-4">
                <div>
                    <p className="mb-2 text-[9px] font-semibold tracking-[0.25em] text-[#F414A8]">
                        PRINTWORKS COLLECTION
                    </p>

                    <h1 className="text-sm font-bold tracking-tight">
                        SHOP ALL
                    </h1>
                </div>

                <span className="text-[10px] font-medium text-neutral-500">
                    {filteredProducts.length} PRODUCTS
                </span>
            </div>

            {/* Category filters */}
            <nav
                aria-label="Product categories"
                className="mb-9 flex items-center gap-6 overflow-x-auto whitespace-nowrap pb-3 text-[10px] font-semibold"
            >
                <button
                    type="button"
                    onClick={() => setActiveCategory("all")}
                    aria-pressed={activeCategory === "all"}
                    className={`relative pb-2 transition-colors ${
                        activeCategory === "all"
                            ? "text-[#F414A8]"
                            : "text-neutral-400 hover:text-black"
                    }`}
                >
                    ALL

                    {activeCategory === "all" && (
                        <span className="absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />
                    )}
                </button>

                {categories.map((category) => {
                    const active = activeCategory === category.id;

                    return (
                        <button
                            key={category.id}
                            type="button"
                            onClick={() => setActiveCategory(category.id)}
                            aria-pressed={active}
                            className={`relative pb-2 transition-colors ${
                                active
                                    ? "text-[#F414A8]"
                                    : "text-neutral-400 hover:text-black"
                            }`}
                        >
                            {category.name.toUpperCase()}

                            {active && (
                                <span className="absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />
                            )}
                        </button>
                    );
                })}
            </nav>

            {/* Product grid */}
            {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 gap-x-3 gap-y-9 sm:grid-cols-3 lg:grid-cols-6 lg:gap-x-4 lg:gap-y-12">
                    {filteredProducts.map((product) => (
                        <Link
                            key={product.id}
                            href={`/products/${product.slug}`}
                            className="group block"
                        >
                            <div className="relative aspect-[3/4] overflow-hidden bg-neutral-100 transition-all duration-300 group-hover:shadow-[0_5px_20px_rgba(244,20,168,0.10)]">

                                {product.image_url ? (
                                    <img
                                        src={product.image_url}
                                        alt={product.name}
                                        loading="lazy"
                                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                    />
                                ) : (
                                    <div className="flex h-full items-center justify-center text-[10px] text-neutral-400">
                                        NO IMAGE
                                    </div>
                                )}

                                <div className="absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 bg-gradient-to-r from-[#F414A8] to-[#51D9DE] transition-transform duration-300 group-hover:scale-x-100" />
                            </div>

                            <div className="mt-3 flex flex-col gap-1">
                                <h2 className="text-[10px] font-semibold uppercase tracking-wide text-black">
                                    {product.name}
                                </h2>

                                <span className="text-[11px] font-semibold text-[#F414A8]">
                                    {formatPrice(
                                        product.price,
                                        product.currency || "INR"
                                    )}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            ) : (
                <div className="py-24 text-center">
                    <p className="text-xs font-medium text-neutral-400">
                        NO PRODUCTS AVAILABLE
                    </p>

                    <div className="mx-auto mt-4 h-[2px] w-16 bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />
                </div>
            )}
        </section>
    );
}
