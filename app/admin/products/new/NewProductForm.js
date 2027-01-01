"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadProductImage } from "@/lib/supabase/storage";

export default function NewProductForm({ product = null }) {
    const router = useRouter();
    const isEditing = Boolean(product);

    const [name, setName] = useState(product?.name || "");
    const [description, setDescription] = useState(product?.description || "");
    const [price, setPrice] = useState(
        product?.price != null ? String(product.price) : ""
    );
    const [compareAtPrice, setCompareAtPrice] = useState(
        product?.compare_at_price != null
            ? String(product.compare_at_price)
            : ""
    );
    const [category, setCategory] = useState(product?.category || "");
    const [stock, setStock] = useState(
        product?.stock != null ? String(product.stock) : "0"
    );
    const [image, setImage] = useState(null);
    const [preview, setPreview] = useState(product?.image_url || "");
    const [isActive, setIsActive] = useState(product?.is_active ?? true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    function handleImageChange(event) {
        const file = event.target.files?.[0];

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
            "image/avif",
        ];

        if (!allowedTypes.includes(file.type)) {
            setError("Unsupported image format.");
            return;
        }

        if (file.size > 5 * 1024 * 1024) {
            setError("Image must be smaller than 5 MB.");
            return;
        }

        setError("");
        setImage(file);
        setPreview(URL.createObjectURL(file));
    }

    async function handleSubmit(event) {
        event.preventDefault();
        setError("");

        const sellingPrice = Number(price);
        const originalPrice = compareAtPrice
            ? Number(compareAtPrice)
            : null;
        const stockQuantity = Number(stock);

        if (!name.trim()) {
            setError("Enter a valid product name.");
            return;
        }

        if (!Number.isFinite(sellingPrice) || sellingPrice < 0) {
            setError("Enter a valid selling price.");
            return;
        }

        if (
            originalPrice !== null &&
            (!Number.isFinite(originalPrice) ||
                originalPrice < sellingPrice)
        ) {
            setError(
                "Compare-at price must be greater than or equal to selling price."
            );
            return;
        }

        if (!Number.isInteger(stockQuantity) || stockQuantity < 0) {
            setError("Enter a valid stock quantity.");
            return;
        }

        if (!isEditing && !image) {
            setError("Please select a product image.");
            return;
        }

        setLoading(true);

        const supabase = createClient();
        let uploadedImage = null;

        try {
            // Upload a replacement image only when one was selected.
            if (image) {
                uploadedImage = await uploadProductImage(image);
            }

            const productUpdates = {
                name: name.trim(),
                description: description.trim() || null,
                price: sellingPrice,
                compare_at_price: originalPrice,
                category: category.trim() || null,
                stock: stockQuantity,
                is_active: isActive,
            };

            if (uploadedImage) {
                productUpdates.image_url = uploadedImage.url;
            }

            if (isEditing) {
                // Update existing product.
                const { error: updateError } = await supabase
                    .from("products")
                    .update(productUpdates)
                    .eq("id", product.id);

                if (updateError) throw updateError;

                if (uploadedImage) {
                    // Find the existing primary image record.
                    const { data: existingImage, error: imageFetchError } =
                        await supabase
                            .from("product_images")
                            .select("id, storage_path")
                            .eq("product_id", product.id)
                            .eq("is_primary", true)
                            .limit(1)
                            .maybeSingle();

                    if (imageFetchError) throw imageFetchError;

                    const imageData = {
                        image_url: uploadedImage.url,
                        storage_path: uploadedImage.path,
                        alt_text: name.trim(),
                        display_order: 0,
                        is_primary: true,
                    };

                    if (existingImage) {
                        const { error: imageUpdateError } = await supabase
                            .from("product_images")
                            .update(imageData)
                            .eq("id", existingImage.id);

                        if (imageUpdateError) throw imageUpdateError;

                        // Remove the old image only after the replacement is saved.
                        if (existingImage.storage_path) {
                            const { error: oldImageError } = await supabase.storage
                                .from("product-images")
                                .remove([existingImage.storage_path]);

                            if (oldImageError) {
                                console.error(
                                    "Could not remove old image:",
                                    oldImageError
                                );
                            }
                        }
                    } else {
                        const { error: imageInsertError } = await supabase
                            .from("product_images")
                            .insert({
                                product_id: product.id,
                                ...imageData,
                            });

                        if (imageInsertError) throw imageInsertError;
                    }
                } else {
                    // Keep the existing image, but update its alt text.
                    const { error: imageUpdateError } = await supabase
                        .from("product_images")
                        .update({ alt_text: name.trim() })
                        .eq("product_id", product.id)
                        .eq("is_primary", true);

                    if (imageUpdateError) throw imageUpdateError;
                }
            } else {
                // Create a new product.
                const slug = `${name
                    .toLowerCase()
                    .trim()
                    .replace(/[^a-z0-9]+/g, "-")
                    .replace(/^-|-$/g, "")}-${crypto.randomUUID().slice(0, 8)}`;

                const { data: createdProduct, error: productError } =
                    await supabase
                        .from("products")
                        .insert({
                            ...productUpdates,
                            slug,
                            image_url: uploadedImage.url,
                            currency: "INR",
                        })
                        .select()
                        .single();

                if (productError) throw productError;

                const { error: imageError } = await supabase
                    .from("product_images")
                    .insert({
                        product_id: createdProduct.id,
                        image_url: uploadedImage.url,
                        storage_path: uploadedImage.path,
                        alt_text: name.trim(),
                        display_order: 0,
                        is_primary: true,
                    });

                if (imageError) {
                    await supabase
                        .from("products")
                        .delete()
                        .eq("id", createdProduct.id);

                    throw imageError;
                }
            }

            router.push("/admin/products");
            router.refresh();
        } catch (err) {
            // Clean up a newly uploaded image if the operation failed.
            if (uploadedImage?.path) {
                await supabase.storage
                    .from("product-images")
                    .remove([uploadedImage.path]);
            }

            console.error("Product save error:", err);
            setError(err.message || "Could not save product.");
            setLoading(false);
        }
    }

    return (
        <main className="min-h-screen bg-neutral-950 px-5 py-10 text-white">
            <div className="mx-auto max-w-3xl">
                <Link
                    href="/admin/products"
                    className="text-sm text-neutral-400 hover:text-white"
                >
                    ← Back to products
                </Link>

                <header className="mb-8 mt-8">
                    <p className="text-sm text-neutral-400">
                        PRINTWORKS ADMINISTRATION
                    </p>

                    <h1 className="mt-2 text-3xl font-bold">
                        {isEditing ? "Edit product" : "Add product"}
                    </h1>

                    <p className="mt-2 text-neutral-400">
                        {isEditing
                            ? "Update your product information."
                            : "Add a new product to your catalogue."}
                    </p>
                </header>

                <form onSubmit={handleSubmit} className="space-y-6">
                    <section className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-lg font-semibold">
                            Product information
                        </h2>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">
                                Product name *
                            </label>

                            <input
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3"
                                placeholder="Enter product name"
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">
                                Description
                            </label>

                            <textarea
                                rows={5}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3"
                                placeholder="Describe your product..."
                            />
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">
                                Category
                            </label>

                            <input
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3"
                                placeholder="e.g. Clothing"
                            />
                        </div>
                    </section>

                    <section className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-lg font-semibold">
                            Pricing and inventory
                        </h2>

                        <div className="grid gap-4 sm:grid-cols-2">
                            <div>
                                <label className="mb-2 block text-sm text-neutral-300">
                                    Selling price (₹) *
                                </label>

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    required
                                    value={price}
                                    onChange={(e) => setPrice(e.target.value)}
                                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3"
                                />
                            </div>

                            <div>
                                <label className="mb-2 block text-sm text-neutral-300">
                                    Compare-at price (₹)
                                </label>

                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={compareAtPrice}
                                    onChange={(e) => setCompareAtPrice(e.target.value)}
                                    className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="mb-2 block text-sm text-neutral-300">
                                Stock quantity *
                            </label>

                            <input
                                type="number"
                                min="0"
                                step="1"
                                required
                                value={stock}
                                onChange={(e) => setStock(e.target.value)}
                                className="w-full rounded-lg border border-neutral-700 bg-neutral-950 px-4 py-3"
                            />
                        </div>
                    </section>

                    <section className="space-y-4 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <h2 className="text-lg font-semibold">
                            Product image
                        </h2>

                        <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            onChange={handleImageChange}
                            className="block w-full text-sm text-neutral-400"
                        />

                        <p className="text-xs text-neutral-500">
                            JPEG, PNG, WebP or AVIF. Maximum 5 MB.
                            {isEditing && " Leave empty to keep the current image."}
                        </p>

                        {preview && (
                            <img
                                src={preview}
                                alt="Product preview"
                                className="h-56 w-full rounded-lg border border-neutral-700 object-contain"
                            />
                        )}
                    </section>

                    <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <label className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                checked={isActive}
                                onChange={(e) => setIsActive(e.target.checked)}
                            />
                            Publish product immediately
                        </label>
                    </section>

                    {error && (
                        <p className="rounded-lg border border-red-900 bg-red-950/40 p-4 text-sm text-red-300">
                            {error}
                        </p>
                    )}

                    <div className="flex flex-wrap gap-3">
                        <button
                            type="submit"
                            disabled={loading}
                            className="rounded-lg bg-white px-6 py-3 font-semibold !text-black disabled:opacity-50"
                        >
                            {loading
                                ? "Saving..."
                                : isEditing
                                    ? "Save changes"
                                    : "Create product"}
                        </button>

                        <Link
                            href="/admin/products"
                            className="rounded-lg border border-neutral-700 px-6 py-3 text-neutral-300"
                        >
                            Cancel
                        </Link>
                    </div>
                </form>
            </div>
        </main>
    );
}
