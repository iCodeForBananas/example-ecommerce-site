import "server-only";
import { cacheLife, cacheTag } from "next/cache";

// Shopify Storefront API client.
// Set SHOPIFY_STORE_DOMAIN (e.g. "your-store.myshopify.com") and
// SHOPIFY_STOREFRONT_ACCESS_TOKEN to use your own store. Without them the app
// reads Shopify's public sample store at mock.shop, so it runs out of the box.
const API_VERSION = "2025-01";
const domain = process.env.SHOPIFY_STORE_DOMAIN;
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;

const endpoint = domain
  ? `https://${domain.replace(/^https?:\/\//, "")}/api/${API_VERSION}/graphql.json`
  : "https://mock.shop/api";

export const usingSampleStore = !domain;

export type Money = { amount: string; currencyCode: string };
export type Image = { url: string; altText: string | null; width: number; height: number };
export type Variant = {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
};
export type Product = {
  id: string;
  handle: string;
  title: string;
  description: string;
  featuredImage: Image | null;
  priceRange: { minVariantPrice: Money };
  variants: Variant[];
};
export type CartLine = {
  id: string;
  quantity: number;
  cost: { totalAmount: Money };
  merchandise: {
    id: string;
    title: string;
    product: { handle: string; title: string; featuredImage: Image | null };
  };
};
export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  cost: { subtotalAmount: Money };
  lines: CartLine[];
};

type Edges<T> = { edges: { node: T }[] };
const nodes = <T,>(c: Edges<T>) => c.edges.map((e) => e.node);

async function shopifyFetch<T>(query: string, variables?: Record<string, unknown>): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (token) headers["X-Shopify-Storefront-Access-Token"] = token;

  const res = await fetch(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Shopify request failed: ${res.status} ${res.statusText}`);
  const json = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (json.errors?.length) throw new Error(`Shopify error: ${json.errors.map((e) => e.message).join("; ")}`);
  return json.data as T;
}

const IMAGE = `url altText width height`;
const MONEY = `amount currencyCode`;
const PRODUCT = `
  id handle title description
  featuredImage { ${IMAGE} }
  priceRange { minVariantPrice { ${MONEY} } }
  variants(first: 50) { edges { node { id title availableForSale price { ${MONEY} } } } }
`;
const CART = `
  id checkoutUrl totalQuantity
  cost { subtotalAmount { ${MONEY} } }
  lines(first: 100) { edges { node {
    id quantity
    cost { totalAmount { ${MONEY} } }
    merchandise { ... on ProductVariant {
      id title
      product { handle title featuredImage { ${IMAGE} } }
    } }
  } } }
`;

type RawProduct = Omit<Product, "variants"> & { variants: Edges<Variant> };
const toProduct = (p: RawProduct): Product => ({ ...p, variants: nodes(p.variants) });
type RawCart = Omit<Cart, "lines"> & { lines: Edges<CartLine> };
const toCart = (c: RawCart): Cart => ({ ...c, lines: nodes(c.lines) });

// ---- Catalog (cached; refreshed hourly or via revalidateTag("products")) ----

export async function getProducts(): Promise<Product[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  const data = await shopifyFetch<{ products: Edges<RawProduct> }>(
    `query { products(first: 24, sortKey: BEST_SELLING) { edges { node { ${PRODUCT} } } } }`,
  );
  return nodes(data.products).map(toProduct);
}

export async function getProduct(handle: string): Promise<Product | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("products");
  const data = await shopifyFetch<{ product: RawProduct | null }>(
    `query ($handle: String!) { product(handle: $handle) { ${PRODUCT} } }`,
    { handle },
  );
  return data.product ? toProduct(data.product) : null;
}

// ---- Cart (per visitor; never cached) ----

type UserErrors = { userErrors: { message: string }[] };
function check(r: UserErrors) {
  if (r.userErrors.length) throw new Error(r.userErrors.map((e) => e.message).join("; "));
}

export async function getCart(cartId: string): Promise<Cart | null> {
  const data = await shopifyFetch<{ cart: RawCart | null }>(
    `query ($id: ID!) { cart(id: $id) { ${CART} } }`,
    { id: cartId },
  );
  return data.cart ? toCart(data.cart) : null;
}

export async function createCart(): Promise<Cart> {
  const data = await shopifyFetch<{ cartCreate: UserErrors & { cart: RawCart } }>(
    `mutation { cartCreate(input: {}) { cart { ${CART} } userErrors { message } } }`,
  );
  check(data.cartCreate);
  return toCart(data.cartCreate.cart);
}

export async function addCartLine(cartId: string, merchandiseId: string, quantity = 1) {
  const data = await shopifyFetch<{ cartLinesAdd: UserErrors }>(
    `mutation ($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) { userErrors { message } }
    }`,
    { cartId, lines: [{ merchandiseId, quantity }] },
  );
  check(data.cartLinesAdd);
}

export async function updateCartLine(cartId: string, lineId: string, quantity: number) {
  const data = await shopifyFetch<{ cartLinesUpdate: UserErrors }>(
    `mutation ($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
      cartLinesUpdate(cartId: $cartId, lines: $lines) { userErrors { message } }
    }`,
    { cartId, lines: [{ id: lineId, quantity }] },
  );
  check(data.cartLinesUpdate);
}

export async function removeCartLine(cartId: string, lineId: string) {
  const data = await shopifyFetch<{ cartLinesRemove: UserErrors }>(
    `mutation ($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { userErrors { message } }
    }`,
    { cartId, lineIds: [lineId] },
  );
  check(data.cartLinesRemove);
}

export function formatMoney({ amount, currencyCode }: Money) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currencyCode }).format(
    Number(amount),
  );
}
