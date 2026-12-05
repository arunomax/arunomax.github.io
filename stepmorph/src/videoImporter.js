// 100% In-Browser Video Frame Extractor ($0 server cost)
// Uses streamed HTML5 <video> + URL.createObjectURL + pixel-diff scene detection & sharpness scoring.

export function formatTime(seconds) {
  const s = Math.max(0, Number(seconds) || 0);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const tenths = Math.floor((s - Math.floor(s)) * 10);
  return `${mins}:${String(secs).padStart(2, "0")}.${tenths}`;
}

export function captureVideoFrame(videoEl, { maxWidth = 1400, quality = 0.84 } = {}) {
  const vw = videoEl.videoWidth || 1280;
  const vh = videoEl.videoHeight || 720;
  let w = vw;
  let h = vh;
  if (w > maxWidth) {
    const ratio = maxWidth / w;
    w = Math.round(w * ratio);
    h = Math.round(h * ratio);
  }

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(videoEl, 0, 0, w, h);

  let dataUrl = canvas.toDataURL("image/webp", quality);
  if (!dataUrl.startsWith("data:image/webp") || dataUrl.length > 520000) {
    dataUrl = canvas.toDataURL("image/jpeg", 0.8);
  }

  return {
    dataUrl,
    width: w,
    height: h,
    timestamp: videoEl.currentTime || 0,
  };
}

function seekVideo(videoEl, targetTime) {
  return new Promise((resolve, reject) => {
    const clamped = Math.max(0, Math.min(targetTime, Math.max(0, (videoEl.duration || 0) - 0.05)));
    if (Math.abs(videoEl.currentTime - clamped) < 0.02) {
      resolve();
      return;
    }

    let done = false;
    const timeout = setTimeout(() => {
      if (!done) {
        done = true;
        cleanup();
        resolve();
      }
    }, 2500);

    const onSeeked = () => {
      if (done) return;
      done = true;
      cleanup();
      resolve();
    };
    const onError = () => {
      if (done) return;
      done = true;
      cleanup();
      reject(new Error("Video seek failed."));
    };
    const cleanup = () => {
      clearTimeout(timeout);
      videoEl.removeEventListener("seeked", onSeeked);
      videoEl.removeEventListener("error", onError);
    };

    videoEl.addEventListener("seeked", onSeeked);
    videoEl.addEventListener("error", onError);
    videoEl.currentTime = clamped;
  });
}

function analyzeFrameMetrics(analysisCtx, videoEl, prevPixels) {
  const aw = analysisCtx.canvas.width;
  const ah = analysisCtx.canvas.height;
  analysisCtx.drawImage(videoEl, 0, 0, aw, ah);
  const { data } = analysisCtx.getImageData(0, 0, aw, ah);

  // Mean absolute pixel difference against previous accepted frame
  let diffScore = 100;
  if (prevPixels) {
    let diffSum = 0;
    const pixelCount = aw * ah;
    for (let i = 0; i < data.length; i += 4) {
      diffSum +=
        Math.abs(data[i] - prevPixels[i]) +
        Math.abs(data[i + 1] - prevPixels[i + 1]) +
        Math.abs(data[i + 2] - prevPixels[i + 2]);
    }
    diffScore = diffSum / (pixelCount * 3);
  }

  // Edge/sharpness energy (simple horizontal + vertical luminance gradient)
  let edgeSum = 0;
  let samples = 0;
  for (let y = 1; y < ah - 1; y += 2) {
    for (let x = 1; x < aw - 1; x += 2) {
      const idx = (y * aw + x) * 4;
      const right = idx + 4;
      const down = idx + aw * 4;
      const lum = data[idx] * 0.299 + data[idx + 1] * 0.587 + data[idx + 2] * 0.114;
      const lumR = data[right] * 0.299 + data[right + 1] * 0.587 + data[right + 2] * 0.114;
      const lumD = data[down] * 0.299 + data[down + 1] * 0.587 + data[down + 2] * 0.114;
      edgeSum += Math.abs(lum - lumR) + Math.abs(lum - lumD);
      samples += 1;
    }
  }
  const sharpness = samples > 0 ? edgeSum / samples : 0;

  return {
    diffScore,
    sharpness,
    pixelsCopy: new Uint8ClampedArray(data),
  };
}

export async function autoExtractKeyframes(
  videoEl,
  {
    intervalSec = 1.0,
    maxFrames = 10,
    diffThreshold = 7.5,
    onProgress = () => {},
    shouldCancel = () => false,
  } = {}
) {
  const duration = videoEl.duration;
  if (!Number.isFinite(duration) || duration <= 0) {
    throw new Error("Video duration could not be read. Use the scrubber + Spacebar to snap frames.");
  }

  const wasPaused = videoEl.paused;
  videoEl.pause();

  const analysisCanvas = document.createElement("canvas");
  analysisCanvas.width = 160;
  analysisCanvas.height = 90;
  const analysisCtx = analysisCanvas.getContext("2d", { willReadFrequently: true });

  const stepInterval = Math.max(0.5, Number(intervalSec) || 1.0);
  const sampleTimes = [];
  for (let t = 0.15; t < duration; t += stepInterval) {
    sampleTimes.push(t);
  }
  if (sampleTimes.length === 0) {
    sampleTimes.push(0);
  }

  const candidates = [];
  let prevAcceptedPixels = null;

  for (let i = 0; i < sampleTimes.length; i += 1) {
    if (shouldCancel()) break;
    const t = sampleTimes[i];
    await seekVideo(videoEl, t);
    // Yield a frame so the UI stays responsive
    await new Promise((r) => setTimeout(r, 16));

    const metrics = analyzeFrameMetrics(analysisCtx, videoEl, prevAcceptedPixels);
    onProgress({
      current: i + 1,
      total: sampleTimes.length,
      captured: candidates.length,
      timestamp: t,
    });

    const isFirst = candidates.length === 0;
    const isSceneChange = metrics.diffScore >= diffThreshold;
    const isSharpEnough = metrics.sharpness >= 2.2 || isFirst;

    if (isFirst || (isSceneChange && isSharpEnough)) {
      const captured = captureVideoFrame(videoEl);
      candidates.push({
        ...captured,
        sharpness: metrics.sharpness,
        diffScore: metrics.diffScore,
      });
      prevAcceptedPixels = metrics.pixelsCopy;
      if (candidates.length >= maxFrames) break;
    }
  }

  if (!wasPaused) {
    try {
      await videoEl.play();
    } catch {
      // ignore autoplay block
    }
  }

  return candidates;
}
