import { auth } from './firebase.ts';
import {
  SUPABASE_MEDIA_BUCKET,
  SUPABASE_MEDIA_FUNCTION_URL,
  SUPABASE_PUBLISHABLE_KEY,
} from './supabaseConfig.ts';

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

async function getAdminToken(): Promise<string> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Connexion administrateur requise pour gérer les médias.');
  }
  return user.getIdToken();
}

function getStorageObjectPath(value: string): string | null {
  try {
    const url = new URL(value);
    const marker = `/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/`;
    const index = url.pathname.indexOf(marker);
    if (index === -1 || url.origin !== new URL(SUPABASE_MEDIA_FUNCTION_URL).origin) return null;
    return decodeURIComponent(url.pathname.slice(index + marker.length));
  } catch {
    return null;
  }
}

export async function uploadMediaWithProgress(
  file: File,
  productId: string,
  onProgress: (percent: number) => void,
): Promise<UploadedMediaResult> {
  const validationError = validateMediaFile(file);
  if (validationError) throw new Error(validationError);
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(productId)) {
    throw new Error('Identifiant produit invalide.');
  }

  const token = await getAdminToken();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', SUPABASE_MEDIA_FUNCTION_URL, true);
    xhr.setRequestHeader('apikey', SUPABASE_PUBLISHABLE_KEY);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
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
        reject(new Error('Réponse Supabase invalide lors du téléversement.'));
      }
    };

    xhr.onerror = () => reject(new Error('Erreur réseau pendant le téléversement.'));
    xhr.onabort = () => reject(new Error('Téléversement annulé.'));
    const formData = new FormData();
    formData.append('file', file, file.name);
    formData.append('productId', productId);
    xhr.send(formData);
  });
}

export async function deleteUploadedMedia(urlOrPath: string): Promise<void> {
  const legacyPath = urlOrPath.startsWith('/api/media/')
    ? urlOrPath.slice('/api/media/'.length)
    : null;

  if (legacyPath) {
    const token = await getAdminToken();
    const response = await fetch(`/api/media/${encodeURIComponent(legacyPath)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!response.ok) throw new Error('Impossible de supprimer le fichier média.');
    return;
  }

  const path = getStorageObjectPath(urlOrPath) || (
    urlOrPath.startsWith('products/') ? urlOrPath : null
  );
  if (!path || path.split('/').length !== 3 || path.includes('..')) {
    throw new Error('Chemin du média Supabase invalide.');
  }

  const token = await getAdminToken();
  const response = await fetch(SUPABASE_MEDIA_FUNCTION_URL, {
    method: 'DELETE',
    headers: {
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ path }),
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data?.error || 'Impossible de supprimer le fichier média.');
  }
}
