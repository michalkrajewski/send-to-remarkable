import { requestUrl } from "obsidian";

// Endpoints used by reMarkable's own "Read on reMarkable" browser extension.
// The API is unofficial: if reMarkable changes it, these are the lines to update.
const AUTH_HOST = "https://webapp-prod.cloud.remarkable.engineering";
const UPLOAD_HOST = "https://internal.cloud.remarkable.com";

export class CloudError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
  }
}

function uuid4(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function base64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let bin = "";
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin);
}

/** Exchange the 8-character one-time code for a long-lived device token. */
export async function registerDevice(code: string): Promise<string> {
  const clean = code.trim().toLowerCase();
  if (clean.length !== 8) {
    throw new CloudError("The one-time code should be 8 characters long.");
  }
  const resp = await requestUrl({
    url: `${AUTH_HOST}/token/json/2/device/new`,
    method: "POST",
    contentType: "application/json",
    headers: { Authorization: "Bearer" },
    body: JSON.stringify({
      code: clean,
      deviceDesc: "browser-chrome",
      deviceID: uuid4(),
    }),
    throw: false,
  });
  if (resp.status >= 400 || !resp.text) {
    throw new CloudError(
      `reMarkable rejected the code (HTTP ${resp.status}). Codes expire after a few minutes: get a fresh one and try again.`,
      resp.status,
    );
  }
  return resp.text.trim();
}

async function sessionToken(deviceToken: string): Promise<string> {
  const resp = await requestUrl({
    url: `${AUTH_HOST}/token/json/2/user/new`,
    method: "POST",
    headers: { Authorization: `Bearer ${deviceToken}` },
    throw: false,
  });
  if (resp.status >= 400 || !resp.text) {
    throw new CloudError(
      `Could not sign in to reMarkable (HTTP ${resp.status}). Reconnect in the plugin settings.`,
      resp.status,
    );
  }
  return resp.text.trim();
}

export class RemarkableCloud {
  private session: string | null = null;

  constructor(private readonly deviceToken: string) {}

  /** Upload a document to the root of the reMarkable library. Returns its id. */
  async upload(name: string, bytes: ArrayBuffer, mime: string): Promise<string> {
    let resp = await this.post(name, bytes, mime);
    if (resp.status === 401 || resp.status === 403) {
      this.session = null; // session tokens are short-lived: refresh once
      resp = await this.post(name, bytes, mime);
    }
    if (resp.status >= 400) {
      throw new CloudError(
        `Upload failed (HTTP ${resp.status})${resp.text ? `: ${resp.text.slice(0, 200)}` : ""}`,
        resp.status,
      );
    }
    try {
      return (resp.json as { docID?: string }).docID ?? "";
    } catch {
      return "";
    }
  }

  private async post(name: string, bytes: ArrayBuffer, mime: string) {
    if (!this.session) this.session = await sessionToken(this.deviceToken);
    return requestUrl({
      url: `${UPLOAD_HOST}/doc/v2/files`,
      method: "POST",
      contentType: mime,
      headers: {
        Authorization: `Bearer ${this.session}`,
        "rm-meta": base64Utf8(JSON.stringify({ file_name: name })),
        "rm-source": "RoR-Browser",
      },
      body: bytes,
      throw: false,
    });
  }
}
