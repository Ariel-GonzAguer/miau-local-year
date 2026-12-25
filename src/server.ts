import { createServer } from "node:http";

export function serveHtml(content: string, port: number, host = "127.0.0.1"): void {
  const payload = Buffer.from(content, "utf-8");
  const server = createServer((request, response) => {
    const path = (request.url ?? "").split("?", 1)[0];
    if (path === "" || path === "/" || path === "/index.html") {
      response.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": payload.length,
        "Cache-Control": "no-store",
      });
      response.end(payload);
    } else {
      response.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      response.end("Not Found");
    }
  });
  server.on("error", (error: Error) => {
    process.stderr.write(`miau-local-year: ${error.message}\n`);
    process.exitCode = 2;
  });
  server.listen(port, host, () => {
    process.stdout.write(`Wrapped servido en http://${host}:${port} (Ctrl+C para detener)\n`);
  });
  const stop = () => {
    server.close(() => process.exit(0));
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
