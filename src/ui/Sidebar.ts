export type Status = "offline" | "connecting" | "online";

export interface SidebarOptions {
  onConnect: () => void | Promise<void>;
}

export class Sidebar {
  private statusEl: HTMLElement;
  private logEl: HTMLElement;
  private button: HTMLButtonElement;
  private visible = false;

  constructor(
    private container: HTMLElement,
    private options: SidebarOptions,
  ) {
    container.classList.add("mcp-sidebar");

    this.statusEl = this.el("div", "mcp-sidebar__status");
    this.logEl = this.el("div", "mcp-sidebar__log scroll");
    this.button = this.el("button", "mcp-sidebar__button");
    this.button.textContent = "Conectar";
    this.button.onclick = () => void this.connect();

    container.replaceChildren(this.statusEl, this.logEl, this.button);
    this.setStatus("offline");
  }

  setStatus(status: Status): void {
    const text = { offline: "Desconectado", connecting: "Conectando…", online: "Conectado" };
    this.statusEl.textContent = text[status];
    this.statusEl.dataset.status = status;
    this.button.disabled = status !== "offline";
  }

  log(message: string): void {
    const line = this.el("div", "mcp-sidebar__line");
    line.textContent = `${new Date().toLocaleTimeString()}  ${message}`;
    this.logEl.appendChild(line);
    // mantém o log curto para não pesar no celular
    while (this.logEl.childElementCount > 200) this.logEl.firstElementChild?.remove();
    this.scrollToEnd();
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.scrollToEnd();
  }

  destroy(): void {
    this.button.onclick = null;
    this.container.replaceChildren();
  }

  private async connect(): Promise<void> {
    this.setStatus("connecting");
    try {
      await this.options.onConnect();
      this.setStatus("online");
    } catch (error) {
      this.setStatus("offline");
      this.log(`Erro: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private scrollToEnd(): void {
    if (this.visible) this.logEl.scrollTop = this.logEl.scrollHeight;
  }

  private el<K extends keyof HTMLElementTagNameMap>(tag: K, className: string) {
    const node = document.createElement(tag);
    node.className = className;
    return node;
  }
}
