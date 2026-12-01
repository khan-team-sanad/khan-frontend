import { http } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import { mapMedia } from '@/api/mappers/admin';

/** POST /media (multipart) → { id, url } (C69). */
export const mediaService = {
  /** @param {File} file  @param {{ onProgress?: (pct: number) => void }} [options] */
  upload: (file, { onProgress } = {}) => {
    const form = new FormData();
    form.append('file', file);
    return http
      .post(endpoints.media, form, {
        onUploadProgress: (e) => {
          if (onProgress && e.total) onProgress(Math.round((e.loaded / e.total) * 100));
        },
      })
      .then(mapMedia);
  },
};
