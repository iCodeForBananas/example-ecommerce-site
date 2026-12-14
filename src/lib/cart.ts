"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { addCartLine, createCart, getCart, removeCartLine, updateCartLine } from "./shopify";

import { CART_COOKIE } from "./cart-cookie";

async function ensureCartId() {
  const jar = await cookies();
  const existing = jar.get(CART_COOKIE)?.value;
  if (existing && (await getCart(existing))) return existing;

  const cart = await createCart();
  jar.set(CART_COOKIE, cart.id, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return cart.id;
}

export async function addToCart(formData: FormData) {
  const variantId = String(formData.get("variantId") ?? "");
  if (!variantId.startsWith("gid://shopify/ProductVariant/")) throw new Error("Invalid variant");
  await addCartLine(await ensureCartId(), variantId, 1);
  refresh();
}

export async function setLineQuantity(formData: FormData) {
  const cartId = (await cookies()).get(CART_COOKIE)?.value;
  if (!cartId) return;
  const lineId = String(formData.get("lineId") ?? "");
  const quantity = Math.max(0, Math.min(99, Number(formData.get("quantity")) || 0));
  if (quantity === 0) await removeCartLine(cartId, lineId);
  else await updateCartLine(cartId, lineId, quantity);
  refresh();
}
