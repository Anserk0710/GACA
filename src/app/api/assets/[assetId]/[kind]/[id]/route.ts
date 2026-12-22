import { readFile } from "node:fs/promises";
import { auth } from "@/auth";
import { hasPermission } from "@/features/auth/permissions";
import { assetFilePath, fileExtension } from "@/features/assets/files";
import { db } from "@/lib/prisma/db";
import { notFound } from "next/navigation";

export async function GET(
  _request: Request,
  {
    params,
  }: { params: Promise<{ assetId: string; kind: string; id: string }> },
) {
  const session = await auth();
  if (!session?.user) return new Response(null, { status: 401 });
  if (!hasPermission(session.user.role, "assets_view_all"))
    return new Response(null, { status: 403 });

  const { assetId, kind, id } = await params;
  if (kind !== "photos" && kind !== "documents") notFound();
  const query = {
    where: { id, assetId },
    select: { storagePath: true, mimeType: true },
  };
  const file =
    kind === "photos"
      ? await db.assetPhoto.findFirst(query)
      : await db.assetDocument.findFirst(query);
  if (!file) notFound();
  const bytes = await readFile(
    assetFilePath(assetId, kind, file.storagePath),
  ).catch((error) => {
    if (error.code === "ENOENT") notFound();
    throw error;
  });
  const ext = fileExtension(bytes, file.mimeType, kind);
  if (!ext) notFound();
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": file.mimeType,
      "Content-Disposition": `${kind === "photos" ? "inline" : "attachment"}; filename="${id}.${ext}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
