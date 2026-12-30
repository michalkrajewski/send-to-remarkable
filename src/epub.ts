import { zipSync, strToU8, type Zippable } from "fflate";

export interface EpubImage {
  /** path inside the EPUB, relative to OEBPS, e.g. "images/img1.png" */
  path: string;
  mime: string;
  data: Uint8Array;
}

export interface EpubInput {
  title: string;
  author: string;
  language: string;
  /** well-formed XHTML fragment for the body */
  bodyXhtml: string;
  images: EpubImage[];
  fontSizePercent: number;
}

export function escapeXml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stylesheet(fontSizePercent: number): string {
  return `
body { font-family: serif; font-size: ${fontSizePercent}%; line-height: 1.5; margin: 0 4%; }
h1, h2, h3, h4, h5, h6 { font-family: sans-serif; line-height: 1.25; margin: 1.4em 0 0.5em; page-break-after: avoid; }
h1 { font-size: 1.6em; } h2 { font-size: 1.35em; } h3 { font-size: 1.15em; }
p { margin: 0 0 0.8em; }
a { color: inherit; text-decoration: underline; }
img { max-width: 100%; height: auto; }
blockquote { margin: 1em 0; padding: 0 0 0 1em; border-left: 3px solid #666; }
pre { font-family: monospace; font-size: 0.8em; line-height: 1.35; white-space: pre-wrap; word-wrap: break-word; border: 1px solid #999; padding: 0.6em; margin: 1em 0; }
code { font-family: monospace; font-size: 0.9em; }
pre code { font-size: 1em; }
table { border-collapse: collapse; width: 100%; margin: 1em 0; font-size: 0.9em; }
th, td { border: 1px solid #666; padding: 0.3em 0.5em; text-align: left; vertical-align: top; }
th { font-family: sans-serif; }
hr { border: 0; border-top: 1px solid #666; margin: 1.5em 0; }
ul, ol { margin: 0 0 0.8em; padding-left: 1.5em; }
li { margin: 0.2em 0; }
mark { background: #ddd; }
.callout { border: 1px solid #666; border-left-width: 4px; padding: 0.5em 0.8em; margin: 1em 0; }
.callout-title { font-family: sans-serif; font-weight: bold; margin-bottom: 0.3em; }
.tag { font-family: sans-serif; font-size: 0.85em; }
.footnotes { font-size: 0.85em; }
input[type="checkbox"] { margin-right: 0.4em; }
`.trim();
}

export function buildEpub(input: EpubInput): Uint8Array {
  const title = escapeXml(input.title);
  const author = escapeXml(input.author);
  const lang = escapeXml(input.language || "en");
  const id = `urn:uuid:${crypto.randomUUID()}`;
  const modified = new Date().toISOString().replace(/\.\d+Z$/, "Z");

  const container = `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`;

  const imageItems = input.images
    .map(
      (img, i) =>
        `    <item id="img${i}" href="${escapeXml(img.path)}" media-type="${img.mime}"/>`,
    )
    .join("\n");

  const noteProps = /<svg[\s>]/.test(input.bodyXhtml) ? ' properties="svg"' : "";

  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="pub-id" xml:lang="${lang}">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">${id}</dc:identifier>
    <dc:title>${title}</dc:title>
    <dc:language>${lang}</dc:language>
    <dc:creator>${author}</dc:creator>
    <meta property="dcterms:modified">${modified}</meta>
  </metadata>
  <manifest>
    <item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
    <item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="css" href="style.css" media-type="text/css"/>
    <item id="note" href="note.xhtml" media-type="application/xhtml+xml"${noteProps}/>
${imageItems}
  </manifest>
  <spine toc="ncx">
    <itemref idref="note"/>
  </spine>
</package>`;

  const nav = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" xml:lang="${lang}">
<head><title>${title}</title></head>
<body>
  <nav epub:type="toc"><ol><li><a href="note.xhtml">${title}</a></li></ol></nav>
</body>
</html>`;

  const ncx = `<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
  <head><meta name="dtb:uid" content="${id}"/></head>
  <docTitle><text>${title}</text></docTitle>
  <navMap>
    <navPoint id="np1" playOrder="1"><navLabel><text>${title}</text></navLabel><content src="note.xhtml"/></navPoint>
  </navMap>
</ncx>`;

  const note = `<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="${lang}">
<head>
  <title>${title}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
${input.bodyXhtml}
</body>
</html>`;

  // The mimetype entry must come first and be stored uncompressed.
  const files: Zippable = {
    mimetype: [strToU8("application/epub+zip"), { level: 0 }],
    "META-INF/container.xml": strToU8(container),
    "OEBPS/content.opf": strToU8(opf),
    "OEBPS/nav.xhtml": strToU8(nav),
    "OEBPS/toc.ncx": strToU8(ncx),
    "OEBPS/style.css": strToU8(stylesheet(input.fontSizePercent)),
    "OEBPS/note.xhtml": strToU8(note),
  };
  for (const img of input.images) {
    files[`OEBPS/${img.path}`] = [img.data, { level: 0 }];
  }
  return zipSync(files, { level: 6 });
}
