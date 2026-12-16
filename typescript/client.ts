/**
 * Zero-dependency strictly typed TypeScript client for PixVerse V7 API via BeatAPI.
 * Works in Node.js 20+, Deno, Bun, Next.js Route Handlers, and Cloudflare Workers.
 */

export type PixVerseV7AspectRatio = '16:9' | '9:16' | '1:1' | '4:3' | '3:4' | '3:2' | '2:3';
export type PixVerseV7Resolution = '480p' | '720p' | '1080p' | '2K';

export const PIXVERSE_V7_MODEL = 'pixverse-v7' as const;
export const PIXVERSE_V7_ASPECT_RATIOS: readonly PixVerseV7AspectRatio[] = [
  '16:9',
  '9:16',
  '1:1',
  '4:3',
  '3:4',
  '3:2',
  '2:3',
];
export const PIXVERSE_V7_RESOLUTIONS: readonly PixVerseV7Resolution[] = ['480p', '720p', '1080p', '2K'];

export interface CreatePixVerseV7Request {
  model?: 'pixverse-v7' | (string & {});
  /** Required scene, action, camera, and sound prompt (1–5000 chars). */
  prompt: string;
  /** 1–30 public HTTPS reference image URLs (free; does not increase billed seconds). */
  reference_images?: string[];
  /** 1–5 public HTTPS MP4/MOV reference video URLs (total length <= duration and <= 60s; seconds are billed). */
  reference_videos?: string[];
  /** 1–5 public HTTPS reference audio URLs (free; audio alone is enough for a request). */
  reference_audios?: string[];
  /** Whole output seconds: 4–60 (default 5). Must be >= total reference_videos length. */
  duration?: number;
  /** Output aspect ratio (default '16:9'; no adaptive/auto). */
  aspect_ratio?: PixVerseV7AspectRatio;
  /** Output resolution: '480p' | '720p' | '1080p' | '2K' (default '720p'). */
  resolution?: PixVerseV7Resolution;
  /** Generate a synced soundtrack (default true; same price with or without audio). */
  generate_audio?: boolean;
  /** Optional public HTTPS webhook URL (<= 2048 chars). */
  callback_url?: string;
}

export interface BeatApiTaskMedia {
  type: 'video' | 'image' | 'audio';
  url: string;
  mime_type: string;
}

export interface BeatApiTaskUsage {
  credits_reserved?: number;
  credits_settled?: number;
  credits_refunded?: number;
  credits_charged?: number;
  billable_duration_seconds?: number;
}

export interface BeatApiTask {
  id: string;
  object?: string;
  task_kind?: string;
  model?: string;
  status: 'queued' | 'processing' | 'running' | 'succeeded' | 'failed' | 'canceled';
  stage?: string;
  poll_after_seconds?: number;
  output?: { url?: string; r2_url?: string; media?: BeatApiTaskMedia[] } | null;
  usage?: BeatApiTaskUsage;
  request_id?: string;
  error_code?: string | null;
  error_message?: string | null;
  retryable?: boolean;
  error?: { code?: string; message?: string; retryable?: boolean } | null;
}

export class BeatApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code?: string,
    public readonly retryable?: boolean,
  ) {
    super(message);
    this.name = 'BeatApiError';
  }
}

export function calculateBillableSeconds(duration: number, referenceVideoSeconds: number[] = []) {
  if (!Number.isInteger(duration) || duration < 4 || duration > 60) {
    throw new BeatApiError('"duration" must be a whole number between 4 and 60 seconds.', 400, 'bad_request');
  }
  if (referenceVideoSeconds.length > 5) {
    throw new BeatApiError('"reference_videos" accepts at most 5 items.', 400, 'bad_request');
  }
  let rawRefSeconds = 0;
  for (const s of referenceVideoSeconds) {
    if (typeof s !== 'number' || !Number.isFinite(s) || s <= 0) {
      throw new BeatApiError('Every reference video duration must be a positive number of seconds.', 400, 'bad_request');
    }
    rawRefSeconds += s;
  }
  if (rawRefSeconds > 60) {
    throw new BeatApiError('Reference videos together may run at most 60 seconds.', 400, 'bad_request');
  }
  if (rawRefSeconds > duration) {
    throw new BeatApiError(
      `Reference videos run ${rawRefSeconds}s together, longer than the requested ${duration}-second duration.`,
      400,
      'bad_request',
    );
  }
  const billedRefSeconds = rawRefSeconds > 0 ? Math.ceil(rawRefSeconds) : 0;
  return {
    output_seconds: duration,
    reference_video_raw_seconds: Number(rawRefSeconds.toFixed(3)),
    reference_video_billed_seconds: billedRefSeconds,
    billable_seconds: duration + billedRefSeconds,
  };
}

function validateUrlList(name: string, urls: string[], maxItems: number): void {
  if (!Array.isArray(urls) || urls.length < 1 || urls.length > maxItems) {
    throw new BeatApiError(`"${name}" must contain 1 to ${maxItems} public https:// URLs.`, 400, 'bad_request');
  }
  for (const u of urls) {
    if (typeof u !== 'string' || !u.startsWith('https://')) {
      throw new BeatApiError(`Every item in "${name}" must be a public https:// URL.`, 400, 'bad_request');
    }
  }
}

export class BeatApiPixVerseV7Client {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly defaultModel: string;

  constructor(options: { apiKey?: string; baseUrl?: string; defaultModel?: string } = {}) {
    this.apiKey = (options.apiKey ?? process.env.BEATAPI_API_KEY ?? '').trim();
    this.baseUrl = (options.baseUrl ?? process.env.BEATAPI_BASE_URL ?? 'https://api.beatapi.io').replace(/\/+$/, '');
    this.defaultModel = (options.defaultModel ?? process.env.BEATAPI_MODEL ?? PIXVERSE_V7_MODEL).trim();
    if (!this.apiKey) {
      throw new BeatApiError('Set BEATAPI_API_KEY from https://beatapi.io/dashboard/apikeys', 401, 'missing_api_key');
    }
  }

  async uploadBytes(bytes: Uint8Array, contentType: string): Promise<{ id?: string; url: string }> {
    const res = await fetch(`${this.baseUrl}/v1/files`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': contentType,
        'Content-Length': String(bytes.byteLength),
      },
      body: bytes,
    });
    const body = (await res.json().catch(() => ({}))) as {
      data?: { id?: string; url: string };
      error?: { code?: string; message?: string; retryable?: boolean };
    };
    if (!res.ok || !body.data?.url) {
      throw new BeatApiError(
        body.error?.message ?? `BeatAPI upload HTTP ${res.status}`,
        res.status,
        body.error?.code,
        body.error?.retryable,
      );
    }
    return body.data;
  }

  async createTask(
    req: CreatePixVerseV7Request,
    idempotencyKey: string = crypto.randomUUID(),
    referenceVideoSeconds?: number[],
  ): Promise<BeatApiTask> {
    const payload: CreatePixVerseV7Request = { model: this.defaultModel, ...req };
    if (payload.model === PIXVERSE_V7_MODEL) {
      this.validateRequest(payload, referenceVideoSeconds);
    }

    const res = await fetch(`${this.baseUrl}/v1/videos/tasks`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as {
      data?: BeatApiTask;
      error?: { code?: string; message?: string; retryable?: boolean };
    };
    if (!res.ok || !body.data) {
      throw new BeatApiError(
        body.error?.message ?? `BeatAPI HTTP ${res.status}`,
        res.status,
        body.error?.code,
        body.error?.retryable,
      );
    }
    return body.data;
  }

  async getTask(taskId: string): Promise<BeatApiTask> {
    const res = await fetch(`${this.baseUrl}/v1/tasks/${encodeURIComponent(taskId)}`, {
      headers: { Authorization: `Bearer ${this.apiKey}` },
    });
    const body = (await res.json().catch(() => ({}))) as {
      data?: BeatApiTask;
      error?: { code?: string; message?: string; retryable?: boolean };
    };
    if (!res.ok || !body.data) {
      throw new BeatApiError(
        body.error?.message ?? `BeatAPI HTTP ${res.status}`,
        res.status,
        body.error?.code,
        body.error?.retryable,
      );
    }
    return body.data;
  }

  async waitForTask(taskId: string, timeoutMs = 1_800_000): Promise<BeatApiTask> {
    const deadline = Date.now() + timeoutMs;
    while (true) {
      const task = await this.getTask(taskId);
      if (task.status === 'succeeded' || task.status === 'failed' || task.status === 'canceled') {
        return task;
      }
      if (Date.now() >= deadline) {
        throw new BeatApiError(`Task ${taskId} timed out in state ${task.status}`, 408, 'poll_timeout');
      }
      await new Promise((r) => setTimeout(r, Math.max(4, Number(task.poll_after_seconds) || 8) * 1000));
    }
  }

  private validateRequest(req: CreatePixVerseV7Request, referenceVideoSeconds?: number[]): void {
    const raw = req as unknown as Record<string, unknown>;
    for (const forbidden of ['images', 'seed', 'task_type']) {
      if (raw[forbidden] !== undefined) {
        throw new BeatApiError(
          `field "${forbidden}" is not supported by model pixverse-v7; use reference_images, reference_videos, or reference_audios.`,
          400,
          'bad_request',
        );
      }
    }
    if (!req.prompt || req.prompt.length > 5000) {
      throw new BeatApiError('"prompt" is required and must be 1–5000 characters.', 400, 'bad_request');
    }
    if (req.reference_images !== undefined) validateUrlList('reference_images', req.reference_images, 30);
    if (req.reference_videos !== undefined) validateUrlList('reference_videos', req.reference_videos, 5);
    if (req.reference_audios !== undefined) validateUrlList('reference_audios', req.reference_audios, 5);
    if (!req.reference_images?.length && !req.reference_videos?.length && !req.reference_audios?.length) {
      throw new BeatApiError(
        'PixVerse V7 requires at least one of reference_images, reference_videos, or reference_audios (no text-only video).',
        400,
        'bad_request',
      );
    }
    const duration = req.duration ?? 5;
    if (!Number.isInteger(duration) || duration < 4 || duration > 60) {
      throw new BeatApiError('"duration" must be a whole number between 4 and 60 seconds.', 400, 'bad_request');
    }
    if (referenceVideoSeconds) {
      calculateBillableSeconds(duration, referenceVideoSeconds);
    }
    if (req.aspect_ratio !== undefined && !PIXVERSE_V7_ASPECT_RATIOS.includes(req.aspect_ratio)) {
      throw new BeatApiError(
        `"aspect_ratio" must be one of: ${PIXVERSE_V7_ASPECT_RATIOS.join(', ')}.`,
        400,
        'bad_request',
      );
    }
    if (req.resolution !== undefined && !PIXVERSE_V7_RESOLUTIONS.includes(req.resolution)) {
      throw new BeatApiError(
        `"resolution" must be one of: ${PIXVERSE_V7_RESOLUTIONS.join(', ')}.`,
        400,
        'bad_request',
      );
    }
    if (req.callback_url !== undefined && (!req.callback_url.startsWith('https://') || req.callback_url.length > 2048)) {
      throw new BeatApiError('"callback_url" must be a public https:// URL (<= 2048 chars).', 400, 'bad_request');
    }
  }
}
