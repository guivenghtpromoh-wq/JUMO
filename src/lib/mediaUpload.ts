import { supabase } from './supabase.ts';
import { JUMO_API_URL, SUPABASE_MEDIA_BUCKET, SUPABASE_MEDIA_FUNCTION_URL, SUPABASE_PUBLISHABLE_KEY } from './supabaseConfig.ts';

export const ALLOWED_IMAGE_TYPES = ['image/jpeg','image/png','image/webp','image/gif'];
export const ALLOWED_VIDEO_TYPES = ['video/mp4','video/webm','video/quicktime'];
export const MAX_MEDIA_BYTES = 50 * 1024 * 1024;
export interface UploadedMediaResult { id:string; url:string; kind:'image'|'video'; mimeType:string; sizeBytes:number; originalName:string; }
export function validateMediaFile(file:File):string|null {
  if(!ALLOWED_IMAGE_TYPES.includes(file.type)&&!ALLOWED_VIDEO_TYPES.includes(file.type)) return 'Format non pris en charge. Sélectionnez une image JPG, PNG, WebP, GIF ou une vidéo MP4, WebM, MOV.';
  if(file.size>MAX_MEDIA_BYTES) return 'Le fichier dépasse la taille maximale autorisée de 50 Mo.';
  if(file.size===0) return 'Le fichier sélectionné est vide.';
  return null;
}
async function getAdminToken():Promise<string>{
  const {data,error}=await supabase.auth.getSession();
  if(error||!data.session?.access_token) throw new Error('Connexion administrateur Supabase requise.');
  return data.session.access_token;
}
function getStorageObjectPath(value:string):string|null{
  try{const url=new URL(value);const marker=`/storage/v1/object/public/${SUPABASE_MEDIA_BUCKET}/`;const i=url.pathname.indexOf(marker);if(i<0||url.origin!==new URL(SUPABASE_MEDIA_FUNCTION_URL).origin)return null;return decodeURIComponent(url.pathname.slice(i+marker.length));}catch{return null;}
}
export async function uploadMediaWithProgress(file:File,productId:string,onProgress:(percent:number)=>void):Promise<UploadedMediaResult>{
  const invalid=validateMediaFile(file);if(invalid)throw new Error(invalid);
  if(!/^[a-zA-Z0-9_-]{1,128}$/.test(productId))throw new Error('Identifiant produit invalide.');
  const token=await getAdminToken();
  return new Promise((resolve,reject)=>{
    const xhr=new XMLHttpRequest();xhr.open('POST',`${JUMO_API_URL}/api/media`,true);
    xhr.setRequestHeader('apikey',SUPABASE_PUBLISHABLE_KEY);xhr.setRequestHeader('Authorization',`Bearer ${token}`);
    xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(Math.round(e.loaded/e.total*100));};
    xhr.onload=()=>{try{const body=JSON.parse(xhr.responseText);if(xhr.status>=200&&xhr.status<300)resolve(body as UploadedMediaResult);else reject(new Error(body?.error||'Échec du téléversement.'));}catch{reject(new Error('Réponse Supabase invalide.'));}};
    xhr.onerror=()=>reject(new Error('Erreur réseau pendant le téléversement.'));
    xhr.onabort=()=>reject(new Error('Téléversement annulé.'));
    const form=new FormData();form.append('file',file,file.name);form.append('productId',productId);xhr.send(form);
  });
}
export async function deleteUploadedMedia(urlOrPath:string):Promise<void>{
  const path=getStorageObjectPath(urlOrPath)||(urlOrPath.startsWith('products/')?urlOrPath:null);
  if(!path||path.split('/').length!==3||path.includes('..'))throw new Error('Chemin du média Supabase invalide.');
  const token=await getAdminToken();
  const response=await fetch(`${JUMO_API_URL}/api/media`,{method:'DELETE',headers:{apikey:SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({path})});
  if(!response.ok){const body=await response.json().catch(()=>({}));throw new Error(body?.error||'Impossible de supprimer le fichier média.');}
}
