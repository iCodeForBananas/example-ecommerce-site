import "server-only";
import { cookies } from "next/headers";
import { getCart } from "./shopify";

export const CART_COOKIE = "cartId";

/** The visitor's Shopify cart, or null if they have none yet. */
export async function readCart() {
  const cartId = (await cookies()).get(CART_COOKIE)?.value;
  if (!cartId) return null;
  return getCart(cartId);
}
