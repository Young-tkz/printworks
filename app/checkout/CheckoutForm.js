
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/app/components/CartProvider";

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 0,
    }).format(price);
}

function buildWhatsAppUrl(phone, message) {
    const cleanPhone = phone.replace(/\D/g, "");

    if (!cleanPhone) return null;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export default function CheckoutForm() {
    const router = useRouter();

    const {
        items,
        subtotal,
        hydrated,
        clearCart,
    } = useCart();

    const [customerName, setCustomerName] = useState("");
    const [customerEmail, setCustomerEmail] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [completedOrder, setCompletedOrder] = useState(null);

    async function handleSubmit(event) {
        event.preventDefault();

        if (loading) return;

        setError("");

        if (!items.length) {
            setError("Your cart is empty.");
            return;
        }

        setLoading(true);

        try {
            const orderItems = items.map((item) => ({
                productId: item.productId,
                name: item.name,
                size: item.size,
                quantity: item.quantity,
                price: item.price,
            }));

            const response = await fetch("/api/orders", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    customerName,
                    customerEmail,
                    customerPhone,
                    items: orderItems.map((item) => ({
                        productId: item.productId,
                        size: item.size,
                        quantity: item.quantity,
                    })),
                }),
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.error || "Could not place your order."
                );
            }

            const adminNumber =
                process.env.NEXT_PUBLIC_PW_WHATSAPP_NUMBER || "";

            const orderLines = orderItems.map((item) => {
                const lineTotal = item.price * item.quantity;

                return [
                    `- ${item.name}`,
                    `  Size: ${item.size}`,
                    `  Quantity: ${item.quantity}`,
                    `  Unit price: ${formatPrice(item.price)}`,
                    `  Line total: ${formatPrice(lineTotal)}`,
                ].join("\n");
            });

            const message = [
                "*NEW ORDER — PRINTWORKS*",
                "",
                `Order reference: ${data.orderNumber}`,
                "",
                "*CUSTOMER DETAILS*",
                `Name: ${customerName}`,
                `Email: ${customerEmail}`,
                `Phone: ${customerPhone}`,
                "",
                "*ORDER ITEMS*",
                ...orderLines,
                "",
                `*ORDER TOTAL: ${formatPrice(data.total)}*`,
                "",
                "Please review and confirm this order.",
            ].join("\n");

            const whatsappUrl = buildWhatsAppUrl(
                adminNumber,
                message
            );

            clearCart();

            setCompletedOrder({
                orderNumber: data.orderNumber,
                whatsappUrl,
            });
        } catch (err) {
            setError(
                err.message || "Something went wrong. Please try again."
            );
        } finally {
            setLoading(false);
        }
    }

    if (!hydrated) {
        return (
            <div className="py-20 text-center text-xs text-neutral-400">
                LOADING CHECKOUT...
            </div>
        );
    }

    {/* Order completed */}
    if (completedOrder) {
        return (
            <div className="mx-auto max-w-xl py-20 text-center">

                <p className="mb-4 text-[10px] font-semibold tracking-[0.25em] text-[#F414A8]">
                    PRINTWORKS / ORDER PLACED
                </p>

                <h1 className="text-2xl font-bold tracking-tight">
                    ORDER RECEIVED
                </h1>

                <p className="mt-4 text-xs text-neutral-500">
                    Your order has been successfully recorded.
                </p>

                <div className="my-8 border border-transparent bg-[linear-gradient(white,white)_padding-box,var(--brand-gradient)_border-box] p-5">
                    <p className="text-[10px] text-neutral-500">
                        ORDER REFERENCE
                    </p>

                    <p className="mt-2 text-sm font-bold text-[#F414A8]">
                        {completedOrder.orderNumber}
                    </p>
                </div>

                {completedOrder.whatsappUrl ? (
                    <a
                        href={completedOrder.whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full border border-[#F414A8] bg-[#F414A8] px-6 py-5 text-xs font-bold tracking-widest text-white transition hover:bg-[#D90091]"
                    >
                        SEND ORDER TO PRINTWORKS ON WHATSAPP
                    </a>
                ) : (
                    <p className="border border-neutral-200 p-4 text-xs text-neutral-600">
                        WhatsApp notification is unavailable. Please contact
                        PRINTWORKS directly with your order reference.
                    </p>
                )}

                <Link
                    href={`/order-confirmation/${encodeURIComponent(
                        completedOrder.orderNumber
                    )}`}
                    className="mt-6 inline-block text-[10px] font-bold text-neutral-500 underline underline-offset-4 hover:text-[#F414A8]"
                >
                    CONTINUE TO ORDER CONFIRMATION
                </Link>
            </div>
        );
    }

    {/* Empty cart */}
    if (items.length === 0) {
        return (
            <div className="py-20 text-center">
                <h1 className="text-xl font-bold">
                    YOUR CART IS EMPTY
                </h1>

                <p className="mt-3 text-xs text-neutral-500">
                    Add something to your cart before checking out.
                </p>

                <Link
                    href="/shop"
                    className="mt-8 inline-block bg-[#F414A8] px-8 py-4 text-xs font-bold text-white transition hover:bg-[#D90091]"
                >
                    CONTINUE SHOPPING
                </Link>
            </div>
        );
    }

    return (
        <div>

            {/* Heading */}
            <div className="mb-12 border-b border-neutral-200 pb-5">
                <p className="mb-3 text-[10px] font-semibold tracking-[0.25em] text-[#F414A8]">
                    PRINTWORKS / CHECKOUT
                </p>

                <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
                    CHECKOUT
                </h1>

                <div className="mt-5 h-[2px] w-24 bg-gradient-to-r from-[#F414A8] to-[#51D9DE]" />
            </div>

            <div className="grid grid-cols-1 gap-14 md:grid-cols-[1fr_380px]">

                {/* Customer information */}
                <section>
                    <h2 className="mb-7 text-sm font-bold">
                        CUSTOMER INFORMATION
                    </h2>

                    <form
                        id="checkout-form"
                        onSubmit={handleSubmit}
                        className="space-y-6"
                    >
                        <div>
                            <label
                                htmlFor="customerName"
                                className="mb-2 block text-[10px] font-bold tracking-wider"
                            >
                                FULL NAME
                            </label>

                            <input
                                id="customerName"
                                type="text"
                                autoComplete="name"
                                required
                                minLength={2}
                                maxLength={100}
                                value={customerName}
                                onChange={(event) =>
                                    setCustomerName(event.target.value)
                                }
                                placeholder="Your full name"
                                className="w-full border border-neutral-300 bg-white px-4 py-4 text-xs outline-none transition focus:border-[#F414A8] focus:ring-1 focus:ring-[#F414A8]"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="customerEmail"
                                className="mb-2 block text-[10px] font-bold tracking-wider"
                            >
                                EMAIL ADDRESS
                            </label>

                            <input
                                id="customerEmail"
                                type="email"
                                autoComplete="email"
                                required
                                maxLength={255}
                                value={customerEmail}
                                onChange={(event) =>
                                    setCustomerEmail(event.target.value)
                                }
                                placeholder="you@example.com"
                                className="w-full border border-neutral-300 bg-white px-4 py-4 text-xs outline-none transition focus:border-[#F414A8] focus:ring-1 focus:ring-[#F414A8]"
                            />
                        </div>

                        <div>
                            <label
                                htmlFor="customerPhone"
                                className="mb-2 block text-[10px] font-bold tracking-wider"
                            >
                                PHONE NUMBER
                            </label>

                            <input
                                id="customerPhone"
                                type="tel"
                                autoComplete="tel"
                                required
                                maxLength={25}
                                value={customerPhone}
                                onChange={(event) =>
                                    setCustomerPhone(event.target.value)
                                }
                                placeholder="+91 XXXXX XXXXX"
                                className="w-full border border-neutral-300 bg-white px-4 py-4 text-xs outline-none transition focus:border-[#F414A8] focus:ring-1 focus:ring-[#F414A8]"
                            />
                        </div>

                        {error && (
                            <div
                                role="alert"
                                className="border border-red-300 bg-red-50 p-4 text-xs text-red-700"
                            >
                                {error}
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full border border-[#F414A8] bg-[#F414A8] px-6 py-5 text-xs font-bold tracking-widest text-white transition hover:bg-[#D90091] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {loading ? "PLACING ORDER..." : "PLACE ORDER"}
                        </button>

                        <p className="text-[10px] leading-5 text-neutral-500">
                            By placing your order, you confirm that your
                            contact information is correct.
                        </p>
                    </form>
                </section>

                {/* Order summary */}
                <aside className="h-fit border border-transparent bg-[linear-gradient(white,white)_padding-box,var(--brand-gradient)_border-box] p-5 md:p-6">
                    <h2 className="mb-7 text-sm font-bold">
                        YOUR ORDER
                    </h2>

                    <div className="space-y-5">
                        {items.map((item) => (
                            <div
                                key={`${item.productId}-${item.size}`}
                                className="flex gap-4"
                            >
                                <div className="h-24 w-20 shrink-0 bg-neutral-100">
                                    {item.imageUrl && (
                                        <img
                                            src={item.imageUrl}
                                            alt={item.name}
                                            className="h-full w-full object-cover"
                                        />
                                    )}
                                </div>

                                <div className="flex flex-1 flex-col justify-between">
                                    <div>
                                        <h3 className="text-xs font-bold">
                                            {item.name}
                                        </h3>

                                        <p className="mt-2 text-[10px] text-neutral-500">
                                            SIZE: {item.size}
                                        </p>

                                        <p className="mt-1 text-[10px] text-neutral-500">
                                            QTY: {item.quantity}
                                        </p>
                                    </div>

                                    <p className="text-xs font-bold text-[#F414A8]">
                                        {formatPrice(
                                            item.price * item.quantity
                                        )}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div className="mt-9 border-t border-neutral-200 pt-5">
                        <div className="flex items-center justify-between text-sm font-bold">
                            <span>TOTAL</span>

                            <span className="text-[#F414A8]">
                                {formatPrice(subtotal)}
                            </span>
                        </div>

                        <p className="mt-3 text-[10px] text-neutral-500">
                            No shipping charges.
                        </p>
                    </div>

                    <Link
                        href="/cart"
                        className="mt-8 inline-block text-[10px] font-bold text-neutral-500 underline underline-offset-4 transition hover:text-[#F414A8]"
                    >
                        EDIT CART
                    </Link>
                </aside>
            </div>
        </div>
    );
}
