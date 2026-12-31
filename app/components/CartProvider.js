
"use client";

import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

const CartContext = createContext(null);
const CART_STORAGE_KEY = "printworks-cart";

export function CartProvider({ children }) {
    const [items, setItems] = useState([]);
    const [hydrated, setHydrated] = useState(false);

    useEffect(() => {
        try {
            const savedCart = localStorage.getItem(CART_STORAGE_KEY);

            if (savedCart) {
                const parsedCart = JSON.parse(savedCart);

                if (Array.isArray(parsedCart)) {
                    setItems(
                        parsedCart.filter(
                            (item) =>
                                item &&
                                typeof item.productId === "string" &&
                                typeof item.size === "string" &&
                                Number.isInteger(Number(item.quantity)) &&
                                Number(item.quantity) > 0
                        )
                    );
                }
            }
        } catch (error) {
            console.error("Could not load cart:", error);
        } finally {
            setHydrated(true);
        }
    }, []);

    useEffect(() => {
        if (hydrated) {
            localStorage.setItem(
                CART_STORAGE_KEY,
                JSON.stringify(items)
            );
        }
    }, [items, hydrated]);

    const addItem = useCallback(
        (product, size, quantity = 1) => {
            const stock = Math.max(0, Number(product.stock ?? 0));
            const amount = Number(quantity);

            if (!size || stock <= 0) {
                return {
                    success: false,
                    error: "This product is out of stock.",
                };
            }

            if (!Number.isInteger(amount) || amount < 1) {
                return {
                    success: false,
                    error: "Invalid quantity.",
                };
            }

            const existing = items.find(
                (item) =>
                    item.productId === product.id &&
                    item.size === size
            );

            const currentQuantity = existing
                ? Number(existing.quantity)
                : 0;

            if (currentQuantity + amount > stock) {
                return {
                    success: false,
                    error: `Only ${Math.max(
                        0,
                        stock - currentQuantity
                    )} additional item(s) available.`,
                };
            }

            if (existing) {
                setItems((currentItems) =>
                    currentItems.map((item) =>
                        item.productId === product.id &&
                        item.size === size
                            ? {
                                ...item,
                                quantity: item.quantity + amount,
                                stock,
                            }
                            : item
                    )
                );
            } else {
                setItems((currentItems) => [
                    ...currentItems,
                    {
                        productId: product.id,
                        name: product.name,
                        slug: product.slug,
                        imageUrl: product.image_url,
                        price: Number(product.price),
                        currency: product.currency || "INR",
                        size,
                        quantity: amount,
                        stock,
                    },
                ]);
            }

            return { success: true };
        },
        [items]
    );

    const updateQuantity = useCallback(
        (productId, size, quantity) => {
            const amount = Number(quantity);

            setItems((currentItems) =>
                currentItems
                    .map((item) => {
                        if (
                            item.productId !== productId ||
                            item.size !== size
                        ) {
                            return item;
                        }

                        const stock = Math.max(
                            0,
                            Number(item.stock ?? 0)
                        );

                        return {
                            ...item,
                            quantity: Math.min(
                                stock,
                                Math.max(0, Number.isInteger(amount) ? amount : 1)
                            ),
                        };
                    })
                    .filter((item) => item.quantity > 0)
            );
        },
        []
    );

    const removeItem = useCallback((productId, size) => {
        setItems((currentItems) =>
            currentItems.filter(
                (item) =>
                    !(
                        item.productId === productId &&
                        item.size === size
                    )
            )
        );
    }, []);

    const clearCart = useCallback(() => {
        setItems([]);
    }, []);

    const itemCount = items.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const subtotal = items.reduce(
        (total, item) => total + item.price * item.quantity,
        0
    );

    const value = useMemo(
        () => ({
            items,
            hydrated,
            itemCount,
            subtotal,
            addItem,
            updateQuantity,
            removeItem,
            clearCart,
        }),
        [
            items,
            hydrated,
            itemCount,
            subtotal,
            addItem,
            updateQuantity,
            removeItem,
            clearCart,
        ]
    );

    return (
        <CartContext.Provider value={value}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);

    if (!context) {
        throw new Error("useCart must be used inside CartProvider.");
    }

    return context;
}
