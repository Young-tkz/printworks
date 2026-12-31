
"use client";

import { useState } from "react";
import Link from "next/link";
import { useCart } from "@/app/components/CartProvider";

const SIZES = ["S", "M", "L", "XL", "XXL"];

export default function ProductDetail({ product, images }) {
    const { addItem } = useCart();

    const [selectedSize, setSelectedSize] = useState("");
    const [quantity, setQuantity] = useState(1);
    const [added, setAdded] = useState(false);
    const [activeImage, setActiveImage] = useState(0);

    const stock = Math.max(0, Number(product.stock ?? 0));
    const outOfStock = stock <= 0;

    const currency = product.currency || "INR";

    const formattedPrice = new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
    }).format(Number(product.price));

    function handleAddToCart() {
        if (!selectedSize || outOfStock) return;

        const result = addItem(product, selectedSize, quantity);

        if (!result.success) {
            setAdded(false);
            return;
        }

        setAdded(true);
        window.setTimeout(() => setAdded(false), 2500);
    }

    return (
        <section className="px-5 pb-20 pt-5 md:px-8">

            {/* Breadcrumb */}
            <div className="mb-8 flex items-center gap-2 text-[10px]">
                <Link
                    href="/shop"
                    className="text-neutral-400 transition-colors hover:text-[#F414A8]"
                >
                    SHOP
                </Link>

                <span className="text-[#51D9DE]">/</span>

                <span className="font-medium text-black">
                    {product.name.toUpperCase()}
                </span>
            </div>

            <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:gap-16">

                {/* Product gallery */}
                <div>
                    {images.length > 0 ? (
                        <>
                            <div className="overflow-hidden bg-neutral-100">
                                <img
                                    src={images[activeImage]?.image_url}
                                    alt={
                                        images[activeImage]?.alt_text ||
                                        product.name
                                    }
                                    className="aspect-[3/4] w-full object-cover"
                                    fetchPriority="high"
                                />
                            </div>

                            {images.length > 1 && (
                                <div className="mt-3 grid grid-cols-5 gap-2">
                                    {images.map((image, index) => (
                                        <button
                                            key={`${image.image_url}-${index}`}
                                            type="button"
                                            onClick={() => setActiveImage(index)}
                                            aria-label={`View product image ${index + 1}`}
                                            aria-pressed={activeImage === index}
                                            className={`overflow-hidden border-2 transition ${
                                                activeImage === index
                                                    ? "border-[#F414A8]"
                                                    : "border-transparent hover:border-[#51D9DE]"
                                            }`}
                                        >
                                            <img
                                                src={image.image_url}
                                                alt={
                                                    image.alt_text ||
                                                    product.name
                                                }
                                                className="aspect-square w-full object-cover"
                                                loading="lazy"
                                            />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </>
                    ) : (
                        <div className="flex aspect-[3/4] items-center justify-center bg-neutral-100 text-xs text-neutral-400">
                            NO IMAGE AVAILABLE
                        </div>
                    )}
                </div>

                {/* Product information */}
                <div className="lg:sticky lg:top-8 lg:h-fit">

                    <p className="mb-3 text-[9px] font-semibold tracking-[0.25em] text-[#F414A8]">
                        PRINTWORKS COLLECTION
                    </p>

                    <h1 className="text-xl font-bold uppercase tracking-tight md:text-2xl">
                        {product.name}
                    </h1>

                    <p className="mt-4 text-lg font-semibold text-[#F414A8]">
                        {formattedPrice}
                    </p>

                    <div className="my-7 h-[2px] w-full bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />

                    {/* Size selector */}
                    <div className="mb-7">
                        <div className="mb-3 flex items-center justify-between">
                            <label className="text-[10px] font-semibold">
                                SELECT SIZE
                            </label>

                            <span className="text-[10px] text-neutral-500">
                                {selectedSize || "CHOOSE SIZE"}
                            </span>
                        </div>

                        <div className="grid grid-cols-5 gap-2">
                            {SIZES.map((size) => (
                                <button
                                    key={size}
                                    type="button"
                                    onClick={() => setSelectedSize(size)}
                                    aria-pressed={selectedSize === size}
                                    className={`border px-2 py-3 text-xs font-medium transition ${
                                        selectedSize === size
                                            ? "border-[#F414A8] bg-[#F414A8] text-white"
                                            : "border-neutral-300 bg-white text-black hover:border-[#51D9DE]"
                                    }`}
                                >
                                    {size}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Quantity */}
                    <div className="mb-7">
                        <label className="mb-3 block text-[10px] font-semibold">
                            QUANTITY
                        </label>

                        <div className="flex w-fit items-center border border-[#51D9DE]">
                            <button
                                type="button"
                                onClick={() =>
                                    setQuantity((current) =>
                                        Math.max(1, current - 1)
                                    )
                                }
                                disabled={quantity <= 1}
                                className="px-4 py-3 text-sm transition-colors hover:text-[#F414A8] disabled:opacity-30"
                                aria-label="Decrease quantity"
                            >
                                −
                            </button>

                            <span className="min-w-10 text-center text-xs">
                                {quantity}
                            </span>

                            <button
                                type="button"
                                onClick={() =>
                                    setQuantity((current) =>
                                        Math.min(stock, current + 1)
                                    )
                                }
                                disabled={quantity >= stock}
                                className="px-4 py-3 text-sm transition-colors hover:text-[#F414A8] disabled:opacity-30"
                                aria-label="Increase quantity"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {/* Stock status */}
                    <div className="mb-5 flex items-center gap-2">
                        <span
                            className={`h-2 w-2 rounded-full ${
                                outOfStock
                                    ? "bg-red-500"
                                    : "bg-[#51D9DE]"
                            }`}
                        />

                        <p className="text-[10px] font-medium text-neutral-600">
                            {outOfStock
                                ? "OUT OF STOCK"
                                : `${stock} AVAILABLE`}
                        </p>
                    </div>

                    {/* Add to cart */}
                    <button
                        type="button"
                        onClick={handleAddToCart}
                        disabled={!selectedSize || outOfStock}
                        className="w-full border border-[#F414A8] bg-[#F414A8] px-5 py-4 text-[11px] font-semibold tracking-wider text-white transition-all hover:bg-[#D90091] hover:shadow-[0_5px_18px_rgba(244,20,168,0.18)] disabled:cursor-not-allowed disabled:border-neutral-300 disabled:bg-neutral-300 disabled:shadow-none"
                    >
                        {outOfStock
                            ? "OUT OF STOCK"
                            : added
                                ? "ADDED TO CART ✓"
                                : selectedSize
                                    ? "ADD TO CART"
                                    : "SELECT A SIZE"}
                    </button>

                    {/* Product description */}
                    <div className="mt-10 border-t border-neutral-200 pt-5">
                        <h2 className="mb-3 text-[10px] font-semibold tracking-wide">
                            PRODUCT DETAILS
                        </h2>

                        <p className="whitespace-pre-line text-xs leading-6 text-neutral-600">
                            {product.description ||
                                "Product details coming soon."}
                        </p>
                    </div>

                    <div className="mt-7 h-[2px] w-full bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />
                </div>
            </div>
        </section>
    );
}
