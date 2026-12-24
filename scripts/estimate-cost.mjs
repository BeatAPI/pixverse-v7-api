/**
 * Zero-key PixVerse V7 API billable-seconds & custom-rate estimator.
 *
 * PixVerse V7 billing rule (https://beatapi.io/docs/api-reference/video-api/pixverse-v7):
 *   billable_seconds = duration + Math.ceil(sum(reference_video_seconds))
 *   - reference_images (up to 30), reference_audios (up to 5), aspect_ratio, and generate_audio add 0 billed seconds.
 *   - BeatAPI offers 5% off official list rates — fetch live per-second rates from GET https://api.beatapi.io/v1/pricing
 *     or https://beatapi.io/pricing and pass an optional custom rate to compute exact total USD.
 */

export const RESOLUTIONS = ['480p', '720p', '1080p', '2K'];
export const LIVE_PRICING_URL = 'https://beatapi.io/pricing';
export const LIVE_PRICING_API = 'https://api.beatapi.io/v1/pricing';
export const API_DOCS_URL = 'https://beatapi.io/docs/api-reference/video-api/pixverse-v7';

export function estimateBillableSeconds({
  duration = 5,
  resolution = '720p',
  referenceVideoSeconds = [],
  ratePerSecondUsd = null,
} = {}) {
  if (!Number.isInteger(duration) || duration < 4 || duration > 60) {
    throw new Error('"duration" must be an integer between 4 and 60 seconds.');
  }
  const normalizedRes = typeof resolution === 'string' && resolution.toLowerCase() === '2k' ? '2K' : resolution;
  if (!RESOLUTIONS.includes(normalizedRes)) {
    throw new Error(`"resolution" must be one of: ${RESOLUTIONS.join(', ')}.`);
  }
  if (!Array.isArray(referenceVideoSeconds) || referenceVideoSeconds.length > 5) {
    throw new Error('"referenceVideoSeconds" accepts at most 5 reference video durations.');
  }

  let rawRefTotal = 0;
  for (const sec of referenceVideoSeconds) {
    if (typeof sec !== 'number' || !Number.isFinite(sec) || sec <= 0) {
      throw new Error('Each reference video duration must be a positive number of seconds.');
    }
    rawRefTotal += sec;
  }
  if (rawRefTotal > 60) {
    throw new Error(`Reference videos run ${rawRefTotal}s in total; PixVerse V7 accepts at most 60s.`);
  }
  if (rawRefTotal > duration) {
    throw new Error(`Reference videos run ${rawRefTotal}s together, longer than requested ${duration}s duration.`);
  }

  const referenceVideoBilledSeconds = rawRefTotal > 0 ? Math.ceil(rawRefTotal) : 0;
  const billableSeconds = duration + referenceVideoBilledSeconds;

  const result = {
    model: 'pixverse-v7',
    resolution: normalizedRes,
    outputSeconds: duration,
    referenceVideoRawSeconds: Number(rawRefTotal.toFixed(3)),
    referenceVideoBilledSeconds,
    billableSeconds,
    pricingNote: '5% off official list — see live per-second rates on docs & beatapi.io/pricing',
    livePricingUrl: LIVE_PRICING_URL,
    livePricingApi: LIVE_PRICING_API,
    docsUrl: API_DOCS_URL,
  };

  if (ratePerSecondUsd !== null && ratePerSecondUsd !== undefined) {
    if (typeof ratePerSecondUsd !== 'number' || !Number.isFinite(ratePerSecondUsd) || ratePerSecondUsd <= 0) {
      throw new Error('"ratePerSecondUsd" must be a positive number when provided.');
    }
    result.customRatePerSecondUsd = ratePerSecondUsd;
    result.estimatedTotalUsd = Number((billableSeconds * ratePerSecondUsd).toFixed(6));
  }

  return result;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const duration = Number(process.argv[2] || 5);
  const resolution = process.argv[3] || '720p';
  const refArg = process.argv[4] || '';
  const referenceVideoSeconds = refArg
    ? refArg
        .split(',')
        .map((s) => Number(s.trim()))
        .filter((n) => !Number.isNaN(n))
    : [];
  const rateEnv = process.env.BEATAPI_RATE_PER_SECOND ? Number(process.env.BEATAPI_RATE_PER_SECOND) : null;
  console.log(JSON.stringify(estimateBillableSeconds({ duration, resolution, referenceVideoSeconds, ratePerSecondUsd: rateEnv }), null, 2));
}
