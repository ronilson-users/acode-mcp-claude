// Servidor MCP para o Termux (sem dependências). Uso: MCP_TOKEN=... node server.mjs
import http from "node:http";
import { randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const TOKEN = process.env.MCP_TOKEN ?? "";
const PORT = Number(process.env.PORT ?? 8787);
if (TOKEN.length < 32) throw new Error("Defina MCP_TOKEN com 32+ caracteres");

const ROOT = fileURLToPath(new URL("..", import.meta.url)); // pasta do projeto

function runShell(command) {
  const env = { ...process.env };
  delete env.MCP_TOKEN;
  return new Promise((resolve, reject) => {
    const child = spawn("sh", ["-c", command], {
      cwd: ROOT, env, detached: true, stdio: ["ignore", "pipe", "pipe"],
    });
    let out = "";
    let timedOut = false;
    const add = (d) => { out = (out + d).slice(-50_000); }; // guarda só o final
    child.stdout.setEncoding("utf8").on("data", add);
    child.stderr.setEncoding("utf8").on("data", add);
    const timer = setTimeout(() => {
      timedOut = true;
      try { process.kill(-child.pid, "SIGKILL"); } catch {}
    }, 90_000);
    child.on("error", (e) => { clearTimeout(timer); reject(e); });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (timedOut) reject(new Error(out + "\n[encerrado após 90 s]"));
      else if (code !== 0) reject(new Error(`${out}\n[saiu com código ${code}]`));
      else resolve(out || "(sem saída)");
    });
  });
}

const str = { type: "string" };
const tool = (name, description, props, required = Object.keys(props)) => ({
  name, description,
  inputSchema: { type: "object", properties: props, required },
});
const tools = [
  tool("list_dir", "Lista uma pasta. Sem url, lista as pastas abertas no Acode.", { url: str }, []),
  tool("read_file", "Lê um arquivo de texto.", { url: str }),
  tool("write_file", "Sobrescreve um arquivo existente.", { url: str, content: str }),
  tool("create_file", "Cria um arquivo dentro de uma pasta.", { folder: str, name: str, content: str }),
  tool("make_dir", "Cria uma pasta.", { folder: str, name: str }),
  tool("delete", "Apaga arquivo ou pasta (pede confirmação no celular).", { url: str }),
  tool("run_shell", "Executa um comando no Termux, a partir da pasta do projeto.", { command: str }),
];

const queue = [];
const pending = new Map();
let waiting = null; // long poll do plugin em aberto
let lastSeen = 0;

function dispatch() {
  if (!waiting || !queue.length) return;
  send(waiting, 200, queue.shift());
  waiting = null;
}

function callPlugin(name, args) {
  if (!waiting && Date.now() - lastSeen > 5000) throw new Error("Plugin desconectado no Acode");
  const id = randomUUID();
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      const i = queue.findIndex((job) => job.id === id);
      if (i >= 0) queue.splice(i, 1);
      reject(new Error("Tempo esgotado (2 min)"));
    }, 120_000);
    pending.set(id, (r) => {
      clearTimeout(timer);
      r.ok ? resolve(r.result) : reject(new Error(r.result));
    });
    queue.push({ id, name, args });
    dispatch();
  });
}

function send(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
  });
  res.end(body === undefined ? "" : JSON.stringify(body));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 2_000_000) throw new Error("Corpo grande demais");
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}

async function rpc({ method, params }) {
  if (method === "initialize")
    return {
      protocolVersion: params?.protocolVersion ?? "2025-06-18",
      capabilities: { tools: {} },
      serverInfo: { name: "acode-mcp", version: "0.1.0" },
    };
  if (method === "ping") return {};
  if (method === "tools/list") return { tools };
  if (method === "tools/call") {
    try {
      const args = params.arguments ?? {};
      if (params.name === "run_shell") console.log(`$ ${args.command}`);
      const text = params.name === "run_shell" ? await runShell(args.command) : await callPlugin(params.name, args);
      return { content: [{ type: "text", text }] };
    } catch (e) {
      return { content: [{ type: "text", text: e.message }], isError: true };
    }
  }
  throw new Error("Método não suportado: " + method);
}

http.createServer(async (req, res) => {
  try {
    const [, area, token, action] = req.url.split("/");
    if (req.method === "OPTIONS") return send(res, 204);
    if (token !== TOKEN) return send(res, 404);

    if (area === "mcp") {
      if (req.method !== "POST") return send(res, 405);
      const msg = await readJson(req);
      if (msg.id === undefined) return send(res, 202);
      try {
        return send(res, 200, { jsonrpc: "2.0", id: msg.id, result: await rpc(msg) });
      } catch (e) {
        return send(res, 200, { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: e.message } });
      }
    }
    if (area === "plugin") {
      lastSeen = Date.now();
      if (action === "ping") return send(res, 200, {});
      if (action === "next") {
        if (waiting) send(waiting, 204);
        waiting = res;
        const timer = setTimeout(() => {
          if (waiting === res) { waiting = null; send(res, 204); }
        }, 25_000);
        res.on("close", () => {
          clearTimeout(timer);
          if (waiting === res) waiting = null;
          lastSeen = Date.now();
        });
        return dispatch();
      }
      if (action === "result") {
        const r = await readJson(req);
        pending.get(r.id)?.(r);
        pending.delete(r.id);
        return send(res, 200, {});
      }
    }
    send(res, 404);
  } catch (e) {
    send(res, 400, { error: e.message });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`MCP em http://127.0.0.1:${PORT}`));
