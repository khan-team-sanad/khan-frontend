import imageCompression from 'browser-image-compression';
import { appConfig } from '@/config/appConfig';

/**
 * Shrinks a photo before upload (C69): at most `maxUploadMB` and `maxWidthOrHeight` px,
 * in a web worker. If compression is impossible (old browser, test environment) the
 * original file is returned and the server still enforces its own limit.
 *
 * @param {File} file
 * @returns {Promise<File>}
 */
export async function compressImage(file) {
  if (!appConfig.images.acceptedTypes.includes(file.type)) {
    throw new Error('UNSUPPORTED_TYPE');
  }
  // Without createImageBitmap (old browsers, jsdom) the library could wait forever on an
  // image that never decodes: send the original, the server enforces its own limit.
  if (typeof window === 'undefined' || typeof window.createImageBitmap !== 'function') return file;
  try {
    const out = await imageCompression(file, {
      maxSizeMB: appConfig.images.maxUploadMB,
      maxWidthOrHeight: appConfig.images.maxWidthOrHeight,
      useWebWorker: true,
      initialQuality: 0.8,
    });
    return new File([out], file.name, { type: out.type || file.type });
  } catch {
    return file;
  }
}
