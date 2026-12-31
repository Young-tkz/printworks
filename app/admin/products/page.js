
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import DeleteProductButton from "./DeleteProductButton";

export const instant = false;

export default async function ProductsPage() {
    await connection();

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

    // Fetch products.
    const { data: products, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        throw new Error(`Could not load products: ${error.message}`);
    }

    return (
        <main className="min-h-screen bg-neutral-950 p-6 text-white md:p-10">
            <div className="mx-auto max-w-6xl">
                <Link
                    href="/admin/dashboard"
                    className="text-sm text-neutral-400 hover:text-white"
                >
                    ← Back to dashboard
                </Link>

                <header className="mt-8 flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-sm text-neutral-400">
                            PRINTWORKS ADMINISTRATION
                        </p>

                        <h1 className="mt-2 text-4xl font-bold">
                            Products
                        </h1>

                        <p className="mt-2 text-neutral-400">
                            Manage your store inventory.
                        </p>
                    </div>

                    <Link
                        href="/admin/products/new"
                        className="rounded-lg bg-white px-5 py-3 font-semibold !text-black hover:bg-neutral-200"
                    >
                        + Add product
                    </Link>
                </header>

                <section className="mt-10 overflow-hidden rounded-xl border border-neutral-800">
                    {products?.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="bg-neutral-900 text-neutral-400">
                                <tr>
                                    <th className="p-4">Product</th>
                                    <th className="p-4">Price</th>
                                    <th className="p-4">Stock</th>
                                    <th className="p-4">Status</th>
                                    <th className="p-4">Actions</th>
                                </tr>
                                </thead>

                                <tbody>
                                {products.map((product) => (
                                    <tr
                                        key={product.id}
                                        className="border-t border-neutral-800"
                                    >
                                        <td className="p-4">
                                            <p className="font-medium">
                                                {product.name}
                                            </p>

                                            <p className="mt-1 text-xs text-neutral-500">
                                                {product.slug}
                                            </p>
                                        </td>

                                        <td className="p-4">
                                            ₹{Number(product.price).toFixed(2)}
                                        </td>

                                        <td className="p-4">
                                            {product.stock}
                                        </td>

                                        <td className="p-4">
                                                <span
                                                    className={
                                                        product.is_active
                                                            ? "text-green-400"
                                                            : "text-neutral-500"
                                                    }
                                                >
                                                    {product.is_active
                                                        ? "Active"
                                                        : "Inactive"}
                                                </span>
                                        </td>

                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/admin/products/${product.id}/edit`}
                                                    className="rounded-lg border border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
                                                >
                                                    Edit
                                                </Link>

                                                <DeleteProductButton
                                                    productId={product.id}
                                                    productName={product.name}
                                                />
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="p-12 text-center">
                            <h2 className="text-xl font-semibold">
                                No products yet
                            </h2>

                            <p className="mt-2 text-neutral-400">
                                Your products will appear here once you add them.
                            </p>

                            <Link
                                href="/admin/products/new"
                                className="mt-6 inline-block rounded-lg bg-white px-5 py-3 font-semibold text-black"
                            >
                                Add your first product
                            </Link>
                        </div>
                    )}
                </section>

                <p className="mt-4 text-sm text-neutral-500">
                    {products?.length || 0} products in your catalogue
                </p>
            </div>
        </main>
    );
}
