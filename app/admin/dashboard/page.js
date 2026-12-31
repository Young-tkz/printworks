import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { io } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import LiveProductStats from "./LiveProductStats";
import LogoutButton from "../LogoutButton";

export default function AdminDashboardPage() {
    return (
        <Suspense
            fallback={
                <main className="min-h-screen bg-neutral-950 p-8 text-white">
                    Loading PW dashboard...
                </main>
            }
        >
            <AdminDashboardContent />
        </Suspense>
    );
}

async function AdminDashboardContent() {
    await io();

    const supabase = await createClient();

    // Verify authentication.
    const {
        data: { user },
        error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
        redirect("/admin/login");
    }

    // Verify administrator privileges.
    const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();

    if (profileError || profile?.role !== "admin") {
        redirect("/admin/login?error=unauthorized");
    }

    // Fetch dashboard statistics concurrently.
    const [
        productsResult,
        activeProductsResult,
        ordersResult,
        customersResult,
    ] = await Promise.all([
        supabase
            .from("products")
            .select("*", { count: "exact", head: true }),

        supabase
            .from("products")
            .select("*", { count: "exact", head: true })
            .eq("is_active", true),

        supabase
            .from("orders")
            .select("*", { count: "exact", head: true }),

        supabase
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .eq("role", "customer"),
    ]);

    // Handle database errors.
    const errors = [
        productsResult.error,
        activeProductsResult.error,
        ordersResult.error,
        customersResult.error,
    ].filter(Boolean);

    if (errors.length > 0) {
        console.error("Dashboard statistics error:", errors);
        throw new Error("Could not load dashboard statistics.");
    }

    const stats = [
        {
            label: "Orders",
            value: ordersResult.count ?? 0,
            description: "Total recorded orders",
        },
        {
            label: "Revenue",
            value: "₹0.00",
            description: "Revenue tracking coming soon",
        },
        {
            label: "Customers",
            value: customersResult.count ?? 0,
            description: "feature coming soon",
        },
    ];

    return (
        <main className="min-h-screen bg-neutral-950 px-5 py-10 text-white md:px-8">
            <div className="mx-auto max-w-7xl">

                {/* Dashboard Header */}
                <header className="mb-10 flex flex-wrap items-center justify-between gap-5">
                    <div>
                        <p className="text-sm font-medium tracking-wider text-neutral-400">
                            PRINTWORKS ADMINISTRATION
                        </p>

                        <h1 className="mt-2 text-4xl font-bold">
                            Dashboard
                        </h1>

                        <p className="mt-2 text-neutral-400">
                            Welcome back, {user.email}
                        </p>
                    </div>

                    <LogoutButton/>
                </header>

                {/* Dashboard Statistics */}
                <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

                    {/* Live Product Statistics */}
                    <LiveProductStats
                        initialTotal={productsResult.count ?? 0}
                        initialActive={activeProductsResult.count ?? 0}
                    />

                    {/* Other Statistics */}
                    {stats.map((stat) => (
                        <div
                            key={stat.label}
                            className="flex min-h-40 flex-col justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-6"
                        >
                            <div>
                                <p className="text-sm text-neutral-400">
                                    {stat.label}
                                </p>

                                <p className="mt-3 text-3xl font-semibold">
                                    {stat.value}
                                </p>
                            </div>

                            <p className="mt-4 text-xs text-neutral-500">
                                {stat.description}
                            </p>
                        </div>
                    ))}

                </section>

                {/* Admin Navigation */}
                <section className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Link
                        href="/admin/products"
                        className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 transition hover:border-neutral-600"
                    >
                        <h2 className="text-lg font-semibold">Products</h2>
                        <p className="mt-2 text-sm text-neutral-400">
                            Manage your store inventory.
                        </p>
                    </Link>

                    <Link
                        href="/admin/orders"
                        className="rounded-xl border border-neutral-800 bg-neutral-900 p-6 transition hover:border-neutral-600"
                    >
                        <h2 className="text-lg font-semibold">Orders</h2>
                        <p className="mt-2 text-sm text-neutral-400">
                            View and manage customer orders.
                        </p>
                    </Link>
                </section>


            </div>
        </main>
    );
}
