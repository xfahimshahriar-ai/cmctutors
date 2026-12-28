export interface CompressOptions {
  maxWidth: number;
  maxHeight: number;
  targetMaxBytes: number;
  initialQuality?: number;
}

export interface CompressedImageResult {
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
}

export function estimateDataUrlBytes(dataUrl: string): number {
  const comma = dataUrl.indexOf(',');
  if (comma === -1) return dataUrl.length;
  const base64Length = dataUrl.length - comma - 1;
  return Math.floor((base64Length * 3) / 4);
}

/**
 * Compresses an uploaded image file client-side via HTML Canvas so verification
 * documents (Student ID, NID) and avatars stay lightweight and safely under
 * Firestore document size limits.
 */
export async function compressImageFile(
  file: File,
  options: CompressOptions
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files are supported.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const element = new Image();
    element.onload = () => resolve(element);
    element.onerror = () => reject(new Error('Failed to load image for compression.'));
    element.src = rawDataUrl;
  });

  let { width, height } = img;
  const scale = Math.min(1, options.maxWidth / width, options.maxHeight / height);
  width = Math.max(1, Math.round(width * scale));
  height = Math.max(1, Math.round(height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas context unavailable.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);

  let quality = options.initialQuality ?? 0.78;
  let dataUrl = canvas.toDataURL('image/jpeg', quality);
  let sizeBytes = estimateDataUrlBytes(dataUrl);

  while (sizeBytes > options.targetMaxBytes && quality > 0.34) {
    quality = Math.max(0.32, quality - 0.1);
    dataUrl = canvas.toDataURL('image/jpeg', quality);
    sizeBytes = estimateDataUrlBytes(dataUrl);
  }

  // If still slightly large, shrink dimensions once more
  if (sizeBytes > options.targetMaxBytes) {
    const shrink = 0.72;
    canvas.width = Math.max(1, Math.round(width * shrink));
    canvas.height = Math.max(1, Math.round(height * shrink));
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    dataUrl = canvas.toDataURL('image/jpeg', 0.62);
    sizeBytes = estimateDataUrlBytes(dataUrl);
    width = canvas.width;
    height = canvas.height;
  }

  return { dataUrl, sizeBytes, width, height };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}
