import { JSDOM } from "jsdom";
import { writeFileSync } from "node:fs";
import { buildEpub } from "../src/epub";
import { cleanDom, packageImages, toXhtml } from "../src/render";

// HTML shaped like Obsidian's reading-view output, with the awkward bits.
const html = `<div class="markdown-rendered" style="position:fixed" data-x="1">
<pre class="frontmatter"><code>tags: x</code></pre>
<h2 data-heading="Zażółć gęślą jaźń"><span class="heading-collapse-indicator collapse-indicator"><svg></svg></span>Zażółć gęślą jaźń &amp; "quotes" &lt;tags&gt;</h2>
<p>Text with&nbsp;nbsp, a <a class="internal-link" data-href="Other" href="Other" target="_blank">wikilink</a>, an <a class="external-link" href="https://example.com/?a=1&b=2" target="_blank" rel="noopener">external link</a><br>and a break.\u000c</p>
<div class="callout" data-callout="note"><div class="callout-title"><div class="callout-icon"><svg viewBox="0 0 1 1"></svg></div><div class="callout-title-inner">Note</div></div><div class="callout-content"><p>Body</p></div></div>
<ul class="contains-task-list"><li class="task-list-item" data-task="x"><input type="checkbox" class="task-list-item-checkbox" checked disabled>Done</li></ul>
<pre><code class="language-js">if (a < b && c) {}</code><button class="copy-code-button">Copy</button></pre>
<table><thead><tr><th>A</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>
<p><span class="internal-embed image-embed is-loaded" src="pic.png" alt="pic"><img src="app://local/pic.png" width="300" @weird="1"></span></p>
<p><img src="https://example.com/missing.png" alt="gone"></p>
<p><svg viewBox="0 0 9 9" onload="evil()"><script>evil()</script><rect width="9" height="9" onclick="evil()"/></svg></p>
<hr><script>alert(1)</script>
</div>`;

const dom = new JSDOM(`<!doctype html><body>${html}</body>`);
const root = dom.window.document.body.firstElementChild as HTMLElement;
const png = Uint8Array.from(
  Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64"),
);

const images = await packageImages(root, async (img) =>
  img.getAttribute("src")!.startsWith("app://") ? { data: png, mime: "image/png" } : null,
);
cleanDom(root);
const xhtml = toXhtml(root, new dom.window.XMLSerializer());

const assert = (ok: boolean, msg: string) => {
  if (!ok) throw new Error("FAIL: " + msg);
  console.log("ok  " + msg);
};
assert(images.length === 1 && xhtml.includes('src="images/img1.png"'), "vault image packaged");
assert(xhtml.includes("[image: gone]"), "unloadable image replaced by alt text");
assert(!xhtml.includes("frontmatter") && !xhtml.includes("Copy") && !xhtml.includes("alert"), "chrome removed");
assert(!xhtml.includes('href="Other"') && xhtml.includes("wikilink"), "internal link flattened to text");
assert(xhtml.includes('href="https://example.com/?a=1&amp;b=2"'), "external link kept and escaped");
assert(!xhtml.includes("evil") && xhtml.includes("viewBox"), "SVG kept, its scripts and handlers stripped");
assert(!/style=|data-|target=|@weird|width="300"/.test(xhtml), "non-portable attributes stripped");
assert(!xhtml.includes("\u000c"), "control characters stripped");

const epub = buildEpub({
  title: 'Zażółć & "test" <note>',
  author: "Obsidian",
  language: "pl",
  bodyXhtml: xhtml,
  images,
  fontSizePercent: 100,
});
writeFileSync(process.argv[2], epub);
console.log(`wrote ${epub.length} bytes`);
