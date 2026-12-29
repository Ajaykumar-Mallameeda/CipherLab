import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const root = process.argv.includes("--reconstructed")
  ? "docs/verification/p1x/reconstructed/journey"
  : "docs/verification/p1x/baseline";
const review = root + "/review";
await mkdir(review, { recursive: true });
const names = (await readdir(root + "/comparisons")).filter((name) => name.endsWith(".png"));
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  for (const side of ["original", "current"]) {
    await page.goto(pathToFileURL(resolve(root + "/motion/" + side + "-journey.webm")).href);
    await page.locator("video").evaluate(async (video) => {
      if (video.readyState < 2) await new Promise((done) => video.addEventListener("loadeddata", done, { once: true }));
      video.pause();
      const seeked = new Promise((done) => video.addEventListener("seeked", done, { once: true }));
      video.currentTime = video.duration < 4 ? video.duration / 2 : 4;
      await seeked;
    });
    await page.locator("video").screenshot({ path: review + "/" + side + "-recording-frame.png" });
  }
  await page.goto("about:blank");
  for (let index = 0; index < names.length; index += 6) {
    const files = names.slice(index, index + 6);
    const images = await Promise.all(files.map(async (name) => ({
      name, src: "data:image/png;base64," + await readFile(root + "/comparisons/" + name, "base64"),
    })));
    await page.setContent('<style>body{margin:0;background:#e8ebe6;font:14px Arial}main{display:grid;grid-template-columns:repeat(2,1fr);gap:12px;padding:12px}figure{margin:0}img{display:block;width:100%}figcaption{padding:5px}</style><main></main>');
    await page.locator("main").evaluate((main, images) => {
      for (const { name, src } of images) {
        const caption = document.createElement("figcaption");
        caption.textContent = name.replace(/\.png$/, "") + " | original / current";
        const image = new Image();
        image.src = src;
        const figure = document.createElement("figure");
        figure.append(caption, image);
        main.append(figure);
      }
    }, images);
    await page.evaluate(() => Promise.all([...document.images].map((image) => image.decode())));
    await page.locator("main").screenshot({ path: review + "/comparisons-" + String(index / 6 + 1).padStart(2, "0") + ".png" });
  }

  for (const name of ["dashboard", "lesson", "studio", "sandbox"]) {
    const images = await Promise.all(["original", "current"].map(async (side) => (
      "data:image/png;base64," + await readFile(root + "/" + side + "/" + name + ".png", "base64")
    )));
    const result = await page.evaluate(async (sources) => {
      const [original, current] = await Promise.all(sources.map(async (source) => {
        const image = new Image();
        image.src = source;
        await image.decode();
        return image;
      }));
      const canvas = document.createElement("canvas");
      canvas.width = original.width;
      canvas.height = original.height;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      context.drawImage(original, 0, 0);
      const initial = context.getImageData(0, 0, canvas.width, canvas.height);
      context.drawImage(current, 0, 0);
      const rendered = context.getImageData(0, 0, canvas.width, canvas.height);
      let changed = 0;
      for (let index = 0; index < initial.data.length; index += 4) {
        const delta = Math.max(...[0, 1, 2].map((channel) => Math.abs(initial.data[index + channel] - rendered.data[index + channel])));
        if (delta > 16) changed++;
        initial.data[index] = Math.min(255, delta * 2);
        initial.data[index + 1] = Math.round(delta / 3);
        initial.data[index + 2] = Math.round(delta / 3);
      }
      context.putImageData(initial, 0, 0);
      return { changed, pixels: canvas.width * canvas.height, png: canvas.toDataURL().split(",")[1] };
    }, images);
    await writeFile(review + "/" + name + "-difference.png", Buffer.from(result.png, "base64"));
    console.log(name, result.changed, "of", result.pixels, "pixels with channel difference >16");
  }
} finally {
  await browser.close();
}
