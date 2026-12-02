import { ArrayBufferTarget, Muxer } from "mp4-muxer";

export const TIMELAPSE_WIDTH = 320;
export const TIMELAPSE_HEIGHT = 180;
export const TIMELAPSE_FPS = 30;
export const TIMELAPSE_BITRATE = 160_000; // ~20 KB/s => ~1.2 MB per 1-minute (2h real) video

export interface EncodedTimeLapse {
  blob: Blob;
  mimeType: string;
  durationSeconds: number;
}

async function decodeFrameToCanvas(
  blob: Blob,
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number
): Promise<void> {
  if (typeof createImageBitmap === "function") {
    const bmp = await createImageBitmap(blob);
    try {
      ctx.drawImage(bmp, 0, 0, width, height);
    } finally {
      bmp.close();
    }
    return;
  }

  const url = URL.createObjectURL(blob);
  try {
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, width, height);
        resolve();
      };
      img.onerror = () => reject(new Error("Failed to decode captured frame."));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function findSupportedH264Config(
  width: number,
  height: number,
  fps: number,
  bitrate: number
): Promise<VideoEncoderConfig | null> {
  if (
    typeof VideoEncoder === "undefined" ||
    typeof VideoFrame === "undefined" ||
    typeof VideoEncoder.isConfigSupported !== "function"
  ) {
    return null;
  }

  const codecs = ["avc1.42001e", "avc1.4d001e", "avc1.64001e", "avc1.42E01E"];
  for (const codec of codecs) {
    const config: VideoEncoderConfig = {
      codec,
      width,
      height,
      bitrate,
      framerate: fps,
      avc: { format: "avc" },
    };
    try {
      const support = await VideoEncoder.isConfigSupported(config);
      if (support.supported) return config;
    } catch {
      // try next profile
    }
  }
  return null;
}

async function encodeWithWebCodecs(
  frames: Blob[],
  config: VideoEncoderConfig,
  fps: number,
  onProgress?: (pct: number) => void
): Promise<EncodedTimeLapse> {
  const width = config.width;
  const height = config.height;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: "avc",
      width,
      height,
    },
    fastStart: "in-memory",
    firstTimestampBehavior: "offset",
  });

  let encodeError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encodeError = err instanceof Error ? err : new Error(String(err));
    },
  });

  encoder.configure(config);

  const frameDurationUs = Math.round(1_000_000 / fps);
  const keyFrameInterval = fps * 2; // keyframe every 2 seconds for instant scrubbing

  for (let i = 0; i < frames.length; i++) {
    if (encodeError) throw encodeError;

    // Backpressure: wait briefly if encoder queue builds up on slower devices
    while (encoder.encodeQueueSize > 8) {
      await new Promise((r) => setTimeout(r, 4));
      if (encodeError) throw encodeError;
    }

    await decodeFrameToCanvas(frames[i], ctx, width, height);

    const timestampUs = Math.round((i * 1_000_000) / fps);
    const videoFrame = new VideoFrame(canvas, {
      timestamp: timestampUs,
      duration: frameDurationUs,
    });
    try {
      encoder.encode(videoFrame, { keyFrame: i % keyFrameInterval === 0 });
    } finally {
      videoFrame.close();
    }

    if (onProgress && (i % 15 === 0 || i === frames.length - 1)) {
      onProgress(Math.round(((i + 1) / frames.length) * 100));
    }
  }

  await encoder.flush();
  encoder.close();
  if (encodeError) throw encodeError;

  muxer.finalize();
  const blob = new Blob([target.buffer], { type: "video/mp4" });
  return {
    blob,
    mimeType: "video/mp4",
    durationSeconds: Math.max(1, Math.round(frames.length / fps)),
  };
}

function pickFallbackMime(): string {
  if (typeof MediaRecorder === "undefined") return "video/webm";
  const candidates = [
    "video/mp4",
    "video/webm;codecs=vp9",
    "video/webm;codecs=vp8",
    "video/webm",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) return type;
  }
  return "video/webm";
}

/**
 * Fallback for browsers without WebCodecs H.264 support:
 * Plays back captured JPEG frames onto an offscreen canvas at exact wall-clock
 * 30fps while recording continuously (no resume/pause timestamp bloat).
 */
async function encodeWithContinuousRecorder(
  frames: Blob[],
  width: number,
  height: number,
  fps: number,
  bitrate: number,
  onProgress?: (pct: number) => void
): Promise<EncodedTimeLapse> {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  // Pre-decode frames into ImageBitmaps (or HTMLImageElements) in small batches
  const mimeType = pickFallbackMime();
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: bitrate,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  // Draw initial frame before starting recorder
  await decodeFrameToCanvas(frames[0], ctx, width, height);

  const done = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start(500);
  const startMs = performance.now();
  const frameIntervalMs = 1000 / fps;

  for (let i = 0; i < frames.length; i++) {
    const targetMs = startMs + i * frameIntervalMs;
    const waitMs = targetMs - performance.now();
    if (waitMs > 1) {
      await new Promise((r) => setTimeout(r, waitMs));
    }
    await decodeFrameToCanvas(frames[i], ctx, width, height);
    if (onProgress && (i % 15 === 0 || i === frames.length - 1)) {
      onProgress(Math.round(((i + 1) / frames.length) * 100));
    }
  }

  // Hold last frame for one frame period so duration matches exactly
  await new Promise((r) => setTimeout(r, Math.ceil(frameIntervalMs)));
  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());

  const blob = await done;
  return {
    blob,
    mimeType,
    durationSeconds: Math.max(1, Math.round(frames.length / fps)),
  };
}

/**
 * Compiles captured JPEG snapshot frames into an exact-FPS (30fps) compressed
 * time-lapse video. At 1 frame every 4 seconds, this guarantees true 120x speed
 * (2 min real = 1 sec video, 2h real = 60 sec video, ~1.2 MB).
 */
export async function encodeTimeLapseFrames(
  frames: Blob[],
  onProgress?: (pct: number) => void
): Promise<EncodedTimeLapse> {
  if (frames.length === 0) {
    throw new Error("No frames captured.");
  }

  const h264Config = await findSupportedH264Config(
    TIMELAPSE_WIDTH,
    TIMELAPSE_HEIGHT,
    TIMELAPSE_FPS,
    TIMELAPSE_BITRATE
  );

  if (h264Config) {
    try {
      return await encodeWithWebCodecs(
        frames,
        h264Config,
        TIMELAPSE_FPS,
        onProgress
      );
    } catch {
      // Fall back cleanly if hardware/WebCodecs throws at runtime
    }
  }

  return encodeWithContinuousRecorder(
    frames,
    TIMELAPSE_WIDTH,
    TIMELAPSE_HEIGHT,
    TIMELAPSE_FPS,
    TIMELAPSE_BITRATE,
    onProgress
  );
}
