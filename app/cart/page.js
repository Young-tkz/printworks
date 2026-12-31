
"use client";

import Link from "next/link";
import StoreHeader from "@/app/components/StoreHeader";
import { useCart } from "@/app/components/CartProvider";

export default function CartPage() {
    const {
        items,
        hydrated,
        subtotal,
        updateQuantity,
        removeItem,
    } = useCart();

    function formatPrice(price, currency = "INR") {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency,
            maximumFractionDigits: 2,
        }).format(price);
    }

    if (!hydrated) {
        return (
            <main className="min-h-screen bg-white text-black">
                <StoreHeader />
                <p className="px-5 py-20 text-center text-xs text-neutral-400">
                    LOADING CART...
                </p>
            </main>
        );
    }

    const hasStockIssues = items.some(
        (item) =>
            Number(item.stock ?? 0) <= 0 ||
            item.quantity > Number(item.stock ?? 0)
    );

    const totalItems = items.reduce(
        (total, item) => total + item.quantity,
        0
    );

    return (
        <main className="min-h-screen bg-white text-black">
            <StoreHeader />

            <section className="px-5 pb-20 pt-8 md:px-8">

                {/* Page heading */}
                <div className="mb-10 flex items-end justify-between border-b border-neutral-200 pb-5">
                    <div>
                        <p className="mb-2 text-[9px] font-semibold tracking-[0.25em] text-[#F414A8]">
                            PRINTWORKS
                        </p>

                        <h1 className="text-lg font-bold tracking-tight">
                            YOUR CART
                        </h1>
                    </div>

                    <span className="text-[10px] text-neutral-500">
                        {totalItems} ITEMS
                    </span>
                </div>

                {items.length === 0 ? (
                    <div className="py-24 text-center">
                        <p className="text-sm font-semibold">
                            YOUR CART IS EMPTY
                        </p>

                        <p className="mt-3 text-xs text-neutral-500">
                            Discover something from our collection.
                        </p>

                        <Link
                            href="/shop"
                            className="mt-7 inline-block border border-[#F414A8] bg-[#F414A8] px-7 py-3 text-[10px] font-semibold text-white transition hover:bg-[#D90091]"
                        >
                            CONTINUE SHOPPING
                        </Link>
                    </div>
                ) : (
                    <>
                        {/* Stock warning */}
                        {hasStockIssues && (
                            <div
                                role="alert"
                                className="mb-6 border border-red-300 bg-red-50 p-4 text-xs text-red-700"
                            >
                                Some products in your cart exceed their
                                recorded stock. Adjust their quantities or
                                remove them before checkout.
                            </div>
                        )}

                        <div className="divide-y divide-neutral-200 border-t border-neutral-200">
                            {items.map((item) => {
                                const stock = Math.max(
                                    0,
                                    Number(item.stock ?? 0)
                                );

                                const outOfStock = stock <= 0;
                                const exceedsStock = item.quantity > stock;

                                return (
                                    <div
                                        key={`${item.productId}-${item.size}`}
                                        className="grid grid-cols-[100px_1fr] gap-5 py-6 sm:grid-cols-[140px_1fr] md:gap-8"
                                    >
                                        {/* Product image */}
                                        <Link
                                            href={`/products/${item.slug}`}
                                            className="group relative block overflow-hidden bg-neutral-100"
                                        >
                                            {item.imageUrl ? (
                                                <img
                                                    src={item.imageUrl}
                                                    alt={item.name}
                                                    className="aspect-[3/4] w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                                                />
                                            ) : (
                                                <div className="aspect-[3/4] bg-neutral-100" />
                                            )}

                                            <div className="absolute bottom-0 left-0 h-[2px] w-full bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />
                                        </Link>

                                        {/* Product information */}
                                        <div className="flex flex-col justify-between gap-5">
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <h2 className="text-xs font-semibold uppercase">
                                                        {item.name}
                                                    </h2>

                                                    <p className="mt-2 text-[10px] text-neutral-500">
                                                        SIZE: {item.size}
                                                    </p>

                                                    <p className="mt-3 text-xs font-semibold text-[#F414A8]">
                                                        {formatPrice(
                                                            item.price,
                                                            item.currency
                                                        )}
                                                    </p>

                                                    {outOfStock ? (
                                                        <p className="mt-2 text-[10px] font-bold text-red-600">
                                                            SOLD OUT
                                                        </p>
                                                    ) : exceedsStock ? (
                                                        <p className="mt-2 text-[10px] font-bold text-red-600">
                                                            ONLY {stock} AVAILABLE
                                                        </p>
                                                    ) : (
                                                        <p className="mt-2 text-[10px] text-neutral-500">
                                                            {stock} AVAILABLE
                                                        </p>
                                                    )}
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        removeItem(
                                                            item.productId,
                                                            item.size
                                                        )
                                                    }
                                                    className="text-[10px] font-medium text-neutral-400 transition-colors hover:text-[#F414A8]"
                                                >
                                                    REMOVE
                                                </button>
                                            </div>

                                            {/* Quantity controls */}
                                            <div>
                                                <label className="mb-2 block text-[10px] font-medium text-neutral-500">
                                                    QUANTITY
                                                </label>

                                                <div className="flex w-fit items-center border border-[#51D9DE]">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            updateQuantity(
                                                                item.productId,
                                                                item.size,
                                                                item.quantity - 1
                                                            )
                                                        }
                                                        className="px-3 py-2 text-xs transition-colors hover:text-[#F414A8]"
                                                        aria-label="Decrease quantity"
                                                    >
                                                        −
                                                    </button>

                                                    <span className="min-w-8 text-center text-xs">
                                                        {item.quantity}
                                                    </span>

                                                    <button
                                                        type="button"
                                                        disabled={
                                                            item.quantity >= stock
                                                        }
                                                        onClick={() =>
                                                            updateQuantity(
                                                                item.productId,
                                                                item.size,
                                                                item.quantity + 1
                                                            )
                                                        }
                                                        className="px-3 py-2 text-xs transition-colors hover:text-[#F414A8] disabled:opacity-30"
                                                        aria-label="Increase quantity"
                                                    >
                                                        +
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Order summary */}
                        <div className="ml-auto mt-10 max-w-sm border-t-2 border-transparent bg-[linear-gradient(white,white)_padding-box,var(--brand-gradient)_border-box] pt-5">
                            <div className="flex justify-between text-xs font-semibold">
                                <span>SUBTOTAL</span>

                                <span className="text-[#F414A8]">
                                    {formatPrice(
                                        subtotal,
                                        items[0]?.currency
                                    )}
                                </span>
                            </div>

                            <p className="mt-3 text-[10px] text-neutral-500">
                                No shipping charges.
                            </p>

                            {hasStockIssues ? (
                                <button
                                    type="button"
                                    disabled
                                    className="mt-7 block w-full cursor-not-allowed bg-neutral-300 px-5 py-4 text-center text-[10px] font-semibold text-neutral-500"
                                >
                                    UPDATE CART TO CONTINUE
                                </button>
                            ) : (
                                <Link
                                    href="/checkout"
                                    className="mt-7 block border border-[#F414A8] bg-[#F414A8] px-5 py-4 text-center text-[10px] font-semibold tracking-wider text-white transition hover:bg-[#D90091] hover:shadow-[0_5px_18px_rgba(244,20,168,0.18)]"
                                >
                                    PROCEED TO CHECKOUT
                                </Link>
                            )}

                            <Link
                                href="/shop"
                                className="mt-5 block text-center text-[10px] font-medium text-neutral-500 transition-colors hover:text-[#F414A8]"
                            >
                                CONTINUE SHOPPING
                            </Link>
                        </div>
                    </>
                )}
            </section>
        </main>
    );
}
