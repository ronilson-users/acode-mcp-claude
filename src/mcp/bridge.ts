// Ponte no plugin: busca pedidos no servidor e executa no Acode
declare const Executor: { execute(cmd: string, alpine?: boolean): Promise<string> };
declare const addedFolder: { url: string; title: string }[];

type Job = { id: string; name: string; args: Record<string, string> };

export class Bridge {
  private abort: AbortController | null = null;

  constructor(
    private log: (message: string) => void,
    private onLost: () => void,
  ) {}

  async start(token: string): Promise<void> {
    this.stop();
    const base = `http://127.0.0.1:8787/plugin/${encodeURIComponent(token)}`;
    const ping = await fetch(`${base}/ping`);
    if (!ping.ok) throw new Error("Token recusado pelo servidor");
    this.abort = new AbortController();
    void this.loop(base, this.abort.signal);
  }

  stop(): void {
    this.abort?.abort();
    this.abort = null;
  }

  private async loop(base: string, signal: AbortSignal): Promise<void> {
    try {
      while (!signal.aborted) {
        const res = await fetch(`${base}/next`, { signal });
        if (res.status === 204) continue;
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        void this.handle(base, (await res.json()) as Job);
      }
    } catch (error) {
      if (signal.aborted) return;
      this.log(`Conexão perdida: ${String(error)}`);
      this.onLost();
    }
  }

  private async handle(base: string, { id, name, args }: Job): Promise<void> {
    this.log(`${name} ${args.command ?? args.url ?? args.name ?? ""}`);
    let ok = true;
    let result: string;
    try {
      result = await this.run(name, args);
    } catch (error) {
      ok = false;
      result = error instanceof Error ? error.message : String(error);
    }
    await fetch(`${base}/result`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ok, result }),
    }).catch(() => this.log("Não consegui enviar o resultado"));
  }

  private async run(name: string, a: Record<string, string>): Promise<string> {
    const fs = acode.require("fsOperation");
    switch (name) {
      case "list_dir":
        return JSON.stringify(a.url ? await fs(a.url).lsDir() : addedFolder.map((f) => ({ name: f.title, url: f.url })));
      case "read_file":
        return String(await fs(a.url).readFile("utf-8"));
      case "write_file":
        await fs(a.url).writeFile(a.content);
        return "Salvo";
      case "create_file":
        return String(await fs(a.folder).createFile(a.name, a.content));
      case "make_dir":
        return String(await fs(a.folder).createDirectory(a.name));
      case "delete": {
        const yes = await acode.require("confirm")("Apagar?", a.url);
        if (!yes) throw new Error("O usuário recusou");
        await fs(a.url).delete();
        return "Apagado";
      }
      case "run_shell":
        return (await Executor.execute(a.command, true)) || "(sem saída)";
      default:
        throw new Error(`Ferramenta desconhecida: ${name}`);
    }
  }
}
