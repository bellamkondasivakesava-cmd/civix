export interface OptimizedImageResult {
  dataUrl: string;
  base64: string;
  mimeType: string;
  width: number;
  height: number;
  originalBytes: number;
  optimizedBytes: number;
}

/**
 * Fast client-side image resizer & JPEG compressor.
 * Reduces 4-12 MB smartphone photos down to ~90-180 KB at 1024px max dimension
 * so Gemini Vision receives crisp hazard detail with 5x-10x faster upload & analysis.
 */
export function optimizeImageDataUrl(
  sourceDataUrl: string,
  maxDimension = 1024,
  quality = 0.82,
): Promise<OptimizedImageResult> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, width);
        canvas.height = Math.max(1, height);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas 2D context unavailable'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        const origBase64 = sourceDataUrl.includes(',') ? sourceDataUrl.split(',')[1] : sourceDataUrl;

        resolve({
          dataUrl,
          base64,
          mimeType: 'image/jpeg',
          width: canvas.width,
          height: canvas.height,
          originalBytes: Math.round((origBase64.length * 3) / 4),
          optimizedBytes: Math.round((base64.length * 3) / 4),
        });
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => reject(new Error('Could not decode uploaded image'));
    img.src = sourceDataUrl;
  });
}

export function optimizeImageFile(
  file: File,
  maxDimension = 1024,
  quality = 0.82,
): Promise<OptimizedImageResult> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Invalid file data'));
        return;
      }
      try {
        const optimized = await optimizeImageDataUrl(reader.result, maxDimension, quality);
        resolve(optimized);
      } catch {
        const base64 = reader.result.includes(',') ? reader.result.split(',')[1] : reader.result;
        resolve({
          dataUrl: reader.result,
          base64,
          mimeType: file.type || 'image/jpeg',
          width: 0,
          height: 0,
          originalBytes: file.size,
          optimizedBytes: file.size,
        });
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}
