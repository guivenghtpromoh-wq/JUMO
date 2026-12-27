import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";

const ADMIN_EMAIL = "guivenghtpromo@gmail.com";
const BUCKET = "jumo-product-media";
const MAX_FILE_BYTES = 50 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg","image/png","image/webp","image/gif","video/mp4","video/webm","video/quicktime"]);
const EXTENSIONS:Record<string,string>={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov"};
const ALLOWED_ORIGIN="https://jumo-vitrine.pages.dev";
const corsHeaders={"Access-Control-Allow-Origin":ALLOWED_ORIGIN,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, DELETE, OPTIONS","Vary":"Origin"};
function respond(data:unknown,status=200){return new Response(JSON.stringify(data),{status,headers:{...corsHeaders,"Content-Type":"application/json; charset=utf-8"}});}
async function verifyAdmin(request:Request):Promise<boolean>{
 const auth=request.headers.get("Authorization")||"";const token=auth.startsWith("Bearer ")?auth.slice(7):"";
 const url=Deno.env.get("SUPABASE_URL");const anon=Deno.env.get("SUPABASE_ANON_KEY")||Deno.env.get("SUPABASE_PUBLISHABLE_KEY");
 if(!token||!url||!anon)return false;
 const client=createClient(url,anon,{auth:{persistSession:false,autoRefreshToken:false}});
 const [{data,error},{data:claimsData,error:claimsError}]=await Promise.all([client.auth.getUser(token),client.auth.getClaims(token)]);
 return !error&&!claimsError&&Boolean(data.user?.email_confirmed_at)&&(data.user?.email?.toLowerCase()===ADMIN_EMAIL||data.user?.app_metadata?.role==="admin")&&claimsData.claims?.aal==="aal2";
}
function validSignature(type:string,b:Uint8Array):boolean{
 if(type==="image/jpeg")return b[0]===255&&b[1]===216&&b[2]===255;
 if(type==="image/png")return b[0]===137&&b[1]===80&&b[2]===78&&b[3]===71;
 if(type==="image/gif"){const s=String.fromCharCode(...b.slice(0,6));return s==="GIF87a"||s==="GIF89a";}
 if(type==="image/webp")return String.fromCharCode(...b.slice(0,4))==="RIFF"&&String.fromCharCode(...b.slice(8,12))==="WEBP";
 if(type==="video/mp4"||type==="video/quicktime")return String.fromCharCode(...b.slice(4,8))==="ftyp";
 if(type==="video/webm")return b[0]===26&&b[1]===69&&b[2]===223&&b[3]===163;
 return false;
}
function getStorageClient(){
 const url=Deno.env.get("SUPABASE_URL");const keysRaw=Deno.env.get("SUPABASE_SECRET_KEYS");
 if(!url)throw new Error("Supabase server URL is unavailable.");
 const secret=(keysRaw ? (JSON.parse(keysRaw) as Record<string,string>).default : undefined) || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 if(!secret)throw new Error("Supabase secret key is unavailable.");
 return createClient(url,secret,{auth:{persistSession:false,autoRefreshToken:false}});
}
Deno.serve(async(request:Request)=>{
 const origin=request.headers.get("Origin");
 if(request.method==="OPTIONS")return origin===ALLOWED_ORIGIN?new Response("ok",{headers:corsHeaders}):new Response("forbidden",{status:403});
 if(origin!==ALLOWED_ORIGIN)return respond({error:"Origine non autorisée."},403);
 if(request.method!=="POST"&&request.method!=="DELETE")return respond({error:"Méthode non autorisée."},405);
 if(!await verifyAdmin(request))return respond({error:"Accès administrateur refusé. Connectez-vous avec le compte autorisé."},401);
 let client: ReturnType<typeof getStorageClient>;try{client=getStorageClient();}catch{return respond({error:"Le stockage Supabase n’est pas configuré."},503);}
 const storage=client.storage.from(BUCKET);
 if(request.method==="POST"){
  let form:FormData;try{form=await request.formData();}catch{return respond({error:"Formulaire invalide."},400);}
  const file=form.get("file"),productId=form.get("productId");
  if(!(file instanceof File)||typeof productId!=="string"||!/^[a-zA-Z0-9_-]{1,128}$/.test(productId))return respond({error:"Fichier ou identifiant produit invalide."},400);
  const type=file.type.toLowerCase();if(!ALLOWED_TYPES.has(type))return respond({error:"Format non autorisé."},415);
  if(file.size<=0||file.size>MAX_FILE_BYTES)return respond({error:"Le fichier doit peser entre 1 octet et 50 Mo."},413);
  if(!validSignature(type,new Uint8Array(await file.slice(0,12).arrayBuffer())))return respond({error:"Le contenu ne correspond pas au format déclaré."},415);
  const kind=type.startsWith("image/")?"image":"video";const objectPath=`products/${productId}/${crypto.randomUUID()}.${EXTENSIONS[type]}`;
  const {error}=await storage.upload(objectPath,file,{cacheControl:"31536000",contentType:type,upsert:false});
  if(error){console.error("Supabase media upload:",error.message);return respond({error:"Impossible d’enregistrer le média."},500);}
  const {data}=storage.getPublicUrl(objectPath);
  return respond({id:objectPath,url:data.publicUrl,kind,mimeType:type,sizeBytes:file.size,originalName:file.name.slice(0,200)});
 }
 let body:{path?:unknown};try{body=await request.json();}catch{return respond({error:"Requête invalide."},400);}
 const objectPath=typeof body.path==="string"?body.path:"";const parts=objectPath.split("/");
 if(parts.length!==3||parts[0]!=="products"||!/^[a-zA-Z0-9_-]{1,128}$/.test(parts[1])||!/^[a-zA-Z0-9._-]{1,180}$/.test(parts[2])||parts[2].includes(".."))return respond({error:"Chemin média invalide."},400);
 const {error}=await storage.remove([objectPath]);if(error){console.error("Supabase media delete:",error.message);return respond({error:"Impossible de supprimer le média."},500);}
 return respond({deleted:true});
});
