
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadProductImage } from "@/lib/supabase/storage";

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
];

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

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

    const [frontImage, setFrontImage] = useState(null);
    const [backImage, setBackImage] = useState(null);

    const [frontPreview, setFrontPreview] = useState(
        product?.image_url || ""
    );
    const [backPreview, setBackPreview] = useState("");

    const [existingImages, setExistingImages] = useState([]);
    const [isActive, setIsActive] = useState(product?.is_active ?? true);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Load existing product images when editing.
    useEffect(() => {
        if (!isEditing) return;

        let cancelled = false;

        async function loadImages() {
            const supabase = createClient();

            const { data, error: fetchError } = await supabase
                .from("product_images")
                .select("*")
                .eq("product_id", product.id)
                .order("display_order", { ascending: true });

            if (cancelled) return;

            if (fetchError) {
                setError("Could not load existing product images.");
                console.error("Image loading error:", fetchError);
                return;
            }

            const records = data || [];
            setExistingImages(records);

            const front = records.find((item) => item.is_primary) ||
                records.find((item) => item.display_order === 0);

            const back = records.find((item) => item.display_order === 1);

            if (front?.image_url) {
                setFrontPreview(front.image_url);
            }

            if (back?.image_url) {
                setBackPreview(back.image_url);
            }
        }

        loadImages();

        return () => {
            cancelled = true;
        };
    }, [isEditing, product?.id]);

    function handleImageChange(event, side) {
        const file = event.target.files?.[0];

        if (!file) return;

        if (!ALLOWED_TYPES.includes(file.type)) {
            setError("Unsupported image format.");
            event.target.value = "";
            return;
        }

        if (file.size > MAX_IMAGE_SIZE) {
            setError("Each image must be smaller than 5 MB.");
            event.target.value = "";
            return;
        }

        setError("");

        const previewUrl = URL.createObjectURL(file);

        if (side === "front") {
            setFrontImage(file);
            setFrontPreview(previewUrl);
        } else {
            setBackImage(file);
            setBackPreview(previewUrl);
        }
    }

    async function saveImage({
        supabase,
        productId,
        file,
        existingImage,
        displayOrder,
        isPrimary,
        productName,
    }) {
        if (!file) return null;

        const uploaded = await uploadProductImage(file);

        const imageData = {
            product_id: productId,
            image_url: uploaded.url,
            storage_path: uploaded.path,
            alt_text: `${productName} - ${isPrimary ? "Front" : "Back"} view`,
            display_order: displayOrder,
            is_primary: isPrimary,
        };

        if (existingImage) {
            const { error: updateError } = await supabase
                .from("product_images")
                .update(imageData)
                .eq("id", existingImage.id);

            if (updateError) {
                await supabase.storage
                    .from("product-images")
                    .remove([uploaded.path]);

                throw updateError;
            }

            if (
                existingImage.storage_path &&
                existingImage.storage_path !== uploaded.path
            ) {
                const { error: removeError } = await supabase.storage
                    .from("product-images")
                    .remove([existingImage.storage_path]);

                if (removeError) {
                    console.error("Could not remove old image:", removeError);
                }
            }
        } else {
            const { error: insertError } = await supabase
                .from("product_images")
                .insert(imageData);

            if (insertError) {
                await supabase.storage
                    .from("product-images")
                    .remove([uploaded.path]);

                throw insertError;
            }
        }

        return uploaded;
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

        if (!isEditing && !frontImage) {
            setError("Please select a front product image.");
            return;
        }

        setLoading(true);

        const supabase = createClient();
        const uploadedPaths = [];

        try {
            const productUpdates = {
                name: name.trim(),
                description: description.trim() || null,
                price: sellingPrice,
                compare_at_price: originalPrice,
                category: category.trim() || null,
                stock: stockQuantity,
                is_active: isActive,
            };

            let productId = product?.id;
            let existingFront = existingImages.find(
                (item) => item.is_primary
            ) || existingImages.find(
                (item) => item.display_order === 0
            );

            let existingBack = existingImages.find(
                (item) => item.display_order === 1
            );

            if (isEditing) {
                const { error: updateError } = await supabase
                    .from("products")
                    .update(productUpdates)
                    .eq("id", productId);

                if (updateError) throw updateError;
            } else {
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
                            currency: "INR",
                        })
                        .select()
                        .single();

                if (productError) throw productError;

                productId = createdProduct.id;
            }

            // Upload and save the front image.
            if (frontImage) {
                const uploaded = await saveImage({
                    supabase,
                    productId,
                    file: frontImage,
                    existingImage: existingFront,
                    displayOrder: 0,
                    isPrimary: true,
                    productName: name.trim(),
                });

                if (uploaded) {
                    uploadedPaths.push(uploaded.path);

                    const { error: productImageError } = await supabase
                        .from("products")
                        .update({ image_url: uploaded.url })
                        .eq("id", productId);

                    if (productImageError) throw productImageError;
                }
            }

            // Upload and save the back image.
            if (backImage) {
                const uploaded = await saveImage({
                    supabase,
                    productId,
                    file: backImage,
                    existingImage: existingBack,
                    displayOrder: 1,
                    isPrimary: false,
                    productName: name.trim(),
                });

                if (uploaded) {
                    uploadedPaths.push(uploaded.path);
                }
            }

            // Keep existing image records and update their alt text.
            if (isEditing && !frontImage) {
                const { error: altError } = await supabase
                    .from("product_images")
                    .update({
                        alt_text: `${name.trim()} - Front view`,
                    })
                    .eq("product_id", productId)
                    .eq("is_primary", true);

                if (altError) throw altError;
            }

            if (isEditing && !backImage && existingBack) {
                const { error: altError } = await supabase
                    .from("product_images")
                    .update({
                        alt_text: `${name.trim()} - Back view`,
                    })
                    .eq("id", existingBack.id);

                if (altError) throw altError;
            }

            // Keep the existing primary image as the product card image.
            if (!frontImage && !isEditing) {
                throw new Error("A front product image is required.");
            }

            router.push("/admin/products");
            router.refresh();
        } catch (err) {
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

                    {/* Product images */}
                    <section className="space-y-5 rounded-xl border border-neutral-800 bg-neutral-900 p-6">
                        <div>
                            <h2 className="text-lg font-semibold">
                                Product images
                            </h2>

                            <p className="mt-1 text-xs text-neutral-500">
                                Upload front and back views of your product.
                                The front image is used as the main catalogue image.
                            </p>
                        </div>

                        <div className="grid gap-6 sm:grid-cols-2">
                            {/* Front image */}
                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-neutral-300">
                                    Front image *
                                </label>

                                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg border border-neutral-700 bg-neutral-950">
                                    {frontPreview ? (
                                        <img
                                            src={frontPreview}
                                            alt="Front product preview"
                                            className="h-full w-full object-contain"
                                        />
                                    ) : (
                                        <span className="text-xs text-neutral-500">
                                            FRONT IMAGE PREVIEW
                                        </span>
                                    )}
                                </div>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                    onChange={(e) => handleImageChange(e, "front")}
                                    className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-black"
                                />
                            </div>

                            {/* Back image */}
                            <div className="space-y-3">
                                <label className="block text-sm font-medium text-neutral-300">
                                    Back image
                                </label>

                                <div className="flex aspect-[3/4] items-center justify-center overflow-hidden rounded-lg border border-neutral-700 bg-neutral-950">
                                    {backPreview ? (
                                        <img
                                            src={backPreview}
                                            alt="Back product preview"
                                            className="h-full w-full object-contain"
                                        />
                                    ) : (
                                        <span className="text-xs text-neutral-500">
                                            BACK IMAGE PREVIEW
                                        </span>
                                    )}
                                </div>

                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/avif"
                                    onChange={(e) => handleImageChange(e, "back")}
                                    className="block w-full text-xs text-neutral-400 file:mr-3 file:rounded-md file:border-0 file:bg-white file:px-3 file:py-2 file:text-xs file:font-semibold file:text-black"
                                />
                            </div>
                        </div>

                        <p className="text-xs text-neutral-500">
                            JPEG, PNG, WebP or AVIF. Maximum 5 MB per image.
                            {isEditing && " Leave an image empty to keep the existing one."}
                        </p>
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
