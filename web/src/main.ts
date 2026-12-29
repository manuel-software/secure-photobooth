// The browser demo: camera, sample photo or a picture from the device, the app's
// stickers, and the app's own Python compositor (see python.ts). Nothing leaves
// the device: there is no server here, only static files.
import { Camera, CaptureError, cameraSupport } from "@manuel-software/capture";
import { loadBooth, type Booth } from "./python";

declare const STICKERS: [string, string][]; // [key, label] from app/frames.py, put in by build.mjs
declare const PY_FILES: string[];

const W = 640;
const H = 480; // the stickers are 640x480, so the photo is cut to 4:3 at that size

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const video = $<HTMLVideoElement>("camera");
const still = $<HTMLImageElement>("still");
const status = $("status");
const stage = $("stage");
const captureBtn = $<HTMLButtonElement>("capture");
const gifBtn = $<HTMLButtonElement>("gif");
const flipBtn = $<HTMLButtonElement>("flip");
const results = $("results");
const camera = new Camera(video, { facing: "user" });

let booth: Booth | null = null;
let source: "camera" | "still" | null = null;
let count = 0;

const say = (text: string) => (status.textContent = text);
const chosen = () =>
  [...document.querySelectorAll<HTMLInputElement>("input[name=sticker]")].filter((b) => b.checked).map((b) => b.value);

function refresh() {
  const ready = booth !== null && source !== null;
  captureBtn.disabled = !ready;
  gifBtn.disabled = !ready || source !== "camera";
  stage.classList.toggle("empty", source === null);
  for (const b of document.querySelectorAll<HTMLInputElement>("input[name=sticker]")) {
    document.getElementById(`over-${b.value}`)!.hidden = !b.checked;
  }
}

/** The part of the picture the stage shows (a centred 4:3 cut), as PNG bytes at 640x480. */
async function frame(): Promise<Uint8Array> {
  const el = source === "camera" ? video : still;
  const w = source === "camera" ? video.videoWidth : still.naturalWidth;
  const h = source === "camera" ? video.videoHeight : still.naturalHeight;
  const k = Math.min(w / W, h / H);
  const sw = W * k;
  const sh = H * k;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  if (source === "camera" && camera.facing === "user") {
    ctx.translate(W, 0); // the front camera is shown as a mirror, so keep the picture that way
    ctx.scale(-1, 1);
  }
  ctx.drawImage(el, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, W, H);
  const blob = await new Promise<Blob>((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error("canvas"))), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

function show(data: Uint8Array, kind: "png" | "gif") {
  count += 1;
  const url = URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: `image/${kind}` }));
  const li = document.createElement("li");
  li.dataset.testid = "demo-result";
  const img = document.createElement("img");
  img.src = url;
  img.alt = kind === "gif" ? `GIF ${count}` : `Picture ${count}`;
  const a = document.createElement("a");
  a.href = url;
  a.download = `photo-booth-${count}.${kind}`;
  a.textContent = kind === "gif" ? "Save GIF" : "Save picture";
  a.className = "button";
  a.dataset.testid = kind === "gif" ? "demo-save-gif" : "demo-save-png";
  li.append(img, a);
  results.prepend(li);
  $("results-empty").hidden = true;
}

async function useStill(url: string, label: string) {
  camera.close();
  video.hidden = true;
  flipBtn.hidden = true;
  still.src = url;
  await still.decode();
  still.hidden = false;
  source = "still";
  say(booth ? `${label}. Pick stickers, then Capture.` : `${label}. The compositor is still loading.`);
  refresh();
}

$("open-camera").addEventListener("click", async () => {
  try {
    say("Asking for the camera…");
    await camera.start();
    still.hidden = true;
    video.hidden = false;
    video.classList.toggle("mirror", camera.facing === "user");
    source = "camera";
    flipBtn.hidden = !(await camera.canFlip());
    say("Camera on. It stays on this device.");
  } catch (e) {
    const code = e instanceof CaptureError ? e.code : "unsupported";
    say(
      {
        insecure: "The camera needs https. Use the sample photo or a picture instead.",
        denied: "The camera was not allowed. Use the sample photo or a picture instead.",
        missing: "No camera found. Use the sample photo or a picture instead.",
        busy: "Another app is using the camera.",
        unsupported: "This browser can't open the camera here. Use the sample photo or a picture instead.",
      }[code],
    );
  }
  refresh();
});

flipBtn.addEventListener("click", async () => {
  await camera.flip().catch(() => {});
  video.classList.toggle("mirror", camera.facing === "user");
});

$("use-sample").addEventListener("click", () => useStill("sample.png", "Sample photo"));

$<HTMLInputElement>("pick").addEventListener("change", (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) void useStill(URL.createObjectURL(file), "Your picture (it stays here)");
});

for (const b of document.querySelectorAll<HTMLInputElement>("input[name=sticker]")) b.addEventListener("change", refresh);

captureBtn.addEventListener("click", async () => {
  if (!booth) return;
  captureBtn.disabled = true;
  say("Putting the stickers on…");
  try {
    show(booth.picture(await frame(), chosen()), "png");
    say("Done. Save it, or capture another.");
  } catch (e) {
    say(`That didn't work: ${(e as Error).message}`);
  }
  refresh();
});

gifBtn.addEventListener("click", async () => {
  if (!booth) return;
  gifBtn.disabled = captureBtn.disabled = true;
  const snaps: Uint8Array[] = [];
  for (let i = 1; i <= 3; i += 1) {
    say(`Snap ${i} of 3`);
    stage.classList.add("flash");
    snaps.push(await frame());
    await new Promise((r) => setTimeout(r, 600));
    stage.classList.remove("flash");
  }
  say("Making the GIF…");
  await new Promise((r) => setTimeout(r, 30)); // let the line show before Python is busy
  try {
    show(booth.gif(snaps, chosen()), "gif");
    say("GIF done. Save it, or make another.");
  } catch (e) {
    say(`That didn't work: ${(e as Error).message}`);
  }
  refresh();
});

if (!cameraSupport().live) $("open-camera").title = "The camera needs https and a browser that allows it";

say("Loading the photo booth's Python code (about 7 MB, once)…");
loadBooth(PY_FILES, STICKERS.map(([k]) => k))
  .then((b) => {
    booth = b;
    document.body.dataset.ready = "true";
    say(source ? "Ready. Pick stickers, then Capture." : "Ready. Open the camera, or use the sample photo.");
    refresh();
  })
  .catch((e) => say(`The compositor didn't load: ${(e as Error).message}`));
refresh();
