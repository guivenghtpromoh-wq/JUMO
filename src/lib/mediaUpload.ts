import { auth } from './firebase.ts';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;

export interface UploadedMediaResult {
  id: string;
  url: string;
  kind: 'image' | 'video';
  mimeType: string;
  sizeBytes: number;
  originalName: string;
}

export function validateMediaFile(file: File): string | null {
  const isImage = ALLOWED_IMAGE_TYPES.includes(file.type);
  const isVideo = ALLOWED_VIDEO_TYPES.includes(file.type);
  if (!isImage && !isVideo) {
    return 'Format non pris en charge. Sélectionnez une image (JPG, PNG, WebP, GIF) ou une vidéo (MP4, WebM, MOV).';
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return 'Le fichier dépasse la taille maximale autorisée de 50 Mo.';
  }
  if (file.size === 0) {
    return 'Le fichier sélectionné est vide.';
  }
  return null;
}

export async function uploadMediaWithProgress(
  file: File,
  onProgress: (percent: number) => void,
): Promise<UploadedMediaResult> {
  const validationError = validateMediaFile(file);
  if (validationError) {
    throw new Error(validationError);
  }
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Connexion administrateur requise pour téléverser un fichier.');
  }
  const token = await user.getIdToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/media', true);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as UploadedMediaResult);
        } else {
          reject(new Error(data?.error || 'Échec du téléversement du fichier.'));
        }
      } catch {
        reject(new Error('Réponse serveur invalide lors du téléversement.'));
      }
    };

    xhr.onerror = () => reject(new Error('Erreur réseau pendant le téléversement.'));
    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

export async function deleteUploadedMedia(filename: string): Promise<void> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) return;
  const token = await user.getIdToken();
  const safe = filename.replace('/api/media/', '');
  await fetch(`/api/media/${encodeURIComponent(safe)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
}
