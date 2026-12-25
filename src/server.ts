import { createServer } from "node:http";

import { CSP } from "./html.js";

export function serveHtml(content: string, port: number, host = "127.0.0.1"): void {
  const payload = Buffer.from(content, "utf-8");
  const baseHeaders = {
    "Content-Security-Policy": CSP,
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
  };
  const loopbackHost = /^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/i;
  const server = createServer((request, response) => {
    const method = request.method ?? "";
    if (method !== "GET" && method !== "HEAD") {
      response.writeHead(405, { ...baseHeaders, Allow: "GET, HEAD", "Content-Type": "text/plain; charset=utf-8" });
      response.end("Method Not Allowed");
      return;
    }
    const hostHeader = request.headers.host ?? "";
    if (hostHeader && !loopbackHost.test(hostHeader)) {
      response.writeHead(403, { ...baseHeaders, "Content-Type": "text/plain; charset=utf-8" });
      response.end("Forbidden");
      return;
    }
    const path = (request.url ?? "").split("?", 1)[0];
    if (path === "" || path === "/" || path === "/index.html") {
      response.writeHead(200, {
        ...baseHeaders,
        "Content-Type": "text/html; charset=utf-8",
        "Content-Length": payload.length,
        "Cache-Control": "no-store",
      });
      response.end(method === "HEAD" ? undefined : payload);
    } else {
      response.writeHead(404, { ...baseHeaders, "Content-Type": "text/plain; charset=utf-8" });
      response.end(method === "HEAD" ? undefined : "Not Found");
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
