"use strict";
// This worker receives a local File and a public release record. There are no
// uploads, storage writes or third-party scripts. Match aish/release_manifest.py.
const signer = "b6b09d03a52c645775ae0178c5034c0f1e9daffb1eeb6114865509c3f58b14c1";
const limit = 192 * 1024 * 1024;
const bytes = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
async function digest(content) {
  const result = await crypto.subtle.digest("SHA-256", content);
  return Array.from(new Uint8Array(result), x => x.toString(16).padStart(2, "0")).join("");
}
function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value !== null && typeof value === "object") {
    return "{" + Object.keys(value).sort().map(key => canonical(key) + ":" + canonical(value[key])).join(",") + "}";
  }
  return JSON.stringify(value).replace(/[\u007f-\uffff]/g,
    char => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"));
}
async function trusted(platform, record) {
  const { signing, ...release } = record;
  if (signing?.algorithm !== "RS256") return false;
  const der = bytes(signing.public_key);
  if (await digest(der) !== signer) return false;
  const key = await crypto.subtle.importKey("spki", der,
    { name:"RSASSA-PKCS1-v1_5", hash:"SHA-256" }, false, ["verify"]);
  const payload = new TextEncoder().encode("Aish Rebuild release manifest v1\n" +
    canonical({ schema: 1, platform, release }));
  return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(signing.signature), payload);
}
self.onmessage = async ({ data }) => {
  const { file, record, previous, platform, expectedUrl } = data;
  let validated = false;
  try {
    if (!await trusted(platform, record)) return self.postMessage("unverified");
    if (record.artifact.url !== expectedUrl) return self.postMessage("outdated");
    const {size, sha256} = record.artifact;
    if (size > limit || size <= 0) return self.postMessage("oversize");
    validated = true;
    // A previous installer is only recognised by its full hash and its own
    // approved release signature. Size, extension and filename cannot prove it.
    const prior = previous?.[platform];
    const candidate = previous?.schema === 1 && prior?.version === "0.3.35"
      && prior.version !== record.version && file.size === prior.artifact?.size
      && file.size > 0 && file.size <= limit;
    if (file.size !== size && !candidate) return self.postMessage("different-size");
    const hash = await digest(await file.arrayBuffer());
    if (file.size === size && hash === sha256) return self.postMessage("match");
    if (candidate && hash === prior.artifact.sha256 && await trusted(platform, prior)) {
      return self.postMessage("previous");
    }
    self.postMessage(file.size === size ? "different" : "different-size");
  } catch {
    self.postMessage(validated ? "unreadable" : "unverified");
  }
};
