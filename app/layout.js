
import { IBM_Plex_Mono } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/app/components/CartProvider";

const plexMono = IBM_Plex_Mono({
    variable: "--font-plex-mono",
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
});

export const metadata = {
    title: "PRINTWORKS — Shop",
    description: "PW official online store.",
};

export default function RootLayout({ children }) {
    return (
        <html lang="en">
        <body className={`${plexMono.variable} antialiased`}>
        <CartProvider>
            {children}
        </CartProvider>
        </body>
        </html>
    );
}
