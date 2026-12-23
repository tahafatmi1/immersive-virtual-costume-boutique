import { TRYON_ENDPOINT } from '../config/business';

/**
 * Virtual try-on.
 *
 * Live engine: FLUX.2 [klein] 4B (Apache-2.0), an image model that takes the
 * visitor's photograph and the costume photograph and generates a new picture.
 * By default it runs on Black Forest Labs' public Hugging Face Space, which is
 * free but shared: visitors can meet a queue or a daily limit.
 *
 * For launch, set VITE_TRYON_ENDPOINT to the store's own server and nothing
 * else in the site has to change.
 */
const SPACE = 'black-forest-labs/FLUX.2-klein-4B';
const TOKEN_KEY = 'costume-annex-hf-token';

export type TryOnFailure = 'quota' | 'busy' | 'offline' | 'failed' | 'cancelled';

export class TryOnError extends Error {
  kind: TryOnFailure;
  retryIn?: string;
  constructor(kind: TryOnFailure, message: string, retryIn?: string) {
    super(message);
    this.kind = kind;
    this.retryIn = retryIn;
  }
}

export interface TryOnRequest {
  person: PreparedPhoto;
  costume: Blob;
  costumeName: string;
  /** Hats are added to the photo; costumes replace what the person is wearing */
  hat: boolean;
  seed: number;
  signal: AbortSignal;
  onStatus: (message: string) => void;
}

export interface PreparedPhoto {
  blob: Blob;
  url: string;
  width: number;
  height: number;
}

export const engineLabel = TRYON_ENDPOINT ? 'Costume Annex AI fitting service' : 'FLUX.2 [klein] by Black Forest Labs';

export const getToken = () => {
  try {
    return window.sessionStorage.getItem(TOKEN_KEY) ?? '';
  } catch {
    return '';
  }
};
export const setToken = (t: string) => {
  try {
    if (t) window.sessionStorage.setItem(TOKEN_KEY, t);
    else window.sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    /* private mode: the token just lasts for this attempt */
  }
};

const prompt = ({ costumeName: costume, hat }: TryOnRequest) =>
  hat
    ? `Place the hat from image 2 (${costume}) on the head of the person from image 1, at a natural angle and size. Reproduce the hat faithfully: same colour, material, trim and shape. Keep the person's face, expression, hair, clothing, pose and background exactly the same. Do not show a mannequin head. Photorealistic photograph, consistent lighting.`
    : `Virtual costume fitting. Dress the person from image 1 in the complete costume from image 2 (${costume}), replacing all of their own clothing from neck to floor. Reproduce the costume faithfully: same colours, fabric, embroidery, trim, neckline, sleeves and full length, including any hat worn with it. Keep the person's face, expression, hairstyle, skin tone, body proportions, pose and the background from image 1 exactly the same. Do not show a mannequin, dress form or stand. Photorealistic photograph, natural fit, consistent lighting.`;

const MAX_SIDE = 1024;
const snap = (n: number) => Math.max(256, Math.min(MAX_SIDE, Math.round(n / 16) * 16));

/** Reads, rotates and downsizes the visitor's photo in the browser. Nothing is uploaded here. */
export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
  if (!bitmap) throw new TryOnError('failed', 'That file could not be read as a photo. Try a JPG or PNG.');
  if (Math.min(bitmap.width, bitmap.height) < 256) {
    throw new TryOnError('failed', 'That photo is very small. Choose one at least 600 pixels tall.');
  }
  // Very wide pictures are trimmed to the middle so the person fills the mirror
  const srcW = Math.min(bitmap.width, bitmap.height * 0.9);
  const srcX = (bitmap.width - srcW) / 2;
  const scale = Math.min(1, MAX_SIDE / Math.max(srcW, bitmap.height));
  const width = snap(srcW * scale);
  const height = snap(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, srcX, 0, srcW, bitmap.height, 0, 0, width, height);
  bitmap.close();
  const blob = await canvasBlob(canvas);
  return { blob, url: URL.createObjectURL(blob), width, height };
}

export const canvasBlob = (canvas: HTMLCanvasElement, type = 'image/jpeg', quality = 0.92) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not export the picture'))), type, quality),
  );

export async function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  return img;
}

/** The costume photograph on white, in the shape the model works best with. */
export async function prepareCostume(src: string, cropTop = 0): Promise<Blob> {
  const img = await loadImage(src);
  // Catalogue pictures with a model are cut below the face, so only the costume is sent
  const sy = img.naturalHeight * cropTop;
  const sh = img.naturalHeight - sy;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 768, 1024);
  const scale = Math.min(728 / img.naturalWidth, 984 / sh);
  const w = img.naturalWidth * scale;
  const h = sh * scale;
  ctx.drawImage(img, 0, sy, img.naturalWidth, sh, (768 - w) / 2, (1024 - h) / 2, w, h);
  return canvasBlob(canvas);
}

function explain(message: string, title = ''): TryOnError {
  const text = `${title} ${message}`;
  if (/exceeded your .*quota|quota exceeded/i.test(text)) {
    return new TryOnError('quota', 'The free AI allowance for today has been used up.', message.match(/in (\d+:\d\d:\d\d)/)?.[1]);
  }
  if (/No GPU was available|queue timeout|queue is full|too many/i.test(text)) {
    return new TryOnError('busy', 'The free AI service has no machine available right now.');
  }
  if (/fetch|network|connect|metadata|load space|not found/i.test(text)) {
    return new TryOnError('offline', 'The AI service could not be reached.');
  }
  return new TryOnError('failed', message || 'The AI service returned an error.');
}

async function viaOwnServer(req: TryOnRequest): Promise<Blob> {
  const body = new FormData();
  body.append('person', req.person.blob, 'person.jpg');
  body.append('costume', req.costume, 'costume.jpg');
  body.append('prompt', prompt(req));
  body.append('seed', String(req.seed));
  const res = await fetch(TRYON_ENDPOINT, { method: 'POST', body, signal: req.signal });
  if (!res.ok) throw new TryOnError(res.status === 429 ? 'busy' : 'failed', `The fitting service answered ${res.status}.`);
  if (res.headers.get('content-type')?.startsWith('image/')) return res.blob();
  const data = (await res.json()) as { image?: string };
  if (!data.image) throw new TryOnError('failed', 'The fitting service did not return a picture.');
  return (await fetch(data.image)).blob();
}

async function viaPublicSpace(req: TryOnRequest): Promise<Blob> {
  const { Client, handle_file } = await import('@gradio/client');
  const token = getToken();
  const app = await Client.connect(SPACE, {
    events: ['status', 'data'],
    ...(token ? { token: token as `hf_${string}` } : {}),
  }).catch((e: unknown) => {
    throw explain(e instanceof Error ? e.message : String(e), 'connect');
  });

  const image = (b: Blob) => ({ image: handle_file(b), caption: null });
  const job = app.submit('/infer', {
    prompt: prompt(req),
    input_images: [image(req.person.blob), image(req.costume)],
    mode_choice: 'Distilled (4 steps)',
    seed: req.seed,
    randomize_seed: false,
    width: req.person.width,
    height: req.person.height,
    num_inference_steps: 4,
    guidance_scale: 1,
    prompt_upsampling: false,
  });
  const cancel = () => void job.cancel();
  req.signal.addEventListener('abort', cancel, { once: true });

  try {
    for await (const event of job) {
      if (req.signal.aborted) throw new TryOnError('cancelled', 'Cancelled');
      if (event.type === 'status') {
        if (event.stage === 'error') {
          throw explain(String(event.message ?? ''), String((event as { title?: string }).title ?? ''));
        }
        if (event.stage === 'generating') req.onStatus('Fitting the costume to your photograph');
        else if (typeof event.position === 'number' && event.position > 0) {
          req.onStatus(`In the queue, ${event.position} ahead of you`);
        } else req.onStatus('Waiting for the tailor. This usually takes 15 to 60 seconds');
      }
      if (event.type === 'data') {
        const out = (event.data as { url?: string }[])[0];
        if (!out?.url) throw new TryOnError('failed', 'The AI service did not return a picture.');
        req.onStatus('Bringing your look back');
        return await (await fetch(out.url, { signal: req.signal })).blob();
      }
    }
  } finally {
    req.signal.removeEventListener('abort', cancel);
  }
  throw new TryOnError('failed', 'The AI service ended without a picture.');
}

export async function generateLook(req: TryOnRequest): Promise<Blob> {
  const attempts = TRYON_ENDPOINT ? 1 : 3;
  for (let i = 1; ; i++) {
    try {
      req.onStatus(i === 1 ? 'Sending your photo to the fitting room' : `All machines are busy. Trying again (${i} of ${attempts})`);
      return await (TRYON_ENDPOINT ? viaOwnServer(req) : viaPublicSpace(req));
    } catch (e) {
      if (req.signal.aborted) throw new TryOnError('cancelled', 'Cancelled');
      const err = e instanceof TryOnError ? e : explain(e instanceof Error ? e.message : String(e));
      if (err.kind !== 'busy' || i >= attempts) throw err;
    }
  }
}
