const JWT_SECRET = process.env.JWT_SECRET || "enterprise-platform-ultra-secure-key-2026";
const encoder = new TextEncoder();

/**
 * Encodes a string or bytes to Base64URL
 */
function base64url(source: Uint8Array | string): string {
  let str = "";
  if (typeof source === "string") {
    str = btoa(unescape(encodeURIComponent(source)));
  } else {
    str = btoa(String.fromCharCode(...source));
  }
  return str.replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

/**
 * Decodes a Base64URL string back to standard string
 */
function base64urlDecode(source: string): string {
  let base64 = source.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  return decodeURIComponent(escape(atob(base64)));
}

/**
 * Converts Base64URL string to Uint8Array
 */
function base64urlToBytes(source: string): Uint8Array {
  let base64 = source.replace(/-/g, "+").replace(/_/g, "/");
  while (base64.length % 4) {
    base64 += "=";
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Import HMAC key
 */
async function getHmacKey(secret: string): Promise<CryptoKey> {
  const secretBuf = encoder.encode(secret);
  return crypto.subtle.importKey(
    "raw",
    secretBuf,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

/**
 * Signs a payload with HS256 algorithm and returns a JWT
 */
export async function signJwt(payload: any, expiresInMinutes: number = 60): Promise<string> {
  const header = {
    alg: "HS256",
    typ: "JWT",
  };

  const now = Math.floor(Date.now() / 1000);
  const exp = now + expiresInMinutes * 60;

  const fullPayload = {
    ...payload,
    iat: now,
    exp: exp,
  };

  const encodedHeader = base64url(JSON.stringify(header));
  const encodedPayload = base64url(JSON.stringify(fullPayload));

  const signatureInput = `${encodedHeader}.${encodedPayload}`;
  
  const key = await getHmacKey(JWT_SECRET);
  const signatureBuf = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(signatureInput)
  );

  const encodedSignature = base64url(new Uint8Array(signatureBuf));

  return `${signatureInput}.${encodedSignature}`;
}

/**
 * Verifies a JWT and returns the parsed payload, or null if invalid/expired
 */
export async function verifyJwt(token: string): Promise<any | null> {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;

    const [encodedHeader, encodedPayload, encodedSignature] = parts;
    const signatureInput = `${encodedHeader}.${encodedPayload}`;

    const key = await getHmacKey(JWT_SECRET);
    const signatureBytes = base64urlToBytes(encodedSignature);
    
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes as any,
      encoder.encode(signatureInput)
    );

    if (!isValid) {
      return null;
    }

    const payload = JSON.parse(base64urlDecode(encodedPayload));
    const now = Math.floor(Date.now() / 1000);

    if (payload.exp && now > payload.exp) {
      return null;
    }

    return payload;
  } catch (e) {
    return null;
  }
}
