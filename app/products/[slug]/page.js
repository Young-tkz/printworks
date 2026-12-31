
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import StoreHeader from "@/app/components/StoreHeader";
import ProductDetail from "./ProductDetail";

export const instant = false;

export default async function ProductPage({ params }) {
    await connection();

    const { slug } = await params;
    const supabase = await createClient();

    const { data: product, error } = await supabase
        .from("products")
        .select(`
            id,
            name,
            slug,
            description,
            price,
            compare_at_price,
            image_url,
            stock,
            currency,
            is_active
        `)
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

    if (error) {
        console.error("Product fetch error:", error);
        throw new Error("Could not load this product.");
    }

    if (!product) {
        notFound();
    }

    const { data: galleryImages, error: imagesError } = await supabase
        .from("product_images")
        .select("image_url, alt_text, display_order")
        .eq("product_id", product.id)
        .order("display_order", { ascending: true });

    if (imagesError) {
        console.error("Product images fetch error:", imagesError);
    }

    const images = [
        ...(product.image_url
            ? [{
                image_url: product.image_url,
                alt_text: product.name,
            }]
            : []),
        ...(galleryImages || []).filter(
            (image) => image.image_url !== product.image_url
        ),
    ];

    return (
        <main className="min-h-screen bg-white text-black">
            <StoreHeader />
            <ProductDetail product={product} images={images} />
        </main>
    );
}
