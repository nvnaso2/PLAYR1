import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { and, eq, inArray, isNull, or } from "drizzle-orm";
import { createServer } from "vite";
import { db, pool } from "../server/db";
import { drills, type Drill } from "../shared/schema";
import { DRILL_TAG_CATALOG_IDS } from "../client/src/lib/drill-tag-catalog";

const OUTPUT_DIRECTORY = path.resolve("generated-artifacts/drill-catalog-printout");
const HTML_PATH = path.join(OUTPUT_DIRECTORY, "drills-still-needing-videos.html");
const PDF_PATH = path.join(OUTPUT_DIRECTORY, "PLAYR1-Drills-Still-Need-Videos.pdf");
const CHROMIUM_PATH = process.env.CHROMIUM_PATH || "/repl/tools/bin/chromium";
const CARDS_PER_PAGE = 12;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function hasAttachedVideo(drill: Pick<Drill, "videoUrl" | "videoLibraryId" | "drillVariations">): boolean {
  if (drill.videoUrl?.trim() || drill.videoLibraryId) return true;
  const variations = drill.drillVariations ?? [];
  return variations.length > 0 && variations.every((variation) => Boolean(variation.videoUrl?.trim()));
}

async function main() {
  let vite: Awaited<ReturnType<typeof createServer>> | undefined;
  try {
    const records = await db.select({
      id: drills.id,
      title: drills.title,
      diagramData: drills.diagramData,
      videoUrl: drills.videoUrl,
      videoLibraryId: drills.videoLibraryId,
      tagReviewNeeds: drills.tagReviewNeeds,
      drillVariations: drills.drillVariations,
    }).from(drills).where(and(
      inArray(drills.id, [...DRILL_TAG_CATALOG_IDS]),
      isNull(drills.userId),
      or(eq(drills.isAiGenerated, false), isNull(drills.isAiGenerated)),
    ));

    if (records.length !== DRILL_TAG_CATALOG_IDS.size) {
      throw new Error(`Expected ${DRILL_TAG_CATALOG_IDS.size} catalog drills, found ${records.length}.`);
    }

    const flaggedWithVideo = records.filter((drill) =>
      drill.tagReviewNeeds.includes("video") && hasAttachedVideo(drill),
    );
    const outstanding = records
      .filter((drill) => drill.tagReviewNeeds.includes("video") && !hasAttachedVideo(drill))
      .sort((a, b) => a.title.localeCompare(b.title));

    if (outstanding.some((drill) => !drill.diagramData)) {
      throw new Error("At least one drill needing a video has no diagram to print.");
    }
    if (!outstanding.length) {
      throw new Error("No drills are currently marked as needing videos.");
    }

    vite = await createServer({ server: { middlewareMode: true }, appType: "custom" });
    const { DrillDiagramPreview } = await vite.ssrLoadModule("/src/components/drill-diagram-preview.tsx");
    const assetDataCache = new Map<string, string>();

    const inlineDiagramAssets = async (svg: string) => {
      const assets = Array.from(svg.matchAll(/href="([^"]+)"/g), (match) => match[1])
        .filter((href) => href.startsWith("/src/assets/"));
      for (const href of assets) {
        let dataUrl = assetDataCache.get(href);
        if (!dataUrl) {
          const filePath = path.resolve("client", href.slice(1));
          const extension = path.extname(filePath).toLowerCase();
          const mimeType = extension === ".png" ? "image/png" : extension === ".jpg" || extension === ".jpeg" ? "image/jpeg" : "image/svg+xml";
          const base64 = (await fs.readFile(filePath)).toString("base64");
          dataUrl = `data:${mimeType};base64,${base64}`;
          assetDataCache.set(href, dataUrl);
        }
        svg = svg.replaceAll(`href="${href}"`, `href="${dataUrl}"`);
      }
      return svg;
    };

    const cardMarkup = await Promise.all(outstanding.map(async (drill) => {
      const rendered = renderToStaticMarkup(React.createElement(DrillDiagramPreview, {
        diagramData: drill.diagramData,
      }));
      const diagram = await inlineDiagramAssets(rendered);
      return `<article class="card"><div class="diagram">${diagram}</div><h2 class="title">${escapeHtml(drill.title)}</h2></article>`;
    }));

    const pages: string[] = [];
    for (let index = 0; index < cardMarkup.length; index += CARDS_PER_PAGE) {
      const pageCards = cardMarkup.slice(index, index + CARDS_PER_PAGE).join("");
      const pageNumber = pages.length + 1;
      pages.push(`<section class="sheet"><header class="page-header"><span>PLAYR1 · DRILL CARDS</span><span>${pageNumber}</span></header><div class="grid">${pageCards}</div></section>`);
    }

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>PLAYR1 Drill Cards</title>
  <style>
    * { box-sizing: border-box; }
    @page { size: letter; margin: 0.35in; }
    html, body { margin: 0; padding: 0; color: #111; font-family: Arial, Helvetica, sans-serif; }
    .sheet { display: flex; width: 7.8in; height: 10.3in; flex-direction: column; break-after: page; page-break-after: always; }
    .sheet:last-child { break-after: auto; page-break-after: auto; }
    .page-header { display: flex; height: 0.27in; flex: 0 0 0.27in; align-items: flex-start; justify-content: space-between; border-bottom: 1px solid #d4d4d4; margin-bottom: 0.11in; font-size: 8pt; font-weight: 700; letter-spacing: 0.08em; }
    .grid { display: grid; min-height: 0; flex: 1; grid-template-columns: repeat(3, minmax(0, 1fr)); grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 0.12in; }
    .card { display: flex; min-width: 0; min-height: 0; flex-direction: column; overflow: hidden; border: 1px dashed #858585; padding: 0.08in; break-inside: avoid; page-break-inside: avoid; }
    .diagram { min-height: 0; flex: 1; }
    .diagram svg { display: block; width: 100%; height: 100%; }
    .title { display: flex; min-height: 0.38in; flex: 0 0 0.38in; align-items: center; justify-content: center; margin: 0; text-align: center; font-size: 10.5pt; line-height: 1.15; }
  </style>
</head>
<body>${pages.join("")}</body>
</html>`;

    await fs.writeFile(HTML_PATH, html, "utf8");
    const result = spawnSync(CHROMIUM_PATH, [
      "--headless",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--no-first-run",
      "--no-pdf-header-footer",
      `--print-to-pdf=${PDF_PATH}`,
      pathToFileURL(HTML_PATH).href,
    ], { encoding: "utf8", timeout: 120_000 });

    if (result.error) throw result.error;
    if (result.status !== 0) {
      throw new Error(`Chromium failed to create the PDF: ${result.stderr || result.stdout}`);
    }

    const pdfStats = await fs.stat(PDF_PATH);
    console.log(`Catalog drills: ${records.length}`);
    console.log(`Drills still needing videos: ${outstanding.length}`);
    if (flaggedWithVideo.length) {
      console.log(`Video flags with an existing attachment (excluded): ${flaggedWithVideo.map((drill) => drill.title).join(", ")}`);
    }
    console.log(`Created ${PDF_PATH} (${Math.round(pdfStats.size / 1024)} KB).`);
  } finally {
    if (vite) await vite.close();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
