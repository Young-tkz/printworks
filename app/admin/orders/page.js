
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

const STATUSES = [
    "pending",
    "confirmed",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
];

export default async function OrdersPage({ searchParams }) {
    await connection();

    const params = await searchParams;
    const status = params?.status || "";
    const from = params?.from || "";
    const to = params?.to || "";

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

    // Build orders query.
    let query = supabase
        .from("orders")
        .select(`
            id,
            order_number,
            shipping_name,
            customer_email,
            total,
            currency,
            status,
            created_at
        `)
        .order("created_at", { ascending: false });

    if (STATUSES.includes(status)) {
        query = query.eq("status", status);
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(from)) {
        query = query.gte(
            "created_at",
            new Date(`${from}T00:00:00`).toISOString()
        );
    }

    if (/^\d{4}-\d{2}-\d{2}$/.test(to)) {
        const nextDay = new Date(`${to}T00:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);

        query = query.lt("created_at", nextDay.toISOString());
    }

    const { data: orders, error } = await query;

    if (error) {
        throw new Error(`Could not load orders: ${error.message}`);
    }

    const formatDate = (date) =>
        new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    return (
        <main className="min-h-screen bg-neutral-950 p-6 text-white md:p-10">
            <div className="mx-auto max-w-6xl">
                <Link
                    href="/admin/dashboard"
                    className="text-sm text-neutral-400 hover:text-white"
                >
                    ← Back to dashboard
                </Link>

                <header className="mt-8">
                    <p className="text-sm text-neutral-400">
                        PRINTWORKS ADMINISTRATION
                    </p>

                    <h1 className="mt-2 text-4xl font-bold">
                        Orders
                    </h1>

                    <p className="mt-2 text-neutral-400">
                        View and manage customer orders.
                    </p>
                </header>

                {/* Order filters */}
                <form
                    action="/admin/orders"
                    method="GET"
                    className="mt-8 flex flex-wrap items-end gap-4 rounded-xl border border-neutral-800 bg-neutral-900 p-5"
                >
                    <div>
                        <label
                            htmlFor="status"
                            className="mb-2 block text-xs text-neutral-400"
                        >
                            ORDER STATUS
                        </label>

                        <select
                            id="status"
                            name="status"
                            defaultValue={status}
                            className="rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-white"
                        >
                            <option value="">All statuses</option>

                            {STATUSES.map((item) => (
                                <option key={item} value={item}>
                                    {item.charAt(0).toUpperCase() + item.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label
                            htmlFor="from"
                            className="mb-2 block text-xs text-neutral-400"
                        >
                            FROM DATE
                        </label>

                        <input
                            id="from"
                            name="from"
                            type="date"
                            defaultValue={from}
                            className="rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-white"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="to"
                            className="mb-2 block text-xs text-neutral-400"
                        >
                            TO DATE
                        </label>

                        <input
                            id="to"
                            name="to"
                            type="date"
                            defaultValue={to}
                            className="rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3 text-white"
                        />
                    </div>

                    <button
                        type="submit"
                        className="rounded-lg bg-white px-5 py-3 font-semibold !text-black hover:bg-neutral-200"
                    >
                        Apply filters
                    </button>

                    <Link
                        href="/admin/orders"
                        className="rounded-lg border border-neutral-700 px-5 py-3 text-sm text-neutral-300 hover:bg-neutral-800"
                    >
                        Clear
                    </Link>
                </form>

                {/* Orders table */}
                <section className="mt-6 overflow-hidden rounded-xl border border-neutral-800">
                    {orders?.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-neutral-900 text-neutral-400">
                                <tr>
                                    <th className="p-4">Order</th>
                                    <th className="p-4">Customer</th>
                                    <th className="p-4">Date</th>
                                    <th className="p-4">Total</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Actions</th>
                                </tr>
                                </thead>

                                <tbody>
                                {orders.map((order) => (
                                    <tr
                                        key={order.id}
                                        className="border-t border-neutral-800"
                                    >
                                        <td className="p-4 font-medium">
                                            {order.order_number}
                                        </td>

                                        <td className="p-4">
                                            <p className="font-medium">
                                                {order.shipping_name}
                                            </p>
                                            <p className="mt-1 text-xs text-neutral-500">
                                                {order.customer_email}
                                            </p>
                                        </td>

                                        <td className="whitespace-nowrap p-4 text-neutral-400">
                                            {formatDate(order.created_at)}
                                        </td>

                                        <td className="whitespace-nowrap p-4">
                                            ₹{Number(order.total).toFixed(2)}
                                        </td>

                                        <td className="p-4">
                                                <span className="rounded-full border border-neutral-700 px-3 py-1 text-xs capitalize">
                                                    {order.status}
                                                </span>
                                        </td>

                                        <td className="p-4">
                                            <Link
                                                href={`/admin/orders/${order.id}`}
                                                className="rounded-lg border border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
                                            >
                                                View order
                                            </Link>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="p-12 text-center">
                            <h2 className="text-xl font-semibold">
                                No matching orders
                            </h2>
                            <p className="mt-2 text-neutral-400">
                                Try changing or clearing your filters.
                            </p>
                        </div>
                    )}
                </section>

                <p className="mt-4 text-sm text-neutral-500">
                    {orders?.length || 0} matching orders
                </p>
            </div>
        </main>
    );
}
