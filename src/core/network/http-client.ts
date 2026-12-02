import { err, ok, Result } from "@/shared/domain/result";

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export interface HttpRequest {
  readonly method: HttpMethod;
  readonly path: string;
  readonly body?: unknown;
  /** Ajoute le jeton d'accès et tente un renouvellement sur 401. */
  readonly authenticated?: boolean;
}

export type HttpError =
  | { readonly kind: "network" }
  | { readonly kind: "http"; readonly status: number; readonly message?: string };

/** Fourni par la session : jeton courant et renouvellement partagé. */
export interface TokenSource {
  current(): string | null;
  refresh(): Promise<string | null>;
}

export interface HttpClient {
  request<T>(req: HttpRequest): Promise<Result<T, HttpError>>;
}

interface HttpClientOptions {
  readonly baseUrl: string;
  readonly tokens: TokenSource;
  readonly timeoutMs?: number;
}

export function createHttpClient({ baseUrl, tokens, timeoutMs = 15_000 }: HttpClientOptions): HttpClient {
  async function send(req: HttpRequest, token: string | null): Promise<Response | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const headers: Record<string, string> = { Accept: "application/json" };
    if (req.body !== undefined) headers["Content-Type"] = "application/json";
    if (req.authenticated && token) headers.Authorization = `Bearer ${token}`;
    try {
      return await fetch(baseUrl + req.path, {
        method: req.method,
        headers,
        body: req.body === undefined ? undefined : JSON.stringify(req.body),
        signal: controller.signal,
      });
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    async request<T>(req: HttpRequest): Promise<Result<T, HttpError>> {
      let res = await send(req, tokens.current());

      if (res?.status === 401 && req.authenticated) {
        const fresh = await tokens.refresh();
        if (!fresh) return err({ kind: "http", status: 401 });
        res = await send(req, fresh);
      }

      if (!res) return err({ kind: "network" });
      if (res.status === 204) return ok(undefined as T);

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { message?: string } | null;
        return err({ kind: "http", status: res.status, message: body?.message });
      }

      const data = (await res.json().catch(() => undefined)) as T;
      return ok(data);
    },
  };
}
