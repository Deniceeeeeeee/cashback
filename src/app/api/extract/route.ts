import { NextResponse } from "next/server";
import { getOcrProvider } from "@/lib/providers/ocr";

const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"]);

export async function POST(request: Request) {
  const formData = await request.formData();
  const files = formData.getAll("screenshots").filter((item): item is File => item instanceof File);
  const maxBytes = Number(process.env.UPLOAD_MAX_BYTES ?? 8_388_608);

  if (files.length < 1 || files.length > 2) {
    return NextResponse.json({ error: "Upload one or two screenshots." }, { status: 400 });
  }

  for (const file of files) {
    if (!allowedTypes.has(file.type)) return NextResponse.json({ error: "Only PNG, JPEG, WEBP, HEIC, and HEIF images are accepted." }, { status: 400 });
    if (file.size > maxBytes) return NextResponse.json({ error: "Screenshot file is too large." }, { status: 400 });
  }

  try {
    const extraction = await getOcrProvider().extract(files);
    return NextResponse.json({ extraction, temporaryFilesDeleted: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Extraction failed" }, { status: 502 });
  }
}
