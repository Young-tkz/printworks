import { createClient } from "./client";

const BUCKET = "product-images";

const ALLOWED_TYPES = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/avif",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024;

export async function uploadProductImage(file) {
    if (!ALLOWED_TYPES.includes(file.type)) {
        throw new Error(
            "Only JPEG, PNG, WebP and AVIF images are allowed."
        );
    }

    if (file.size > MAX_FILE_SIZE) {
        throw new Error("Image must be smaller than 5 MB.");
    }

    const supabase = createClient();

    const extension =
        file.name.split(".").pop()?.toLowerCase() || "jpg";

    const filePath = `products/${crypto.randomUUID()}.${extension}`;

    const { data, error } = await supabase.storage
        .from(BUCKET)
        .upload(filePath, file, {
            cacheControl: "3600",
            upsert: false,
            contentType: file.type,
        });

    if (error) throw error;

    const { data: publicUrlData } = supabase.storage
        .from(BUCKET)
        .getPublicUrl(data.path);

    return {
        path: data.path,
        url: publicUrlData.publicUrl,
    };
}

export async function deleteProductImage(path) {
    const supabase = createClient();

    const { error } = await supabase.storage
        .from(BUCKET)
        .remove([path]);

    if (error) throw error;
}