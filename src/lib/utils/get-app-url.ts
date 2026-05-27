export function getAppUrl() {
    const appUrl =
        process.env.APP_URL ||
        process.env.NEXTAUTH_URL ||
        "http://localhost:3000";

    return appUrl.replace(/\/$/, ""); // Remove trailing slash if exists
}

export function getAssetQrUrl(token: string) {
    return `${getAppUrl()}/qr/scan/${encodeURIComponent(token)}`;
}

export function getPublicAssetQrUrl(token : string) {
    return `${getAppUrl()}/public/assets/${encodeURIComponent(token)}`;
}

export function getPublicTransferDocumentUrl(token : string) {
    return `${getAppUrl()}/documents/transfers/${encodeURIComponent(token)}`;
}