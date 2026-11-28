import type { Config, Context } from "@netlify/functions";
import { getUser, refreshSession, verifyRequestOrigin } from "@netlify/identity";

const PREFIX = "/api/cms-git";
const ALLOWED_METHODS = new Set(["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE"]);
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function jsonResponse(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function hasUnsafePath(rawPath: string): boolean {
  let decoded = rawPath;
  try {
    decoded = decodeURIComponent(rawPath);
  } catch {
    return true;
  }
  if (decoded.includes("\\") || decoded.includes("\0")) return true;
  const segments = decoded.split("/");
  return segments.some((seg) => seg === ".." || seg === ".");
}

export default async (req: Request, _context: Context): Promise<Response> => {
  if (!ALLOWED_METHODS.has(req.method)) {
    return jsonResponse({ message: "Método não permitido." }, 405);
  }

  if (MUTATING_METHODS.has(req.method)) {
    try {
      verifyRequestOrigin(req);
    } catch {
      return jsonResponse({ message: "Origem da requisição não autorizada." }, 403);
    }
  }

  // Refresh near-expiry JWT transparently before validating the user.
  await refreshSession().catch(() => null);
  const user = await getUser();
  if (!user) {
    return jsonResponse({ message: "Sessão expirada. Faça login novamente." }, 401);
  }

  const githubToken = Netlify.env.get("GITHUB_CMS_TOKEN")?.trim();
  const repo = Netlify.env.get("CMS_GITHUB_REPO")?.trim();

  if (!githubToken || !repo || !/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)) {
    return jsonResponse(
      { message: "Configuração do servidor incompleta (GITHUB_CMS_TOKEN / CMS_GITHUB_REPO)." },
      503
    );
  }

  const incomingUrl = new URL(req.url);
  if (!incomingUrl.pathname.startsWith(PREFIX)) {
    return jsonResponse({ message: "Rota inválida." }, 404);
  }

  const subpath = incomingUrl.pathname.slice(PREFIX.length) || "/";
  if (hasUnsafePath(subpath)) {
    return jsonResponse({ message: "Caminho não permitido." }, 400);
  }

  // Return the authenticated Netlify Identity editor for Decap CMS's /user lookup.
  if (req.method === "GET" && (subpath === "/user" || subpath === "/user/")) {
    const email = user.email ?? "";
    const displayName = user.name || email || "Editor da ONG";
    return jsonResponse(
      {
        id: 1,
        login: email || user.id,
        name: displayName,
        email,
        avatar_url: user.pictureUrl ?? "",
      },
      200
    );
  }

  // Restrict all GitHub API traffic strictly to the single configured repository.
  const repoPrefix = `/repos/${repo}`.toLowerCase();
  const normalizedSubpath = subpath.toLowerCase();
  const isRepoAllowed =
    normalizedSubpath === repoPrefix || normalizedSubpath.startsWith(`${repoPrefix}/`);

  if (!isRepoAllowed) {
    return jsonResponse({ message: "Acesso permitido apenas ao repositório configurado." }, 403);
  }

  const targetUrl = `https://api.github.com${subpath}${incomingUrl.search}`;

  const headers = new Headers();
  headers.set("Authorization", `Bearer ${githubToken}`);
  headers.set("Accept", req.headers.get("accept") || "application/vnd.github+json");
  headers.set("X-GitHub-Api-Version", "2022-11-28");
  headers.set("User-Agent", "sal-da-terra-cms-proxy");

  const contentType = req.headers.get("content-type");
  if (contentType) {
    headers.set("Content-Type", contentType);
  }

  let body: BodyInit | undefined;
  if (req.method !== "GET" && req.method !== "HEAD") {
    const isGitCommitCreate =
      req.method === "POST" && normalizedSubpath === `${repoPrefix}/git/commits`;

    if (isGitCommitCreate && user.email && contentType?.includes("application/json")) {
      const rawText = await req.text();
      try {
        const parsed = JSON.parse(rawText) as Record<string, unknown>;
        if (!parsed.author) {
          parsed.author = {
            name: user.name || user.email,
            email: user.email,
          };
        }
        body = JSON.stringify(parsed);
      } catch {
        body = rawText;
      }
    } else {
      body = await req.arrayBuffer();
    }
  }

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
    });
  } catch {
    return jsonResponse({ message: "Falha ao conectar ao repositório GitHub." }, 502);
  }

  const outHeaders = new Headers();
  for (const name of ["content-type", "link", "etag", "last-modified"]) {
    const value = upstream.headers.get(name);
    if (value) outHeaders.set(name, value);
  }
  outHeaders.set("Cache-Control", "no-store");

  return new Response(upstream.body, {
    status: upstream.status,
    headers: outHeaders,
  });
};

export const config: Config = {
  path: "/api/cms-git/*",
};
