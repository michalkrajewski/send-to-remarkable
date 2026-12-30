import {
  App,
  Component,
  MarkdownRenderer,
  Notice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  getFrontMatterInfo,
  getLinkpath,
  requestUrl,
} from "obsidian";
import { CloudError, RemarkableCloud, registerDevice } from "./cloud";
import { buildEpub } from "./epub";
import {
  cleanDom,
  mimeForExtension,
  packageImages,
  toXhtml,
  type LoadedImage,
} from "./render";

interface Settings {
  deviceToken: string;
  addTitleHeading: boolean;
  fontSizePercent: number;
  author: string;
  language: string;
}

const DEFAULTS: Settings = {
  deviceToken: "",
  addTitleHeading: true,
  fontSizePercent: 100,
  author: "Obsidian",
  language: "en",
};

const CONNECT_URL = "https://my.remarkable.com/device/browser/connect";
const SENDABLE = new Set(["md", "pdf", "epub"]);

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

export default class SendToRemarkablePlugin extends Plugin {
  settings: Settings = DEFAULTS;
  private cloud: RemarkableCloud | null = null;

  async onload() {
    this.settings = Object.assign({}, DEFAULTS, await this.loadData());
    this.addSettingTab(new SettingsTab(this.app, this));

    this.addRibbonIcon("tablet", "Send current note to reMarkable", () => {
      const file = this.app.workspace.getActiveFile();
      if (file && SENDABLE.has(file.extension)) void this.send(file);
      else new Notice("Open a note, PDF or EPUB to send it to reMarkable.");
    });

    this.addCommand({
      id: "send-current-note",
      name: "Send current note to reMarkable",
      checkCallback: (checking) => {
        const file = this.app.workspace.getActiveFile();
        if (!file || !SENDABLE.has(file.extension)) return false;
        if (!checking) void this.send(file);
        return true;
      },
    });

    this.registerEvent(
      this.app.workspace.on("file-menu", (menu, file) => {
        if (!(file instanceof TFile) || !SENDABLE.has(file.extension)) return;
        menu.addItem((item) =>
          item
            .setTitle("Send to reMarkable")
            .setIcon("tablet")
            .onClick(() => void this.send(file)),
        );
      }),
    );
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }

  async connect(code: string) {
    this.settings.deviceToken = await registerDevice(code);
    this.cloud = null;
    await this.saveSettings();
  }

  async disconnect() {
    this.settings.deviceToken = "";
    this.cloud = null;
    await this.saveSettings();
  }

  async send(file: TFile) {
    if (!this.settings.deviceToken) {
      new Notice("Connect your reMarkable account first: Settings → Send to reMarkable.");
      return;
    }
    const progress = new Notice(`Sending “${file.basename}” to reMarkable…`, 0);
    try {
      let bytes: ArrayBuffer;
      let mime: string;
      if (file.extension === "md") {
        const epub = await this.noteToEpub(file);
        bytes = epub.buffer.slice(epub.byteOffset, epub.byteOffset + epub.byteLength) as ArrayBuffer;
        mime = "application/epub+zip";
      } else {
        bytes = await this.app.vault.readBinary(file);
        mime = file.extension === "pdf" ? "application/pdf" : "application/epub+zip";
      }
      this.cloud ??= new RemarkableCloud(this.settings.deviceToken);
      await this.cloud.upload(file.basename, bytes, mime);
      progress.hide();
      new Notice(`Sent “${file.basename}”. It appears once your tablet syncs.`);
    } catch (err) {
      progress.hide();
      console.error("Send to reMarkable failed", err);
      const msg = err instanceof Error ? err.message : String(err);
      new Notice(
        err instanceof CloudError ? msg : `Could not send “${file.basename}”: ${msg}`,
        10000,
      );
    }
  }

  private async noteToEpub(file: TFile): Promise<Uint8Array> {
    const raw = await this.app.vault.cachedRead(file);
    const markdown = raw.slice(getFrontMatterInfo(raw).contentStart);

    // Render with Obsidian's own renderer so wikilinks, embeds, callouts and
    // plugin output look like they do in reading view.
    const host = document.body.createDiv({ cls: "markdown-rendered" });
    host.setCssStyles({ position: "fixed", left: "-10000px", top: "0", width: "800px" });
    const component = new Component();
    component.load();
    try {
      await MarkdownRenderer.render(this.app, markdown, host, file.path, component);
      await this.waitForEmbeds(host);

      const images = await packageImages(host, (img) => this.loadImage(img, file.path));
      cleanDom(host);

      if (this.settings.addTitleHeading) {
        const first = host.querySelector("h1");
        const alreadyTitled =
          first !== null &&
          first.textContent?.trim().toLowerCase() === file.basename.trim().toLowerCase();
        if (!alreadyTitled) {
          const h1 = document.createElement("h1");
          h1.textContent = file.basename;
          host.prepend(h1);
        }
      }

      return buildEpub({
        title: file.basename,
        author: this.settings.author,
        language: this.settings.language,
        bodyXhtml: toXhtml(host, new XMLSerializer()),
        images,
        fontSizePercent: this.settings.fontSizePercent,
      });
    } finally {
      component.unload();
      host.remove();
    }
  }

  /** Embedded notes and images load after render() resolves; give them a moment. */
  private async waitForEmbeds(host: HTMLElement) {
    const deadline = Date.now() + 3000;
    await sleep(100);
    while (
      Date.now() < deadline &&
      host.querySelector(".internal-embed:not(.is-loaded)") !== null
    ) {
      await sleep(100);
    }
  }

  private async loadImage(img: HTMLImageElement, sourcePath: string): Promise<LoadedImage | null> {
    const src = img.getAttribute("src") ?? "";

    // ![[image.png]] — read straight from the vault.
    const linktext = img.closest(".internal-embed")?.getAttribute("src");
    if (linktext) {
      const target = this.app.metadataCache.getFirstLinkpathDest(getLinkpath(linktext), sourcePath);
      const mime = target ? mimeForExtension(target.extension) : undefined;
      if (target && mime) {
        return { data: new Uint8Array(await this.app.vault.readBinary(target)), mime };
      }
    }

    if (/^https?:/i.test(src)) {
      const resp = await requestUrl({ url: src, throw: false });
      if (resp.status >= 400) return null;
      const mime = resp.headers["content-type"] ?? resp.headers["Content-Type"] ?? "";
      return { data: new Uint8Array(resp.arrayBuffer), mime };
    }

    if (!src) return null;
    // ![](relative/path.png) and data: URIs — Obsidian already resolved these to a loadable URL.
    const resp = await fetch(src);
    if (!resp.ok) return null;
    const blob = await resp.blob();
    const ext = src.split("?")[0].split(".").pop() ?? "";
    return {
      data: new Uint8Array(await blob.arrayBuffer()),
      mime: blob.type || mimeForExtension(ext) || "",
    };
  }
}

class SettingsTab extends PluginSettingTab {
  constructor(app: App, private readonly plugin: SendToRemarkablePlugin) {
    super(app, plugin);
  }

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    if (this.plugin.settings.deviceToken) {
      new Setting(containerEl)
        .setName("reMarkable account")
        .setDesc(
          "Connected. Disconnecting forgets the access token stored in this vault; to revoke it completely, also remove the device in your reMarkable account.",
        )
        .addButton((b) =>
          b.setButtonText("Disconnect").onClick(async () => {
            await this.plugin.disconnect();
            this.display();
          }),
        );
    } else {
      let code = "";
      const setting = new Setting(containerEl).setName("Connect reMarkable account");
      setting.descEl.appendText("Get a one-time code at ");
      setting.descEl.createEl("a", { text: "my.remarkable.com", href: CONNECT_URL });
      setting.descEl.appendText(" and paste it here. The resulting access token is saved in this plugin's data.json inside your vault.");
      setting
        .addText((t) =>
          t.setPlaceholder("abcdefgh").onChange((v) => {
            code = v;
          }),
        )
        .addButton((b) =>
          b
            .setButtonText("Connect")
            .setCta()
            .onClick(async () => {
              b.setDisabled(true);
              try {
                await this.plugin.connect(code);
                new Notice("Connected to reMarkable.");
              } catch (err) {
                new Notice(err instanceof Error ? err.message : String(err), 10000);
              }
              this.display();
            }),
        );
    }

    new Setting(containerEl)
      .setName("Add note title as heading")
      .setDesc("Put the note's file name at the top, unless the note already starts with it.")
      .addToggle((t) =>
        t.setValue(this.plugin.settings.addTitleHeading).onChange(async (v) => {
          this.plugin.settings.addTitleHeading = v;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Base text size")
      .setDesc("Starting size in percent. You can still change text size on the tablet.")
      .addSlider((s) =>
        s
          .setLimits(80, 160, 10)
          .setValue(this.plugin.settings.fontSizePercent)
          .setDynamicTooltip()
          .onChange(async (v) => {
            this.plugin.settings.fontSizePercent = v;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(containerEl)
      .setName("Author")
      .setDesc("Shown as the document's author on the tablet.")
      .addText((t) =>
        t.setValue(this.plugin.settings.author).onChange(async (v) => {
          this.plugin.settings.author = v.trim() || DEFAULTS.author;
          await this.plugin.saveSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Language code")
      .setDesc("Language of your notes, e.g. en or pl. Used for the EPUB's metadata.")
      .addText((t) =>
        t.setValue(this.plugin.settings.language).onChange(async (v) => {
          this.plugin.settings.language = v.trim() || DEFAULTS.language;
          await this.plugin.saveSettings();
        }),
      );
  }
}
