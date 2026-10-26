import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { mkdtemp, rm, writeFile } from "fs/promises";
import { tmpdir } from "os";
import path from "path";
import { createWorker } from "tesseract.js";
import { parseTransactionPhotoText } from "@/lib/ocr/simple-transaction-parser";

export const runtime = "nodejs";
export const maxDuration = 60;

const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp"]);
const tesseractWorkerPath = path.join(process.cwd(), "node_modules", "tesseract.js", "src", "worker-script", "node", "index.js");
const tesseractCorePath = path.join(process.cwd(), "node_modules", "tesseract.js-core");

function extensionForType(type: string) {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

async function readImageText(imagePath: string) {
  const worker = await createWorker("eng", 1, {
    workerPath: tesseractWorkerPath,
    langPath: path.join(process.cwd(), "ocr-data"),
    corePath: tesseractCorePath,
    cachePath: tmpdir()
  });

  try {
    const result = await worker.recognize(imagePath);
    return {
      text: result.data.text,
      confidence: result.data.confidence
    };
  } finally {
    await worker.terminate();
  }
}

export async function POST(request: Request) {
  const formData = await request.formData();
  const file = formData.get("photo");
  const maxBytes = Number(process.env.UPLOAD_MAX_BYTES ?? 8_388_608);

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Upload one transaction photo." }, { status: 400 });
  }

  if (!allowedTypes.has(file.type)) {
    return NextResponse.json({ error: "Only PNG, JPEG, and WEBP images are supported for OCR." }, { status: 400 });
  }

  if (file.size > maxBytes) {
    return NextResponse.json({ error: "Photo is too large." }, { status: 400 });
  }

  try {
    const bytes = Buffer.from(await file.arrayBuffer());
    const dir = await mkdtemp(path.join(tmpdir(), "flowback-ocr-"));
    const imagePath = path.join(dir, `${randomUUID()}.${extensionForType(file.type)}`);
    try {
      await writeFile(imagePath, bytes);
      const result = await readImageText(imagePath);
      const parsed = parseTransactionPhotoText(result.text, result.confidence);
      return NextResponse.json({ parsed, temporaryFileDeleted: true });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not read this photo." },
      { status: 502 }
    );
  }
}
