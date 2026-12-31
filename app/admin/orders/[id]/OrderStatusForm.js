
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
];

const STATUS_MESSAGES = {
    pending: "We have received your order and it is awaiting confirmation.",
    confirmed: "Good news! Your order has been confirmed.",
    processing: "Your order is now being processed.",
    shipped: "Your order has been marked as shipped.",
    delivered: "Your order has been marked as delivered.",
    cancelled: "Your order has been cancelled. Please contact us if you have questions.",
    refunded: "Your order has been marked as refunded.",
};

function formatPrice(price) {
    return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
    }).format(Number(price) || 0);
}

function createWhatsAppUrl(phone, message) {
    const cleanPhone = String(phone || "").replace(/\D/g, "");

    if (!cleanPhone) return null;

    return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export default function OrderStatusForm({
                                            orderId,
                                            initialStatus,
                                            customerName,
                                            customerPhone,
                                            orderNumber,
                                            orderTotal,
                                        }) {
    const router = useRouter();

    const [status, setStatus] = useState(initialStatus);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [savedStatus, setSavedStatus] = useState(null);

    async function handleSubmit(event) {
        event.preventDefault();

        if (saving || status === initialStatus) return;

        setSaving(true);
        setMessage("");
        setSavedStatus(null);

        try {
            const response = await fetch(
                `/api/admin/orders/${orderId}/status`,
                {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ status }),
                }
            );

            const result = await response.json();

            if (!response.ok) {
                throw new Error(
                    result.error || "Could not update status."
                );
            }

            setSavedStatus(status);
            setMessage("Order status updated successfully.");

            router.refresh();
        } catch (error) {
            setMessage(error.message);
        } finally {
            setSaving(false);
        }
    }

    const whatsappMessage = savedStatus
        ? [
            `Hello ${customerName},`,
            "",
            `Here is an update on your PRINTWORKS order ${orderNumber}.`,
            "",
            `New order status: ${savedStatus.toUpperCase()}`,
            STATUS_MESSAGES[savedStatus],
            "",
            `Order total: ${formatPrice(orderTotal)}`,
            "",
            "Thank you for shopping with PRINTWORKS.",
        ].join("\n")
        : "";

    const whatsappUrl = savedStatus
        ? createWhatsAppUrl(customerPhone, whatsappMessage)
        : null;

    return (
        <form onSubmit={handleSubmit} className="mt-5">
            <label
                htmlFor="order-status"
                className="text-xs text-neutral-500"
            >
                CHANGE ORDER STATUS
            </label>

            <div className="mt-3 flex flex-wrap gap-3">
                <select
                    id="order-status"
                    value={status}
                    onChange={(event) => {
                        setStatus(event.target.value);
                        setSavedStatus(null);
                        setMessage("");
                    }}
                    className="min-w-48 rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-white"
                >
                    {STATUSES.map((item) => (
                        <option key={item} value={item}>
                            {item.charAt(0).toUpperCase() + item.slice(1)}
                        </option>
                    ))}
                </select>

                <button
                    type="submit"
                    disabled={saving || status === initialStatus}
                    className="rounded-lg bg-white px-5 py-3 font-semibold !text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {saving ? "Saving..." : "Save status"}
                </button>
            </div>

            {message && (
                <p className="mt-3 text-sm text-neutral-400">
                    {message}
                </p>
            )}

            {savedStatus && (
                <div className="mt-5 border-t border-neutral-800 pt-5">
                    <p className="mb-3 text-xs text-neutral-400">
                        STATUS SAVED: {savedStatus.toUpperCase()}
                    </p>

                    {whatsappUrl ? (
                        <a
                            href={whatsappUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-block rounded-lg bg-white px-5 py-3 text-xs font-bold !text-black transition hover:bg-neutral-200"
                        >
                            SEND UPDATE ON WHATSAPP
                        </a>
                    ) : (
                        <p className="text-xs text-amber-400">
                            Customer phone number is missing or invalid.
                            WhatsApp message cannot be prepared.
                        </p>
                    )}
                </div>
            )}
        </form>
    );
}
