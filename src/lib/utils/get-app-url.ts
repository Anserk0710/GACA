function publicOrigin() {
  const { NEXT_PUBLIC_APP_URL, NODE_ENV } = process.env;
  const address = NEXT_PUBLIC_APP_URL?.trim() ?? "";
  if (!address && NODE_ENV !== "production") return "http://localhost:3000";
  if (!/^https?:\/\//i.test(address) || !URL.canParse(address))
    throw new Error("QR_PUBLIC_URL_INVALID");
  const url = new URL(address);
  if (
    url.href !== url.origin + "/" ||
    (NODE_ENV === "production" &&
      /^(localhost\.?|127\..*|0\.0\.0\.0|\[::1\])$/.test(url.hostname))
  )
    throw new Error("QR_PUBLIC_URL_INVALID");
  return url.origin;
}

export function getPublicAssetQrUrl(token: string) {
  return `${publicOrigin()}/public/assets/${encodeURIComponent(token)}`;
}

export function getAssetQrLabelUrl(stored: string) {
  const path = stored.match(/\/(?:public\/assets|qr\/scan)\/[^/?#]+$/)?.[0];
  return path ? publicOrigin() + path : stored;
}
