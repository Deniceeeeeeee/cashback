#!/usr/bin/env node

const path = require("path");
const { createWorker } = require("tesseract.js");

async function main() {
  const imagePath = process.argv[2];
  if (!imagePath) throw new Error("Image path is required.");

  const cwd = process.cwd();
  const worker = await createWorker("eng", 1, {
    langPath: path.join(cwd, "ocr-data"),
    cachePath: "/tmp"
  });

  try {
    const result = await worker.recognize(imagePath);
    process.stdout.write(JSON.stringify({
      text: result.data.text,
      confidence: result.data.confidence
    }));
  } finally {
    await worker.terminate();
  }
}

main().catch((error) => {
  process.stderr.write(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
