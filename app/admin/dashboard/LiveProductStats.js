"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LiveProductStats({
                                             initialTotal = 0,
                                             initialActive = 0,
                                         }) {
    const [total, setTotal] = useState(initialTotal);
    const [active, setActive] = useState(initialActive);

    useEffect(() => {
        const supabase = createClient();
        let mounted = true;

        async function refreshCounts() {
            const [totalResult, activeResult] = await Promise.all([
                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true }),

                supabase
                    .from("products")
                    .select("*", { count: "exact", head: true })
                    .eq("is_active", true),
            ]);

            if (!mounted) return;

            if (totalResult.error || activeResult.error) {
                console.error(
                    "Product statistics error:",
                    totalResult.error || activeResult.error
                );
                return;
            }

            setTotal(totalResult.count ?? 0);
            setActive(activeResult.count ?? 0);
        }

        const channel = supabase
            .channel("admin-live-product-stats")
            .on(
                "postgres_changes",
                {
                    event: "*",
                    schema: "public",
                    table: "products",
                },
                refreshCounts
            )
            .subscribe();

        return () => {
            mounted = false;
            supabase.removeChannel(channel);
        };
    }, []);

    return (
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
            <div className="flex items-center justify-between">
                <p className="text-sm text-neutral-400">
                    Total Products
                </p>

                <span className="flex items-center gap-2 text-xs text-green-400">
                    <span className="h-2 w-2 rounded-full bg-green-400" />
                    Live
                </span>
            </div>

            <p className="mt-3 text-3xl font-semibold">
                {total}
            </p>

            <div className="mt-5 flex justify-between border-t border-neutral-800 pt-4">
                <div>
                    <p className="text-xs text-neutral-500">
                        Active
                    </p>
                    <p className="mt-1 font-semibold text-green-400">
                        {active}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-neutral-500">
                        Inactive
                    </p>
                    <p className="mt-1 font-semibold text-neutral-400">
                        {total - active}
                    </p>
                </div>
            </div>

            <a
                href="/admin/products"
                className="mt-5 inline-block text-sm font-medium text-white hover:text-neutral-300"
            >
                Manage products →
            </a>
        </div>
    );
}