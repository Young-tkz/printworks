
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import OrderStatusForm from "./OrderStatusForm";
export const instant = false;

export default async function OrderDetailsPage({ params }) {
    await connection();

    const { id } = await params;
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

    // Fetch order.
    const { data: order, error: orderError } = await supabase
        .from("orders")
        .select("*")
        .eq("id", id)
        .maybeSingle();

    if (orderError) {
        throw new Error(`Could not load order: ${orderError.message}`);
    }

    if (!order) {
        notFound();
    }

    // Fetch order items.
    const { data: items, error: itemsError } = await supabase
        .from("order_items")
        .select("*")
        .eq("order_id", order.id);

    if (itemsError) {
        throw new Error(`Could not load order items: ${itemsError.message}`);
    }

    const formatDate = (date) =>
        new Date(date).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });

    return (
        <main className="min-h-screen bg-neutral-950 p-6 text-white md:p-10">
            <div className="mx-auto max-w-5xl">

                <Link
                    href="/admin/orders"
                    className="text-sm text-neutral-400 hover:text-white"
                >
                    ← Back to orders
                </Link>

                <header className="mt-8">
                    <p className="text-sm text-neutral-400">
                        PRINTWORKS ADMINISTRATION
                    </p>

                    <h1 className="mt-2 text-3xl font-bold">
                        Order details
                    </h1>

                    <p className="mt-2 text-neutral-400">
                        {order.order_number}
                    </p>
                </header>

                {/* Order summary */}
                <section className="mt-8 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <p className="text-sm text-neutral-400">
                            Order status
                        </p>

                        <p className="mt-3 text-xl font-semibold capitalize">
                            {order.status}
                        </p>
                    </div>

                    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <p className="text-sm text-neutral-400">
                            Order date
                        </p>

                        <p className="mt-3 text-lg font-semibold">
                            {formatDate(order.created_at)}
                        </p>
                    </div>
                </section>

                {/* Order status management */}
                <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                    <h2 className="text-lg font-semibold">
                        Manage order status
                    </h2>

                    <OrderStatusForm
                        orderId={order.id}
                        initialStatus={order.status}
                        customerName={order.shipping_name}
                        customerPhone={order.shipping_phone}
                        orderNumber={order.order_number}
                        orderTotal={order.total}
                    />
                </section>

                {/* Customer information */}
                <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                    <h2 className="text-lg font-semibold">
                        Customer information
                    </h2>

                    <div className="mt-5 grid gap-5 sm:grid-cols-2">
                        <div>
                            <p className="text-xs text-neutral-500">
                                CUSTOMER NAME
                            </p>
                            <p className="mt-1">
                                {order.shipping_name}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-neutral-500">
                                EMAIL
                            </p>
                            <p className="mt-1 break-all">
                                {order.customer_email || "Not provided"}
                            </p>
                        </div>

                        <div>
                            <p className="text-xs text-neutral-500">
                                PHONE
                            </p>
                            <p className="mt-1">
                                {order.shipping_phone}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Ordered products */}
                <section className="mt-6 overflow-hidden rounded-xl border border-neutral-800">
                    <div className="border-b border-neutral-800 p-6">
                        <h2 className="text-lg font-semibold">
                            Ordered products
                        </h2>
                    </div>

                    {items?.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-neutral-900 text-neutral-400">
                                <tr>
                                    <th className="p-4">Product</th>
                                    <th className="p-4">Size</th>
                                    <th className="p-4">Quantity</th>
                                    <th className="p-4">Unit price</th>
                                    <th className="p-4">Total</th>
                                </tr>
                                </thead>

                                <tbody>
                                {items.map((item) => (
                                    <tr
                                        key={item.id}
                                        className="border-t border-neutral-800"
                                    >
                                        <td className="p-4 font-medium">
                                            {item.product_name}
                                        </td>

                                        <td className="p-4">
                                            {item.size || "—"}
                                        </td>

                                        <td className="p-4">
                                            {item.quantity}
                                        </td>

                                        <td className="whitespace-nowrap p-4">
                                            ₹{Number(item.unit_price).toFixed(2)}
                                        </td>

                                        <td className="whitespace-nowrap p-4">
                                            ₹{Number(item.line_total).toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="p-6 text-neutral-400">
                            No products found for this order.
                        </p>
                    )}
                </section>

                {/* Order total */}
                <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                    <div className="flex justify-between text-sm text-neutral-400">
                        <span>Subtotal</span>
                        <span>₹{Number(order.subtotal).toFixed(2)}</span>
                    </div>

                    <div className="mt-3 flex justify-between text-sm text-neutral-400">
                        <span>Discount</span>
                        <span>₹{Number(order.discount).toFixed(2)}</span>
                    </div>

                    <div className="mt-3 flex justify-between text-sm text-neutral-400">
                        <span>Shipping</span>
                        <span>₹{Number(order.shipping_fee).toFixed(2)}</span>
                    </div>

                    <div className="mt-5 flex justify-between border-t border-neutral-700 pt-5 text-lg font-bold">
                        <span>Total</span>
                        <span>₹{Number(order.total).toFixed(2)}</span>
                    </div>
                </section>

            </div>
        </main>
    );
}
