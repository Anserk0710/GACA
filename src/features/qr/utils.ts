export function extractAssetQrToken(value: string) {
    const trimmed = value.trim();

    if (!trimmed) {
        return "";
    }

    try {
        const url = new URL(trimmed);
        const parts = url.pathname.split("/").filter(Boolean);

        const scanIndex = parts.findIndex((part) => part === "scan");

        if (scanIndex >= 0 && parts[scanIndex + 1]) {
            return decodeURIComponent(parts[scanIndex + 1]);
        }

        const publicAssetIndex = parts.findIndex((part) => part === "assets");

        if (
            publicAssetIndex >= 0 &&
            parts[publicAssetIndex - 1] === "public" &&
            parts[publicAssetIndex + 1]
        ) {
            return decodeURIComponent(parts[publicAssetIndex + 1]);
        }
    } catch {
        // Not a full URL. Continue with regex/raw fallback.
    }

    const oldRouteMatch = trimmed.match(/\/qr\/scan\/([^/?#]+)/);
    if (oldRouteMatch?.[1]) {
        return decodeURIComponent(oldRouteMatch[1]);
    }

    const publicRouteMatch = trimmed.match(/\/public\/assets\/([^/?#]+)/);
    if (publicRouteMatch?.[1]) {
        return decodeURIComponent(publicRouteMatch[1]);
    }

    return trimmed
}