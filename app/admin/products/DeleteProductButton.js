"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function DeleteProductButton({ productId, productName }) {
    const router = useRouter();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleDelete() {
        const confirmed = window.confirm(
            `Are you sure you want to delete "${productName}"? This action cannot be undone.`
        );

        if (!confirmed) return;

        setLoading(true);
        setError("");

        try {
            const response = await fetch(`/api/admin/products/${productId}`, {
                method: "DELETE",
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.error || "Failed to delete product.");
            }

            router.refresh();
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    return (
        <div>
            <button
                onClick={handleDelete}
                disabled={loading}
                className="rounded-lg border border-red-500/30 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50"
            >
                {loading ? "Deleting..." : "Delete"}
            </button>

            {error && (
                <p className="mt-2 max-w-40 text-xs text-red-400">
                    {error}
                </p>
            )}
        </div>
    );
}