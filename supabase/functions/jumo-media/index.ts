import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2.121.0";
import { createRemoteJWKSet, jwtVerify } from "npm:jose@6.3.1";

const FIREBASE_PROJECT_ID = "gen-lang-client-0901619450";
const ADMIN_EMAIL = "guivenghtpromo@gmail.com";
const BUCKET = "jumo-product-media";
const MAX_FILE_BYTES = 50 * 1024 * 1024;

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "video/mp4",
  "video/webm",
  "video/quicktime",
]);

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov",
};

const firebaseJwks = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, DELETE, OPTIONS",
  "Vary": "Origin",
};

function respond(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

async function verifyAdmin(request: Request): Promise<boolean> {
  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  if (!token) return false;

  try {
    const { payload } = await jwtVerify(token, firebaseJwks, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
      algorithms: ["RS256"],
    });

    const email = typeof payload.email === "string" ? payload.email.toLowerCase() : "";
    const authTime = Number(payload.auth_time);
    const issuedAt = Number(payload.iat);
    const now = Math.floor(Date.now() / 1000);

    if (
      !payload.sub ||
      email !== ADMIN_EMAIL ||
      payload.email_verified !== true ||
      !Number.isFinite(authTime) ||
      !Number.isFinite(issuedAt) ||
      authTime > now + 60 ||
      issuedAt > now + 60
    ) {
      return false;
    }

    return true;
  } catch {
    return null;
  }
}

function hasValidFileSignature(type: string, bytes: Uint8Array): boolean {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (type === "image/gif") {
    const signature = String.fromCharCode(...bytes.slice(0, 6));
    return signature === "GIF87a" || signature === "GIF89a";
  }
  if (type === "image/webp") {
    return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  }
  if (type === "video/mp4" || type === "video/quicktime") {
    return String.fromCharCode(...bytes.slice(4, 8)) === "ftyp";
  }
  if (type === "video/webm") {
    return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  }
  return false;
}

function getStorageClient() {
  const url = Deno.env.get("SUPABASE_URL");
  const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (!url || !secretKeysRaw) throw new Error("Supabase server credentials are unavailable.");

  const secretKeys = JSON.parse(secretKeysRaw) as Record<string, string>;
  const secretKey = secretKeys.default;
  if (!secretKey) throw new Error("Supabase default secret key is unavailable.");

  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST" && request.method !== "DELETE") {
    return respond({ error: "Méthode non autorisée." }, 405);
  }

  const isAdmin = await verifyAdmin(request);
  if (!isAdmin) {
    return respond({ error: "Accès administrateur refusé. Reconnectez-vous avec le compte autorisé." }, 401);
  }

  let storageClient: ReturnType<typeof getStorageClient> | null = null;
  try {
    storageClient = getStorageClient();
  } catch (error) {
    console.error("Supabase storage client configuration error:", error);
  }
  if (!storageClient) {
    return respond({ error: "Le stockage Supabase n’est pas correctement configuré." }, 503);
  }
  const storage = storageClient.storage.from(BUCKET);

  if (request.method === "POST") {
    let form: FormData;
    try {
      form = await request.formData();
    } catch {
      return respond({ error: "Formulaire de téléversement invalide." }, 400);
    }

    const file = form.get("file");
    const productId = form.get("productId");

    if (!(file instanceof File) || typeof productId !== "string" || !/^[a-zA-Z0-9_-]{1,128}$/.test(productId)) {
      return respond({ error: "Fichier ou identifiant produit invalide." }, 400);
    }

    const mimeType = file.type.toLowerCase();
    if (!ALLOWED_TYPES.has(mimeType)) {
      return respond({ error: "Format de fichier non autorisé." }, 415);
    }
    if (file.size <= 0 || file.size > MAX_FILE_BYTES) {
      return respond({ error: "Le fichier doit peser entre 1 octet et 50 Mo." }, 413);
    }

    const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer());
    if (!hasValidFileSignature(mimeType, signature)) {
      return respond({ error: "Le contenu du fichier ne correspond pas à son format déclaré." }, 415);
    }

    const kind = mimeType.startsWith("image/") ? "image" : "video";
    const path = `products/${productId}/${crypto.randomUUID()}.${EXTENSIONS[mimeType]}`;

    const { error } = await storage.upload(path, file, {
      cacheControl: "31536000",
      contentType: mimeType,
      upsert: false,
    });

    if (error) {
      console.error("Supabase product media upload failed:", error.message);
      return respond({ error: "Impossible d’enregistrer ce média dans Supabase." }, 500);
    }

    const { data } = storage.getPublicUrl(path);
    return respond({
      id: path,
      url: data.publicUrl,
      kind,
      mimeType,
      sizeBytes: file.size,
      originalName: file.name.slice(0, 200),
    });
  }

  let body: { path?: unknown };
  try {
    body = await request.json();
  } catch {
    return respond({ error: "Requête de suppression invalide." }, 400);
  }

  const path = typeof body.path === "string" ? body.path : "";
  const parts = path.split("/");
  if (
    parts.length !== 3 ||
    parts[0] !== "products" ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(parts[1]) ||
    !/^[a-zA-Z0-9._-]{1,180}$/.test(parts[2]) ||
    parts[2].includes("..")
  ) {
    return respond({ error: "Chemin de média invalide." }, 400);
  }

  const { error } = await storage.remove([path]);
  if (error) {
    console.error("Supabase product media deletion failed:", error.message);
    return respond({ error: "Impossible de supprimer ce média dans Supabase." }, 500);
  }

  return respond({ deleted: true });
});
