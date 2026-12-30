# Send to reMarkable

Sends an Obsidian note to your reMarkable tablet as a reflowable EPUB, through the reMarkable cloud. PDFs and EPUBs in the vault are sent as they are.

## Install

1. Copy this folder to `<your vault>/.obsidian/plugins/send-to-remarkable/` (only `main.js` and `manifest.json` are required).
2. In Obsidian: Settings → Community plugins → reload the list → enable **Send to reMarkable**.
3. Settings → Send to reMarkable → open the my.remarkable.com link, copy the one-time code, paste it, press **Connect**.

## Use

- Command palette: **Send current note to reMarkable** (assign a hotkey if you like)
- Right-click a note, PDF or EPUB → **Send to reMarkable**
- The tablet icon in the left ribbon

The document lands in the top level of your reMarkable library after the tablet syncs.

## What gets converted

The note is rendered with Obsidian's own renderer, so callouts, tables, task lists, footnotes, code blocks, embedded notes (`![[note]]`) and images (vault and web) come through. Frontmatter is dropped, links to other notes become plain text, web links stay.

Limits: LaTeX math and diagrams from plugins (Mermaid, Dataview charts) depend on Obsidian's CSS and may not render properly. Documents always go to the library's top level, and sending a note twice creates two documents.

## Notes

- This uses reMarkable's unofficial cloud API (the one their "Read on reMarkable" browser extension uses). If reMarkable changes it, the endpoints live in `src/cloud.ts`.
- The access token is stored unencrypted in `data.json` in the plugin folder, and it gives access to your reMarkable cloud library. Never commit or share that file. If it leaks, remove the device in your reMarkable account to revoke it.
- The plugin talks only to reMarkable's servers, plus any web images your note links to. It only uploads new documents: it never reads, changes or deletes what is on the tablet.
- Unofficial: not affiliated with or endorsed by reMarkable AS.

## Develop

    npm install
    npm run build   # type-check and bundle to main.js
    npm test        # converts sample HTML to test/sample.epub
