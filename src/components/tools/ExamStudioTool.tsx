import React, { useEffect, useRef, useState } from 'react';
import { Download, Eraser, Image as ImageIcon, PenTool, RotateCcw, Upload } from 'lucide-react';

interface ExamStudioToolProps {
  accentColor: string;
  onToast: (msg: string) => void;
}

interface Preset {
  id: string;
  label: string;
  width: number;
  height: number;
  targetKb: number;
}

const PHOTO_PRESETS: Preset[] = [
  { id: 'ssc-photo', label: 'SSC / Railway Photo (35×45)', width: 350, height: 450, targetKb: 45 },
  { id: 'upsc-photo', label: 'UPSC / Passport (350×350)', width: 350, height: 350, targetKb: 80 },
  { id: 'passport-hd', label: 'Passport HD (413×531)', width: 413, height: 531, targetKb: 95 },
  { id: 'custom-photo', label: 'Custom Size', width: 400, height: 500, targetKb: 50 },
];

const SIGN_PRESETS: Preset[] = [
  { id: 'ssc-sign', label: 'SSC Signature (40×20)', width: 400, height: 200, targetKb: 18 },
  { id: 'upsc-sign', label: 'UPSC Signature (350×150)', width: 350, height: 150, targetKb: 25 },
  { id: 'ibps-sign', label: 'IBPS / Bank (140×60)', width: 280, height: 120, targetKb: 15 },
];

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

function canvasToBlobAsync(
  canvas: HTMLCanvasElement,
  mime: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, mime, quality));
}

async function compressToTargetKb(
  canvas: HTMLCanvasElement,
  mime: 'image/jpeg' | 'image/png' | 'image/webp',
  targetKb: number
): Promise<Blob | null> {
  if (mime === 'image/png') {
    return canvasToBlobAsync(canvas, mime, 1);
  }
  const targetBytes = Math.max(4, targetKb) * 1024;
  let low = 0.08;
  let high = 0.96;
  let best: Blob | null = await canvasToBlobAsync(canvas, mime, 0.85);
  if (best && best.size <= targetBytes) {
    return best;
  }
  for (let i = 0; i < 8; i += 1) {
    const mid = (low + high) / 2;
    const blob = await canvasToBlobAsync(canvas, mime, mid);
    if (!blob) break;
    if (blob.size <= targetBytes) {
      best = blob;
      low = mid;
    } else {
      high = mid;
      if (!best || blob.size < best.size) best = blob;
    }
  }
  return best;
}

export function ExamStudioTool({ accentColor, onToast }: ExamStudioToolProps) {
  const [tab, setTab] = useState<'photo' | 'signature'>('photo');

  // Photo state
  const [photoSrc, setPhotoSrc] = useState<string | null>(null);
  const [photoOrigSize, setPhotoOrigSize] = useState(0);
  const [photoPreset, setPhotoPreset] = useState(PHOTO_PRESETS[0].id);
  const [width, setWidth] = useState(350);
  const [height, setHeight] = useState(450);
  const [targetKb, setTargetKb] = useState(45);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [outputUrl, setOutputUrl] = useState<string | null>(null);
  const [outputSize, setOutputSize] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);

  // Signature state
  const padRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [inkColor, setInkColor] = useState('#0F172A');
  const [strokeWidth, setStrokeWidth] = useState(3.2);
  const [signPreset, setSignPreset] = useState(SIGN_PRESETS[0].id);
  const [signTargetKb, setSignTargetKb] = useState(18);
  const [signUploadedSrc, setSignUploadedSrc] = useState<string | null>(null);
  const [signThreshold, setSignThreshold] = useState(180);

  // Initialize blank white signature canvas
  const clearPad = () => {
    const canvas = padRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setSignUploadedSrc(null);
  };

  useEffect(() => {
    if (tab === 'signature') {
      const canvas = padRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
      }
    }
  }, [tab]);

  // Apply uploaded paper signature cleaning when threshold changes
  useEffect(() => {
    if (!signUploadedSrc || !padRef.current) return;
    const img = new Image();
    img.onload = () => {
      const canvas = padRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      ctx.drawImage(img, (canvas.width - dw) / 2, (canvas.height - dh) / 2, dw, dh);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        if (lum >= signThreshold) {
          d[i] = 255;
          d[i + 1] = 255;
          d[i + 2] = 255;
        } else {
          // Darken ink slightly for crisp exam output
          d[i] = Math.max(0, d[i] * 0.55);
          d[i + 1] = Math.max(0, d[i + 1] * 0.55);
          d[i + 2] = Math.max(0, d[i + 2] * 0.65);
        }
      }
      ctx.putImageData(imgData, 0, 0);
    };
    img.src = signUploadedSrc;
  }, [signUploadedSrc, signThreshold]);

  // Re-render compressed photo whenever parameters change
  useEffect(() => {
    if (!photoSrc) return;
    let cancelled = false;
    setIsProcessing(true);

    const img = new Image();
    img.onload = async () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(64, Math.min(2000, width));
      canvas.height = Math.max(64, Math.min(2000, height));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`;

      // Cover-crop centered
      const srcRatio = img.width / img.height;
      const dstRatio = canvas.width / canvas.height;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (srcRatio > dstRatio) {
        sw = img.height * dstRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / dstRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);

      const blob = await compressToTargetKb(canvas, format, targetKb);
      if (cancelled || !blob) return;
      setOutputUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(blob);
      });
      setOutputSize(blob.size);
      setIsProcessing(false);
    };
    img.src = photoSrc;

    return () => {
      cancelled = true;
    };
  }, [photoSrc, width, height, targetKb, format, brightness, contrast, bgColor]);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoOrigSize(file.size);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setPhotoSrc(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSignUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setSignUploadedSrc(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadPhoto = () => {
    if (!outputUrl) return;
    const ext = format === 'image/png' ? 'png' : format === 'image/webp' ? 'webp' : 'jpg';
    const a = document.createElement('a');
    a.href = outputUrl;
    a.download = `exam-photo-${width}x${height}.${ext}`;
    a.click();
    onToast(`Photo downloaded (${formatBytes(outputSize)})`);
  };

  const handleDownloadSignature = async () => {
    const srcCanvas = padRef.current;
    if (!srcCanvas) return;
    const preset = SIGN_PRESETS.find((p) => p.id === signPreset) ?? SIGN_PRESETS[0];
    const outCanvas = document.createElement('canvas');
    outCanvas.width = preset.width;
    outCanvas.height = preset.height;
    const ctx = outCanvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, outCanvas.width, outCanvas.height);
    ctx.drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);
    const blob = await compressToTargetKb(outCanvas, 'image/jpeg', signTargetKb);
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `exam-signature-${preset.width}x${preset.height}.jpg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast(`Signature downloaded (${formatBytes(blob.size)})`);
  };

  const getPadPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * e.currentTarget.width,
      y: ((e.clientY - rect.top) / rect.height) * e.currentTarget.height,
    };
  };

  const handlePadDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPointRef.current = getPadPoint(e);
  };

  const handlePadMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !padRef.current || !lastPointRef.current) return;
    const ctx = padRef.current.getContext('2d');
    if (!ctx) return;
    const next = getPadPoint(e);
    ctx.strokeStyle = inkColor;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
    ctx.lineTo(next.x, next.y);
    ctx.stroke();
    lastPointRef.current = next;
  };

  const handlePadUp = () => {
    drawingRef.current = false;
    lastPointRef.current = null;
  };

  return (
    <div className="space-y-5">
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl bg-slate-200/70 p-1 dark:bg-[#0B0F17]">
          <button
            type="button"
            onClick={() => setTab('photo')}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              tab === 'photo'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2434] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Photo Resizer &amp; KB</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('signature')}
            className={`inline-flex h-9 items-center gap-2 rounded-lg px-4 text-xs font-semibold transition-colors ${
              tab === 'signature'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-[#1B2434] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
            }`}
          >
            <PenTool className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Signature Pad &amp; Cleaner</span>
          </button>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          100% private — processed on your device, works offline.
        </p>
      </div>

      {tab === 'photo' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
          {/* Preview Canvas Area */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 min-h-[320px] dark:border-slate-700 dark:bg-[#0B0F17]">
            {outputUrl ? (
              <div className="flex flex-col items-center gap-4">
                <img
                  src={outputUrl}
                  alt="Compressed exam photo preview"
                  className="max-h-[320px] rounded-lg border border-slate-200 bg-white shadow-md dark:border-slate-700"
                />
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 tabular-nums dark:text-slate-300">
                  <span>Original: {formatBytes(photoOrigSize)}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                    Output: {isProcessing ? 'Compressing...' : formatBytes(outputSize)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {width} × {height} px
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131A26] dark:text-slate-100">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Change Photo</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  <button
                    type="button"
                    onClick={handleDownloadPhoto}
                    style={{ backgroundColor: accentColor }}
                    className="inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold text-white hover:opacity-95"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Download Photo</span>
                  </button>
                </div>
              </div>
            ) : (
              <label className="flex cursor-pointer flex-col items-center gap-3 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 text-blue-500">
                  <Upload className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-display text-base font-bold text-slate-900 dark:text-white">
                    Select a Photo
                  </p>
                  <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                    Upload JPG, PNG, or WebP to resize for SSC, UPSC, Railway, or Passport forms with exact KB compression.
                  </p>
                </div>
                <span
                  style={{ backgroundColor: accentColor }}
                  className="mt-1 inline-flex h-10 items-center rounded-lg px-5 text-xs font-semibold text-white"
                >
                  Choose Image
                </span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
              </label>
            )}
          </div>

          {/* Controls Panel */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
            <div>
              <label htmlFor="exam-preset" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Exam Preset
              </label>
              <select
                id="exam-preset"
                value={photoPreset}
                onChange={(e) => {
                  const id = e.target.value;
                  setPhotoPreset(id);
                  const preset = PHOTO_PRESETS.find((p) => p.id === id);
                  if (preset) {
                    setWidth(preset.width);
                    setHeight(preset.height);
                    setTargetKb(preset.targetKb);
                  }
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
              >
                {PHOTO_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="exam-w" className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                  Width (px)
                </label>
                <input
                  id="exam-w"
                  type="number"
                  min={64}
                  max={2000}
                  value={width}
                  onChange={(e) => {
                    setPhotoPreset('custom-photo');
                    setWidth(Number(e.target.value) || 350);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs tabular-nums text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="exam-h" className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                  Height (px)
                </label>
                <input
                  id="exam-h"
                  type="number"
                  min={64}
                  max={2000}
                  value={height}
                  onChange={(e) => {
                    setPhotoPreset('custom-photo');
                    setHeight(Number(e.target.value) || 450);
                  }}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs tabular-nums text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="exam-kb" className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                  Max Size (KB)
                </label>
                <input
                  id="exam-kb"
                  type="number"
                  min={5}
                  max={500}
                  value={targetKb}
                  onChange={(e) => setTargetKb(Number(e.target.value) || 45)}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs tabular-nums text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
                />
              </div>
              <div>
                <label htmlFor="exam-fmt" className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                  Format
                </label>
                <select
                  id="exam-fmt"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as 'image/jpeg' | 'image/png' | 'image/webp')}
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
                >
                  <option value="image/jpeg">JPG</option>
                  <option value="image/webp">WebP</option>
                  <option value="image/png">PNG</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Brightness</span>
                <span className="tabular-nums">{brightness}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={150}
                value={brightness}
                onChange={(e) => setBrightness(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Contrast</span>
                <span className="tabular-nums">{contrast}%</span>
              </div>
              <input
                type="range"
                min={60}
                max={160}
                value={contrast}
                onChange={(e) => setContrast(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">Background</span>
                {['#FFFFFF', '#DCEBFF', '#E5E7EB'].map((col) => (
                  <button
                    key={col}
                    type="button"
                    aria-label={`Background color ${col}`}
                    onClick={() => setBgColor(col)}
                    className={`h-6 w-6 rounded-full border ${
                      bgColor === col ? 'ring-2 ring-blue-500 ring-offset-1 border-slate-400' : 'border-slate-300'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  setBrightness(100);
                  setContrast(100);
                  setBgColor('#FFFFFF');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131A26]">
            <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
              Sign below with your mouse, finger, or stylus — or upload a paper signature photo to clean the background.
            </p>
            <canvas
              ref={padRef}
              width={700}
              height={260}
              onPointerDown={handlePadDown}
              onPointerMove={handlePadMove}
              onPointerUp={handlePadUp}
              onPointerCancel={handlePadUp}
              className="w-full touch-none cursor-crosshair rounded-xl border border-slate-300 bg-white"
            />
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={clearPad}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200"
                >
                  <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Clear</span>
                </button>
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#0B0F17] dark:text-slate-200">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Upload Paper Sign</span>
                  <input type="file" accept="image/*" onChange={handleSignUpload} className="hidden" />
                </label>
              </div>
              <button
                type="button"
                onClick={handleDownloadSignature}
                style={{ backgroundColor: accentColor }}
                className="inline-flex h-10 items-center gap-2 rounded-lg px-5 text-xs font-semibold text-white hover:opacity-95"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Download JPG</span>
              </button>
            </div>
          </div>

          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131A26]">
            <div>
              <label htmlFor="sign-preset" className="mb-1.5 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Output Size Preset
              </label>
              <select
                id="sign-preset"
                value={signPreset}
                onChange={(e) => {
                  const id = e.target.value;
                  setSignPreset(id);
                  const found = SIGN_PRESETS.find((p) => p.id === id);
                  if (found) setSignTargetKb(found.targetKb);
                }}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
              >
                {SIGN_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sign-kb" className="mb-1 block text-xs text-slate-500 dark:text-slate-400">
                Target Max Size (KB)
              </label>
              <input
                id="sign-kb"
                type="number"
                min={5}
                max={100}
                value={signTargetKb}
                onChange={(e) => setSignTargetKb(Number(e.target.value) || 18)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs tabular-nums text-slate-900 outline-none dark:border-slate-700 dark:bg-[#0B0F17] dark:text-white"
              />
            </div>

            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500 dark:text-slate-400">Ink Color</span>
              <div className="flex items-center gap-2">
                {[
                  { label: 'Black', color: '#0F172A' },
                  { label: 'Blue', color: '#1D4ED8' },
                ].map((c) => (
                  <button
                    key={c.color}
                    type="button"
                    onClick={() => setInkColor(c.color)}
                    className={`h-8 rounded-lg border px-3 text-xs font-medium ${
                      inkColor === c.color
                        ? 'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-400'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>Pen Thickness</span>
                <span className="tabular-nums">{strokeWidth.toFixed(1)} px</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={7}
                step={0.5}
                value={strokeWidth}
                onChange={(e) => setStrokeWidth(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </div>

            {signUploadedSrc && (
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>Background Clean Threshold</span>
                  <span className="tabular-nums">{signThreshold}</span>
                </div>
                <input
                  type="range"
                  min={100}
                  max={240}
                  value={signThreshold}
                  onChange={(e) => setSignThreshold(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
