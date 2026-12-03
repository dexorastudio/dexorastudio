import type { IncomingMessage, ServerResponse } from 'http';
import { createApiApp } from '../server.js';

let cachedApp: ReturnType<typeof createApiApp> | null = null;
let initError: Error | null = null;

function getApp(): ReturnType<typeof createApiApp> {
  if (cachedApp) return cachedApp;
  if (initError) throw initError;
  try {
    cachedApp = createApiApp();
    return cachedApp;
  } catch (err) {
    initError =
      err instanceof Error
        ? err
        : new Error('Failed to initialize Express API application.');
    console.error('[DEXORA][VERCEL] Express initialization error:', {
      message: initError.message,
    });
    throw initError;
  }
}

function getHeaderString(
  req: IncomingMessage,
  headerName: string,
): string | null {
  const value = req.headers[headerName];
  if (typeof value === 'string' && value.trim()) return value.trim();
  if (Array.isArray(value) && value[0]?.trim()) return value[0].trim();
  return null;
}

function restoreOriginalApiUrl(req: IncomingMessage): string {
  const rawUrl = req.url || '/';
  const parsed = new URL(rawUrl, 'http://localhost');
  const rewrittenPath = parsed.searchParams.get('__path');

  if (rewrittenPath !== null) {
    parsed.searchParams.delete('__path');
    const cleanSubpath = rewrittenPath.replace(/^\/+/, '');
    const remainingQuery = parsed.searchParams.toString();
    const restored = cleanSubpath
      ? `/api/${cleanSubpath}${remainingQuery ? `?${remainingQuery}` : ''}`
      : `/api${remainingQuery ? `?${remainingQuery}` : ''}`;
    req.url = restored;
    return restored;
  }

  // Fallback: if Vercel forwarded to /api/index without __path, check original URI headers
  if (parsed.pathname === '/api/index' || parsed.pathname === '/api') {
    const originalHeader =
      getHeaderString(req, 'x-forwarded-uri') ||
      getHeaderString(req, 'x-original-url') ||
      getHeaderString(req, 'x-rewrite-url');
    if (
      originalHeader &&
      originalHeader.startsWith('/api/') &&
      !originalHeader.startsWith('/api/index')
    ) {
      req.url = originalHeader;
      return originalHeader;
    }
  }

  return rawUrl;
}

export default function handler(
  req: IncomingMessage,
  res: ServerResponse,
): void {
  const startedAt = Date.now();
  const originalUrl = req.url || '/';
  const restoredUrl = restoreOriginalApiUrl(req);
  const cleanPath = restoredUrl.split('?')[0];

  res.once('finish', () => {
    console.info('[DEXORA][API]', {
      method: req.method || 'GET',
      path: cleanPath,
      status: res.statusCode,
      durationMs: Date.now() - startedAt,
      rewritten: originalUrl !== restoredUrl,
    });
  });

  try {
    const app = getApp();
    app(req as Parameters<typeof app>[0], res as Parameters<typeof app>[1]);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Internal API server error.';
    console.error('[DEXORA][VERCEL] Unhandled API handler error:', {
      method: req.method || 'GET',
      path: cleanPath,
      message,
    });
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          ok: false,
          code: 'SERVER_ERROR',
          error: 'Internal server error handling API request.',
        }),
      );
    }
  }
}
