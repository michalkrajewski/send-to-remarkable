import type { EpubImage } from "./epub";

/** UI chrome and things that cannot work on an e-reader. */
const REMOVE = [
  "script",
  "iframe",
  "button",
  "audio",
  "video",
  "object",
  "embed",
  ".copy-code-button",
  ".frontmatter",
  ".frontmatter-container",
  ".metadata-container",
  ".collapse-indicator",
  ".heading-collapse-indicator",
  ".list-collapse-indicator",
  ".callout-icon",
  ".callout-fold",
  ".markdown-embed-link",
  ".edit-block-button",
  ".list-bullet",
].join(",");

const KEEP_ANYWHERE = new Set(["class", "id", "title", "lang", "dir"]);
const KEEP_ON: Record<string, string[]> = {
  a: ["href"],
  img: ["src", "alt"],
  input: ["type", "checked", "disabled"],
  td: ["colspan", "rowspan"],
  th: ["colspan", "rowspan"],
  ol: ["start"],
};

const MIME_BY_EXT: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  svg: "image/svg+xml",
  webp: "image/webp",
};
const EXT_BY_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/svg+xml": "svg",
  "image/webp": "webp",
};

export function mimeForExtension(ext: string): string | undefined {
  return MIME_BY_EXT[ext.toLowerCase()];
}

export interface LoadedImage {
  data: Uint8Array;
  mime: string;
}

export type ImageLoader = (img: HTMLImageElement) => Promise<LoadedImage | null>;

/**
 * Pull every image into the EPUB and point the <img> at the packaged copy.
 * Images that cannot be loaded are replaced by their alt text.
 */
export async function packageImages(
  root: HTMLElement,
  load: ImageLoader,
): Promise<EpubImage[]> {
  const out: EpubImage[] = [];
  const imgs = Array.from(root.querySelectorAll("img"));
  for (const img of imgs) {
    let loaded: LoadedImage | null = null;
    try {
      loaded = await load(img);
    } catch {
      loaded = null;
    }
    const ext = loaded ? EXT_BY_MIME[loaded.mime.split(";")[0].trim()] : undefined;
    if (!loaded || !ext) {
      const alt = img.getAttribute("alt");
      const stub = root.ownerDocument.createElement("em");
      stub.textContent = alt ? `[image: ${alt}]` : "[image]";
      img.replaceWith(stub);
      continue;
    }
    const path = `images/img${out.length + 1}.${ext}`;
    out.push({ path, mime: `image/${ext === "jpg" ? "jpeg" : ext === "svg" ? "svg+xml" : ext}`, data: loaded.data });
    img.setAttribute("src", path);
    if (!img.hasAttribute("alt")) img.setAttribute("alt", "");
  }
  return out;
}

/** Strip Obsidian's UI chrome and anything that is not valid, portable XHTML. */
export function cleanDom(root: HTMLElement): void {
  const doc = root.ownerDocument;

  root.querySelectorAll(REMOVE).forEach((el) => el.remove());
  root.querySelectorAll("style").forEach((el) => {
    if (!el.closest("svg")) el.remove();
  });

  // Links between notes lead nowhere on the tablet: keep the text only.
  root.querySelectorAll("a").forEach((a) => {
    const href = a.getAttribute("href") ?? "";
    const external = /^(https?:|mailto:)/i.test(href);
    const footnote = href.startsWith("#");
    if (!external && !footnote) {
      const span = doc.createElement("span");
      while (a.firstChild) span.appendChild(a.firstChild);
      a.replaceWith(span);
    }
  });

  const all = [root, ...Array.from(root.querySelectorAll("*"))];
  for (const el of all) {
    if (el.closest("svg")) {
      // SVG needs its own attributes, but never event handlers or script links.
      for (const attr of Array.from(el.attributes)) {
        if (/^on/i.test(attr.name) || /^\s*javascript:/i.test(attr.value)) {
          el.removeAttribute(attr.name);
        }
      }
      continue;
    }
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      const keep = KEEP_ANYWHERE.has(name) || (KEEP_ON[el.localName] ?? []).includes(name);
      if (!keep) el.removeAttribute(attr.name);
    }
  }
}

/** Serialize to well-formed XHTML, without characters XML 1.0 forbids. */
export function toXhtml(root: HTMLElement, serializer: XMLSerializer): string {
  return serializer
    .serializeToString(root)
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "");
}
