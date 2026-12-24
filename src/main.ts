// main.ts
import plugin from "../plugin.json";
import  "./index.scss"

import { Sidebar } from "./ui/Sidebar";
import { Bridge } from "./mcp/bridge";

const settings = acode.require("settings") as Acode.Settings;

interface SettingItem {
  key: string;
  text: string;
  checkbox: boolean;
}

class PluginAgente {
  baseUrl = "";
  sidebarAppId = plugin.id;
  iconClass = "MCP_CLAUDE";
  private sidebar: Sidebar | null = null;
  private bridge = new Bridge(
    (message) => this.sidebar?.log(message),
    () => this.sidebar?.setStatus("offline"),
  );
  private visibilityObserver: IntersectionObserver | null = null;

  private sidebarApps: Acode.SidebarApps | null = null;

  // Configurações do plugin (ainda a definir). Cada item vira um checkbox
  // na página de settings NATIVA do Acode (Configurações > Plugins > este plugin).
  settingsSchema: SettingItem[] = [
    // Exemplo (remova ou edite quando definir as configs reais):
    // { key: "darkMode", text: "🌙 Modo Escuro", checkbox: false },
  ];

  constructor() {
    // Garante valor padrão de cada setting no primeiro carregamento
    for (const item of this.settingsSchema) {
      if (settings.get(item.key) === undefined) {
        settings.update({ [item.key]: item.checkbox });
      }
    }
  }

  async init(
    _page: Acode.WCPage,
    _cacheFile: Acode.FileSystem,
    _cacheFileUrl: string,
  ): Promise<void> {
    console.log("Plugin inicializado");

    this.sidebarApps = acode.require("sidebarApps");

    acode.addIcon(this.iconClass, `${this.baseUrl}assets/icon.svg`);

    this.addSidebarApp();
  }

  // ==========================================================
  // Sidebar — conteúdo do plugin, ocupa 100% do espaço.
  // ==========================================================
  private addSidebarApp(): void {
    if (!this.sidebarApps) return;

    this.sidebarApps.add(
      this.iconClass,
      this.sidebarAppId,
      "MCP CLAUDE",
      (container: HTMLElement) => {
        container.classList.add("container-sidebar-mcp");

        const body = document.createElement("div");
        body.className = "container-mcp";

        body.addEventListener("touchstart", (e) => e.stopPropagation(), {
          passive: true,
        });
        body.addEventListener("touchmove", (e) => e.stopPropagation(), {
          passive: true,
        });

        this.sidebar?.destroy();
        this.sidebar = new Sidebar(body, {
          onConnect: async () => {
            const token = await acode.require("prompt")(
              "Token do servidor",
              localStorage.getItem("mcp-token") ?? "",
              "text",
            );
            if (!token) throw new Error("token não informado");
            await this.bridge.start(String(token).trim());
            localStorage.setItem("mcp-token", String(token).trim());
          },
        });

        container.appendChild(body);

        this.visibilityObserver = new IntersectionObserver(([entry]) => {
          this.sidebar?.setVisible(entry.isIntersecting);
        });
        this.visibilityObserver.observe(container);
      },
      false,
      () => {
        this.sidebar?.setVisible(true);
      },
    );
  }
  // ==========================================================
  // Settings — página NATIVA do Acode (Configurações > Plugins > este plugin).
  // Registrado como 3º argumento de acode.setPluginInit.
  // ==========================================================
  get setting() {
    return {
      list: this.settingsSchema.map((item) => ({
        ...item,
        value: settings.get(item.key),
        checkbox: !!settings.get(item.key),
      })),
      cb: (key: string, value: unknown) => {
        settings.update({ [key]: value });
      },
    };
  }

  async destroy(): Promise<void> {
    console.log("Plugin destruído");
    this.bridge.stop();
    this.visibilityObserver?.disconnect();
    this.sidebar?.destroy();
    this.sidebarApps?.remove(this.sidebarAppId);
  }
}

if (window.acode) {
  const acodePlugin = new PluginAgente();

  acode.setPluginInit(
    plugin.id,
    async (baseUrl, $page, { cacheFileUrl, cacheFile }) => {
      acodePlugin.baseUrl = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
      await acodePlugin.init($page, cacheFile, cacheFileUrl);
    },
    acodePlugin.setting,
  );

  acode.setPluginUnmount(plugin.id, () => {
    void acodePlugin.destroy();
  });
}
