
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/app/components/StoreHeader";
import ShopCatalogue from "./ShopCatalogue";

export const metadata = {
    title: "Shop — PRINTWORKS",
    description: "Explore the PW collection.",
};

export const instant = false;

export default async function ShopPage() {
    await connection();

    const supabase = await createClient();

    const [productsResult, categoriesResult] = await Promise.all([
        supabase
            .from("products")
            .select(`
                id,
                name,
                slug,
                description,
                price,
                compare_at_price,
                image_url,
                category_id,
                stock,
                currency
            `)
            .eq("is_active", true)
            .order("created_at", { ascending: false }),

        supabase
            .from("categories")
            .select("id, name, slug")
            .order("name", { ascending: true }),
    ]);

    if (productsResult.error) {
        console.error("Products fetch error:", productsResult.error);
        throw new Error("Could not load the product catalogue.");
    }

    if (categoriesResult.error) {
        console.error("Categories fetch error:", categoriesResult.error);
        throw new Error("Could not load product categories.");
    }

    return (
        <main className="min-h-screen bg-white text-black">
            <StoreHeader />

            <ShopCatalogue
                products={productsResult.data || []}
                categories={categoriesResult.data || []}
            />
        </main>
    );
}
