const enc = new TextEncoder();
async function key(pin, salt) {
  const base = await crypto.subtle.importKey(
    "raw",
    enc.encode(pin),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function lock(pin, records) {
  const salt = crypto.getRandomValues(new Uint8Array(16)),
    iv = crypto.getRandomValues(new Uint8Array(12));
  return {
    salt,
    iv,
    data: await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      await key(pin, salt),
      enc.encode(JSON.stringify(records)),
    ),
  };
}
export async function unlock(pin, x) {
  return JSON.parse(
    new TextDecoder().decode(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: x.iv },
        await key(pin, x.salt),
        x.data,
      ),
    ),
  );
}
