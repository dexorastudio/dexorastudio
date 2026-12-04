import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { Resend } from 'resend';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const OFFICIAL_SERVICES = [
  'Web Design',
  'Web Development',
  '3D Websites',
  'Branding & Logo Design',
  'UI/UX Design',
  'E-commerce Websites',
  'Graphic Design',
  'SEO & Digital Marketing',
  'AI Automation',
] as const;

const BUDGET_OPTIONS = [
  'Under $100',
  '$100 – $300',
  '$300 – $500',
  '$500 – $1,000',
  '$1,000 – $3,000',
  '$3,000+',
  "Let's Discuss",
] as const;

const VALID_STATUSES = ['New', 'Contacted', 'In Progress', 'Completed'] as const;

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.doc',
  '.docx',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 8;
const LOGIN_RATE_LIMIT_MAX_REQUESTS = 10;
const DUPLICATE_WINDOW_MS = 10 * 60 * 1000;

function cleanEnvValue(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^["']|["']$/g, '').trim();
}

type SupabaseKeyRole =
  | 'service_role'
  | 'anon'
  | 'sb_secret'
  | 'sb_publishable'
  | 'unknown'
  | 'missing';

function detectSupabaseKeyRole(key: string): SupabaseKeyRole {
  if (!key) return 'missing';
  if (key.startsWith('sb_secret_')) return 'sb_secret';
  if (key.startsWith('sb_publishable_')) return 'sb_publishable';
  const parts = key.split('.');
  if (parts.length === 3 && parts[1]) {
    try {
      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString('utf8'),
      ) as { role?: string };
      if (payload.role === 'service_role') return 'service_role';
      if (payload.role === 'anon') return 'anon';
    } catch {
      // Non-JWT or malformed payload
    }
  }
  return 'unknown';
}

const STORAGE_BUCKET =
  cleanEnvValue(process.env.SUPABASE_STORAGE_BUCKET) || 'dexora-inquiries';
const AGENCY_EMAIL = 'hello@dexorastudio.xyz';

// In-memory spam, login throttling & duplicate submission guards
const rateLimitMap = new Map<string, number[]>();
const loginRateLimitMap = new Map<string, number[]>();
const recentSubmissionHashes = new Map<string, number>();

function getSupabaseConfig(): {
  url: string;
  key: string;
  keyRole: SupabaseKeyRole;
} | null {
  const url = cleanEnvValue(process.env.SUPABASE_URL).replace(/\/+$/, '');
  const key = cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
  if (!url || !key) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      console.error('[DEXORA][SUPABASE] Invalid SUPABASE_URL protocol.');
      return null;
    }
  } catch {
    console.error('[DEXORA][SUPABASE] SUPABASE_URL is not a valid URL.');
    return null;
  }
  return {
    url,
    key,
    keyRole: detectSupabaseKeyRole(key),
  };
}

function getSupabaseAdmin(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function createEphemeralAuthClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg) return null;
  return createClient(cfg.url, cfg.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const DEFAULT_AUTHORIZED_ADMIN_EMAILS = [
  'studiodexora@gmail.com',
  'annustug2@gmail.com',
] as const;

function parseAdminEmailsAllowlist(): string[] {
  const raw = cleanEnvValue(process.env.ADMIN_EMAILS);
  const envEmails = raw
    ? raw
        .split(',')
        .map((entry) => entry.trim().toLowerCase())
        .filter((entry) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(entry))
    : [];
  return Array.from(
    new Set([...DEFAULT_AUTHORIZED_ADMIN_EMAILS, ...envEmails]),
  );
}

function getResendClient(): Resend | null {
  const apiKey = cleanEnvValue(process.env.RESEND_API_KEY);
  if (!apiKey) return null;
  return new Resend(apiKey);
}

function getMissingEnvList(): string[] {
  const missing: string[] = [];
  if (!cleanEnvValue(process.env.SUPABASE_URL)) missing.push('SUPABASE_URL');
  if (!cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY)) {
    missing.push('SUPABASE_SERVICE_ROLE_KEY');
  }
  if (!cleanEnvValue(process.env.RESEND_API_KEY)) missing.push('RESEND_API_KEY');
  return missing;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName || 'attachment');
  const cleaned = base.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 96);
  return cleaned || 'attachment';
}

function normalizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function validateSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl) return true;
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

interface VerifiedAdminUser {
  id: string;
  email: string;
  role: 'admin' | 'owner';
  source: 'admin_users' | 'app_metadata' | 'env_allowlist';
}

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

function getClientIp(req: Request): string {
  return (
    (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
    req.ip ||
    'unknown'
  );
}

function checkRateLimitBucket(
  store: Map<string, number[]>,
  clientKey: string,
  maxRequests: number,
): boolean {
  const now = Date.now();
  const timestamps = (store.get(clientKey) || []).filter(
    (t) => now - t < RATE_LIMIT_WINDOW_MS,
  );
  if (timestamps.length >= maxRequests) {
    store.set(clientKey, timestamps);
    return false;
  }
  timestamps.push(now);
  store.set(clientKey, timestamps);
  return true;
}

function checkRateLimit(clientKey: string): boolean {
  return checkRateLimitBucket(rateLimitMap, clientKey, RATE_LIMIT_MAX_REQUESTS);
}

function checkLoginRateLimit(clientKey: string): boolean {
  return checkRateLimitBucket(
    loginRateLimitMap,
    clientKey,
    LOGIN_RATE_LIMIT_MAX_REQUESTS,
  );
}

async function verifyAuthorizedAdmin(
  supabase: SupabaseClient,
  user: User,
): Promise<VerifiedAdminUser | null> {
  if (!user.id) return null;
  const normalizedEmail = (user.email || '').trim().toLowerCase();

  // 1. Check explicit public.admin_users authorization registry
  try {
    const byId = await supabase
      .from('admin_users')
      .select('user_id, email, role')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!byId.error && byId.data) {
      const role = byId.data.role === 'owner' ? 'owner' : 'admin';
      return {
        id: user.id,
        email: normalizedEmail || byId.data.email || '',
        role,
        source: 'admin_users',
      };
    }

    if (normalizedEmail) {
      const byEmail = await supabase
        .from('admin_users')
        .select('user_id, email, role')
        .ilike('email', escapeLikePattern(normalizedEmail))
        .maybeSingle();

      if (!byEmail.error && byEmail.data) {
        const role = byEmail.data.role === 'owner' ? 'owner' : 'admin';
        return {
          id: user.id,
          email: normalizedEmail,
          role,
          source: 'admin_users',
        };
      }
    }
  } catch {
    // admin_users table may not exist yet before schema.sql runs; fall through to app_metadata / ADMIN_EMAILS
  }

  // 2. Check trusted Supabase Auth app_metadata role (set only by service_role/dashboard, never user_metadata)
  const appRole =
    typeof user.app_metadata?.role === 'string'
      ? user.app_metadata.role.toLowerCase()
      : '';
  if (
    appRole === 'admin' ||
    appRole === 'owner' ||
    user.app_metadata?.is_admin === true
  ) {
    return {
      id: user.id,
      email: normalizedEmail,
      role: appRole === 'owner' ? 'owner' : 'admin',
      source: 'app_metadata',
    };
  }

  // 3. Check server-side ADMIN_EMAILS allowlist
  const allowlist = parseAdminEmailsAllowlist();
  if (normalizedEmail && allowlist.includes(normalizedEmail)) {
    // Sync into public.admin_users if the table exists so RLS policies match seamlessly
    try {
      await supabase.from('admin_users').upsert(
        {
          user_id: user.id,
          email: normalizedEmail,
          role: 'admin',
        },
        { onConflict: 'user_id' },
      );
    } catch {
      // Non-fatal if admin_users table has not been provisioned yet
    }
    return {
      id: user.id,
      email: normalizedEmail,
      role: 'admin',
      source: 'env_allowlist',
    };
  }

  return null;
}

async function authenticateAdminBearerToken(req: Request): Promise<
  | { ok: true; supabase: SupabaseClient; admin: VerifiedAdminUser }
  | { ok: false; status: number; code: string; error: string }
> {
  const supabase = getSupabaseAdmin();
  if (!supabase) {
    return {
      ok: false,
      status: 503,
      code: 'SUPABASE_NOT_CONFIGURED',
      error:
        'Supabase Auth is not configured on the server (missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).',
    };
  }

  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ')
    ? authHeader.slice(7).trim()
    : '';
  if (!token) {
    return {
      ok: false,
      status: 401,
      code: 'UNAUTHORIZED',
      error: 'Authentication required. Please sign in to the admin panel.',
    };
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return {
      ok: false,
      status: 401,
      code: 'INVALID_SESSION',
      error: 'Your admin session is invalid or has expired. Please sign in again.',
    };
  }

  const admin = await verifyAuthorizedAdmin(supabase, data.user);
  if (!admin) {
    return {
      ok: false,
      status: 403,
      code: 'FORBIDDEN_NOT_ADMIN',
      error:
        'This Supabase account is not authorized to access the DEXORA STUDIO admin dashboard.',
    };
  }

  return { ok: true, supabase, admin };
}

async function requireAdminAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const result = await authenticateAdminBearerToken(req);
  if (!result.ok) {
    res.status(result.status).json({
      ok: false,
      code: result.code,
      error: result.error,
    });
    return;
  }
  res.locals.adminUser = result.admin;
  res.locals.supabaseAdmin = result.supabase;
  next();
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new Error(
          'Unsupported file type. Allowed formats: PDF, PNG, JPG, WEBP, DOC, DOCX (max 5 MB).',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

async function uploadAttachmentToSupabase(
  supabase: SupabaseClient,
  file: Express.Multer.File,
): Promise<{
  path: string;
  name: string;
  mime: string;
  size: number;
}> {
  if (file.size <= 0) {
    throw new Error('Attached file is empty (0 bytes).');
  }

  const safeName = sanitizeFilename(file.originalname);
  const uniqueKey = `inquiries/${Date.now()}-${crypto.randomUUID()}-${safeName}`;

  let { error: storageError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(uniqueKey, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  // If bucket doesn't exist yet, attempt to provision private bucket automatically
  if (storageError && /bucket|not found/i.test(storageError.message)) {
    console.warn(
      `[DEXORA][STORAGE] Bucket "${STORAGE_BUCKET}" not found; attempting private bucket creation.`,
    );
    const { error: createBucketError } = await supabase.storage.createBucket(
      STORAGE_BUCKET,
      {
        public: false,
        fileSizeLimit: MAX_FILE_SIZE_BYTES,
        allowedMimeTypes: Array.from(ALLOWED_MIME_TYPES),
      },
    );
    if (createBucketError) {
      console.error(
        `[DEXORA][STORAGE] Failed to create private bucket "${STORAGE_BUCKET}": ${createBucketError.message}`,
      );
    } else {
      const retry = await supabase.storage
        .from(STORAGE_BUCKET)
        .upload(uniqueKey, file.buffer, {
          contentType: file.mimetype,
          upsert: false,
        });
      storageError = retry.error;
    }
  }

  if (storageError) {
    console.error(
      `[DEXORA][STORAGE] Upload failed for bucket "${STORAGE_BUCKET}": ${storageError.message}`,
    );
    throw new Error(`Attachment upload failed: ${storageError.message}`);
  }

  console.info(
    `[DEXORA][STORAGE] Attachment uploaded to private bucket "${STORAGE_BUCKET}" (${file.mimetype}, ${file.size} bytes).`,
  );

  return {
    path: uniqueKey,
    name: safeName,
    mime: file.mimetype,
    size: file.size,
  };
}

function formatDatabaseInsertError(
  errorMessage: string,
  errorCode: string | undefined,
  keyRole: SupabaseKeyRole,
): string {
  if (errorCode === '42501' || /permission denied/i.test(errorMessage)) {
    if (keyRole === 'anon' || keyRole === 'sb_publishable') {
      return 'Database permission denied: server SUPABASE_SERVICE_ROLE_KEY is configured with a public/anon key instead of the service_role secret key.';
    }
    return 'Database permission denied for table inquiries. Run the GRANT statements in supabase/schema.sql in your Supabase SQL Editor.';
  }
  if (/relation .*inquiries.* does not exist/i.test(errorMessage)) {
    return 'Database table "inquiries" does not exist yet. Run supabase/schema.sql in your Supabase SQL Editor.';
  }
  return `Unable to save inquiry (${errorMessage || 'database error'}).`;
}

export function createApiApp(): express.Express {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  // 1. Lightweight health check (public returns readiness boolean only; no secret details leaked publicly)
  app.get('/api/health', async (_req: Request, res: Response) => {
    const supabase = getSupabaseAdmin();
    res.json({
      ok: true,
      storageReady: Boolean(supabase),
    });
  });

  // 2. Client Inquiry Submission (multipart/form-data)
  app.post('/api/inquiries', (req: Request, res: Response) => {
    upload.single('attachment')(req, res, async (uploadErr: unknown) => {
      if (uploadErr) {
        let message = 'Invalid file upload.';
        if (uploadErr instanceof multer.MulterError) {
          if (uploadErr.code === 'LIMIT_FILE_SIZE') {
            message = 'Attachment exceeds the 5 MB file size limit.';
          } else {
            message = `Upload error (${uploadErr.code}): ${uploadErr.message}`;
          }
        } else if (uploadErr instanceof Error) {
          message = uploadErr.message;
        }
        console.warn(`[DEXORA][INQUIRY] Attachment rejected: ${message}`);
        res.status(400).json({ ok: false, error: message });
        return;
      }

      try {
        // Spam Honeypot Check
        const honeypot = normalizeText(req.body?.company_website, 200);
        if (honeypot.length > 0) {
          res.status(400).json({
            ok: false,
            error: 'Automated spam submission rejected.',
          });
          return;
        }

        // Rate Limit Check
        const clientIp =
          (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
          req.ip ||
          'unknown';
        if (!checkRateLimit(clientIp)) {
          res.status(429).json({
            ok: false,
            error:
              'Too many inquiry attempts from this network. Please wait a few minutes or message us directly on WhatsApp.',
          });
          return;
        }

        // Required & Optional Field Validation
        const fullName = normalizeText(req.body?.fullName, 120);
        const email = normalizeText(req.body?.email, 180);
        const whatsapp = normalizeText(req.body?.whatsapp, 40);
        const companyName = normalizeText(req.body?.companyName, 140);
        const projectType = normalizeText(req.body?.projectType, 100);
        const budget = normalizeText(req.body?.budget, 60);
        const deadline = normalizeText(req.body?.deadline, 80);
        const projectDescription = normalizeText(
          req.body?.projectDescription,
          4000,
        );
        const referenceWebsite = normalizeText(req.body?.referenceWebsite, 300);

        if (fullName.length < 2) {
          res.status(400).json({
            ok: false,
            error: 'Please enter your full name (minimum 2 characters).',
          });
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
          res.status(400).json({
            ok: false,
            error: 'Please provide a valid email address.',
          });
          return;
        }
        if (
          !OFFICIAL_SERVICES.includes(
            projectType as (typeof OFFICIAL_SERVICES)[number],
          )
        ) {
          res.status(400).json({
            ok: false,
            error: 'Please select a valid DEXORA STUDIO service.',
          });
          return;
        }
        if (
          !BUDGET_OPTIONS.includes(budget as (typeof BUDGET_OPTIONS)[number])
        ) {
          res.status(400).json({
            ok: false,
            error: 'Please select a valid budget range.',
          });
          return;
        }
        if (projectDescription.length < 10) {
          res.status(400).json({
            ok: false,
            error:
              'Please describe your project goals (at least 10 characters).',
          });
          return;
        }
        if (referenceWebsite && !validateSafeHttpUrl(referenceWebsite)) {
          res.status(400).json({
            ok: false,
            error:
              'Reference website URL must start with http:// or https://.',
          });
          return;
        }

        // Duplicate submission fingerprint check
        const submissionHash = crypto
          .createHash('sha256')
          .update(
            `${email.toLowerCase()}|${projectType}|${projectDescription.slice(0, 160).toLowerCase()}`,
          )
          .digest('hex');

        const now = Date.now();
        const prevSubmit = recentSubmissionHashes.get(submissionHash);
        if (prevSubmit && now - prevSubmit < DUPLICATE_WINDOW_MS) {
          res.status(409).json({
            ok: false,
            error:
              'We already received this exact project inquiry moments ago. No need to resubmit.',
          });
          return;
        }

        // Honest Database Check (Never simulate success if Supabase is unconfigured)
        const supabase = getSupabaseAdmin();
        const keyRole = detectSupabaseKeyRole(
          cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY),
        );
        if (!supabase) {
          console.warn(
            '[DEXORA][INQUIRY] Rejected submission: Supabase URL or service role key missing.',
          );
          res.status(503).json({
            ok: false,
            code: 'STORAGE_NOT_CONFIGURED',
            error:
              'Direct form storage is not connected yet. Please submit using the WhatsApp or Email option below.',
          });
          return;
        }

        // Check recent duplicate AND verify table accessibility BEFORE uploading any file
        const tenMinAgoIso = new Date(now - DUPLICATE_WINDOW_MS).toISOString();
        const { data: existingDup, error: dupCheckError } = await supabase
          .from('inquiries')
          .select('id')
          .eq('submission_hash', submissionHash)
          .gte('created_at', tenMinAgoIso)
          .limit(1);

        if (dupCheckError) {
          console.error('[DEXORA][DB] Pre-insert inquiries table check failed:', {
            code: dupCheckError.code,
            message: dupCheckError.message,
            keyRole,
          });
          const friendlyMsg = formatDatabaseInsertError(
            dupCheckError.message,
            dupCheckError.code,
            keyRole,
          );
          res.status(500).json({
            ok: false,
            code: dupCheckError.code || 'DB_ERROR',
            error: friendlyMsg,
          });
          return;
        }

        if (existingDup && existingDup.length > 0) {
          console.info('[DEXORA][INQUIRY] Duplicate submission blocked (DB window).');
          res.status(409).json({
            ok: false,
            error:
              'A matching inquiry was already submitted recently. Our team will review it shortly.',
          });
          return;
        }

        // Optional File Upload to Private Supabase Storage Bucket
        let attachmentPath: string | null = null;
        let attachmentName: string | null = null;
        let attachmentMime: string | null = null;
        let attachmentSize: number | null = null;

        if (req.file) {
          try {
            const uploaded = await uploadAttachmentToSupabase(
              supabase,
              req.file,
            );
            attachmentPath = uploaded.path;
            attachmentName = uploaded.name;
            attachmentMime = uploaded.mime;
            attachmentSize = uploaded.size;
          } catch (uploadFail) {
            const msg =
              uploadFail instanceof Error
                ? uploadFail.message
                : 'Attachment upload failed.';
            console.error('[DEXORA][STORAGE] File upload aborted inquiry:', msg);
            res.status(500).json({ ok: false, error: msg });
            return;
          }
        }

        const resend = getResendClient();
        const baseInsert = {
          full_name: fullName,
          email,
          whatsapp,
          company_name: companyName,
          project_type: projectType,
          budget,
          deadline,
          project_description: projectDescription,
          reference_website: referenceWebsite,
          attachment_path: attachmentPath,
          attachment_name: attachmentName,
          attachment_mime: attachmentMime,
          attachment_size: attachmentSize,
          status: 'New',
          submission_hash: submissionHash,
        };

        // Insert with email_status tracking; gracefully retry without tracking cols if user's table uses earlier schema
        let insertedRow: { id: string; created_at: string } | null = null;
        let hasEmailTrackingCols = true;

        const attemptWithTracking = await supabase
          .from('inquiries')
          .insert({
            ...baseInsert,
            email_status: resend ? 'Pending' : 'Skipped',
            email_error: resend ? '' : 'RESEND_API_KEY not configured',
          })
          .select('id, created_at')
          .single();

        if (attemptWithTracking.error) {
          if (
            /email_status|email_error|column .* does not exist/i.test(
              attemptWithTracking.error.message,
            )
          ) {
            hasEmailTrackingCols = false;
            const fallbackAttempt = await supabase
              .from('inquiries')
              .insert(baseInsert)
              .select('id, created_at')
              .single();

            if (fallbackAttempt.error || !fallbackAttempt.data) {
              console.error('[DEXORA][DB] Fallback insert failed:', {
                code: fallbackAttempt.error?.code,
                message: fallbackAttempt.error?.message,
                keyRole,
              });
              if (attachmentPath) {
                await supabase.storage
                  .from(STORAGE_BUCKET)
                  .remove([attachmentPath])
                  .catch(() => {});
              }
              res.status(500).json({
                ok: false,
                code: fallbackAttempt.error?.code || 'DB_INSERT_ERROR',
                error: formatDatabaseInsertError(
                  fallbackAttempt.error?.message || 'database error',
                  fallbackAttempt.error?.code,
                  keyRole,
                ),
              });
              return;
            }
            insertedRow = fallbackAttempt.data;
          } else {
            console.error('[DEXORA][DB] Insert failed:', {
              code: attemptWithTracking.error.code,
              message: attemptWithTracking.error.message,
              keyRole,
            });
            if (attachmentPath) {
              await supabase.storage
                .from(STORAGE_BUCKET)
                .remove([attachmentPath])
                .catch(() => {});
            }
            res.status(500).json({
              ok: false,
              code: attemptWithTracking.error.code || 'DB_INSERT_ERROR',
              error: formatDatabaseInsertError(
                attemptWithTracking.error.message,
                attemptWithTracking.error.code,
                keyRole,
              ),
            });
            return;
          }
        } else {
          insertedRow = attemptWithTracking.data;
        }

        console.info(
          `[DEXORA][DB] Inquiry saved id=${insertedRow.id} service="${projectType}" attachment=${Boolean(attachmentPath)}`,
        );
        recentSubmissionHashes.set(submissionHash, now);

        // Step 2: Attempt Resend Email Notification AFTER Inquiry is safely saved
        let emailStatus: 'Sent' | 'Failed' | 'Skipped' = resend
          ? 'Failed'
          : 'Skipped';
        let emailErrorMsg = resend ? '' : 'RESEND_API_KEY not configured';

        if (resend) {
          const fromEmail =
            cleanEnvValue(process.env.RESEND_FROM_EMAIL) ||
            'DEXORA STUDIO <hello@dexorastudio.xyz>';

          const safeHtml = `
            <div style="font-family: Arial, sans-serif; color: #171923; max-width: 640px; margin: 0 auto; background: #F7F3E9; padding: 28px; border: 2px solid #171923;">
              <div style="background: #2455E8; color: #FFFFFF; padding: 16px 20px; margin-bottom: 20px;">
                <p style="margin: 0; font-size: 11px; letter-spacing: 2px; text-transform: uppercase;">NEW PROJECT INQUIRY — DEXORA STUDIO</p>
                <h1 style="margin: 6px 0 0; font-size: 22px;">${escapeHtml(projectType)} · ${escapeHtml(budget)}</h1>
              </div>
              <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
                <tr><td style="padding: 8px 0; font-weight: bold; width: 150px;">Client Name</td><td style="padding: 8px 0;">${escapeHtml(fullName)}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Email</td><td style="padding: 8px 0;">${escapeHtml(email)}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">WhatsApp</td><td style="padding: 8px 0;">${escapeHtml(whatsapp || '—')}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Company / Brand</td><td style="padding: 8px 0;">${escapeHtml(companyName || '—')}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Project Type</td><td style="padding: 8px 0;">${escapeHtml(projectType)}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Budget</td><td style="padding: 8px 0;">${escapeHtml(budget)}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Deadline</td><td style="padding: 8px 0;">${escapeHtml(deadline || 'Flexible')}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Reference URL</td><td style="padding: 8px 0;">${escapeHtml(referenceWebsite || '—')}</td></tr>
                <tr><td style="padding: 8px 0; font-weight: bold;">Attachment</td><td style="padding: 8px 0;">${escapeHtml(attachmentName ? `${attachmentName} (saved in private storage)` : 'None')}</td></tr>
              </table>
              <div style="margin-top: 20px; padding: 16px; background: #FFFFFF; border: 1px solid #171923;">
                <p style="margin: 0 0 8px; font-weight: bold; font-size: 12px; text-transform: uppercase;">Project Brief</p>
                <p style="margin: 0; white-space: pre-wrap; line-height: 1.5;">${escapeHtml(projectDescription)}</p>
              </div>
              <p style="margin-top: 20px; font-size: 12px; color: #525866;">Inquiry ID: ${escapeHtml(insertedRow.id)}</p>
            </div>
          `;

          try {
            const emailResult = await resend.emails.send({
              from: fromEmail,
              to: [AGENCY_EMAIL],
              replyTo: email,
              subject: `[DEXORA INQUIRY] ${fullName} — ${projectType} (${budget})`,
              html: safeHtml,
            });

            if (emailResult.error) {
              emailStatus = 'Failed';
              emailErrorMsg = emailResult.error.message;
              console.error('[DEXORA][EMAIL] Resend rejected email:', {
                inquiryId: insertedRow.id,
                message: emailErrorMsg,
              });
            } else {
              emailStatus = 'Sent';
              emailErrorMsg = '';
              console.info('[DEXORA][EMAIL] Resend notification sent:', {
                inquiryId: insertedRow.id,
                emailId: emailResult.data?.id || 'ok',
              });
            }
          } catch (mailErr) {
            emailStatus = 'Failed';
            emailErrorMsg =
              mailErr instanceof Error
                ? mailErr.message
                : 'Unexpected email error';
            console.error('[DEXORA][EMAIL] Resend exception:', {
              inquiryId: insertedRow.id,
              message: emailErrorMsg,
            });
          }

          if (hasEmailTrackingCols) {
            await supabase
              .from('inquiries')
              .update({
                email_status: emailStatus,
                email_error: emailErrorMsg.slice(0, 500),
              })
              .eq('id', insertedRow.id);
          }
        } else {
          console.warn(
            `[DEXORA][EMAIL] Skipped Resend notification for inquiry ${insertedRow.id}: RESEND_API_KEY not configured.`,
          );
        }

        // Preserve saved inquiry regardless of email failure and report accurately
        res.status(201).json({
          ok: true,
          id: insertedRow.id,
          savedToDatabase: true,
          emailDispatched: emailStatus === 'Sent',
          emailStatus,
        });
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : 'Unexpected error while submitting inquiry.';
        console.error('[DEXORA][INQUIRY] Unexpected server error:', message);
        res.status(500).json({ ok: false, error: message });
      }
    });
  });

  // 3. Admin Authentication Endpoints (Supabase Auth + Role Authorization)
  app.get('/api/admin/auth-status', async (req: Request, res: Response) => {
    try {
      const supabase = getSupabaseAdmin();
      const allowlistCount = parseAdminEmailsAllowlist().length;

      let authenticated = false;
      let user: { id: string; email: string; role: string } | null = null;

      if (req.headers.authorization?.startsWith('Bearer ')) {
        const authResult = await authenticateAdminBearerToken(req);
        if (authResult.ok) {
          authenticated = true;
          user = {
            id: authResult.admin.id,
            email: authResult.admin.email,
            role: authResult.admin.role,
          };
        }
      }

      res.json({
        ok: true,
        authenticated,
        authProvider: 'supabase',
        supabaseConfigured: Boolean(supabase),
        adminAllowlistConfigured: allowlistCount > 0,
        user,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to check admin auth status.';
      console.error('[DEXORA][ADMIN] /api/admin/auth-status error:', {
        message,
      });
      res.status(500).json({
        ok: false,
        code: 'AUTH_STATUS_ERROR',
        error: 'Unable to verify authentication configuration.',
      });
    }
  });

  app.post('/api/admin/login', async (req: Request, res: Response) => {
    const clientIp = getClientIp(req);
    if (!checkLoginRateLimit(clientIp)) {
      res.status(429).json({
        ok: false,
        code: 'RATE_LIMITED',
        error:
          'Too many sign-in attempts from this network. Please wait 15 minutes and try again.',
      });
      return;
    }

    const email = normalizeText(req.body?.email, 180).toLowerCase();
    const password =
      typeof req.body?.password === 'string'
        ? req.body.password.slice(0, 256)
        : '';

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !password) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_INPUT',
        error: 'Valid administrator email and password are required.',
      });
      return;
    }

    const supabase = getSupabaseAdmin();
    const authClient = createEphemeralAuthClient();
    if (!supabase || !authClient) {
      res.status(503).json({
        ok: false,
        code: 'SUPABASE_NOT_CONFIGURED',
        error:
          'Supabase Auth is not configured on the server. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.',
      });
      return;
    }

    const { data, error } = await authClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user || !data.session?.access_token) {
      const rawMessage = error?.message || '';
      if (/email not confirmed/i.test(rawMessage)) {
        console.warn(
          '[DEXORA][ADMIN] Sign-in blocked: Supabase Auth user email is not confirmed.',
        );
        res.status(403).json({
          ok: false,
          code: 'EMAIL_NOT_CONFIRMED',
          error:
            'Please confirm this administrator email in Supabase Authentication before signing in.',
        });
        return;
      }

      console.warn('[DEXORA][ADMIN] Failed Supabase Auth sign-in attempt.');
      res.status(401).json({
        ok: false,
        code: 'INVALID_CREDENTIALS',
        error: 'Invalid administrator email or password.',
      });
      return;
    }

    const admin = await verifyAuthorizedAdmin(supabase, data.user);
    if (!admin) {
      console.warn(
        '[DEXORA][ADMIN] Authenticated Supabase user denied admin access (not in admin_users/ADMIN_EMAILS/app_metadata).',
      );
      res.status(403).json({
        ok: false,
        code: 'FORBIDDEN_NOT_ADMIN',
        error:
          'This account is not authorized to access the DEXORA STUDIO admin dashboard.',
      });
      return;
    }

    console.info(
      `[DEXORA][ADMIN] Authorized admin signed in via ${admin.source}.`,
    );

    res.json({
      ok: true,
      token: data.session.access_token,
      expiresAt: data.session.expires_at
        ? data.session.expires_at * 1000
        : null,
      user: {
        id: admin.id,
        email: admin.email,
        role: admin.role,
      },
    });
  });

  app.get(
    '/api/admin/session',
    requireAdminAuth,
    (_req: Request, res: Response) => {
      const admin = res.locals.adminUser as VerifiedAdminUser;
      res.json({
        ok: true,
        user: {
          id: admin.id,
          email: admin.email,
          role: admin.role,
        },
      });
    },
  );

  app.post('/api/admin/logout', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ')
      ? authHeader.slice(7).trim()
      : '';
    const supabase = getSupabaseAdmin();
    if (supabase && token) {
      try {
        await supabase.auth.admin.signOut(token, 'local');
      } catch {
        // Best-effort token revocation; client clears in-memory JWT regardless
      }
    }
    res.json({ ok: true });
  });

  // 4. Protected Admin Diagnostics (Admin-Only Env & Table Visibility Inside /admin)
  app.get(
    '/api/admin/diagnostics',
    requireAdminAuth,
    async (_req: Request, res: Response) => {
      const supabase = res.locals.supabaseAdmin as SupabaseClient;
      const missingEnv = getMissingEnvList();
      const keyRole = detectSupabaseKeyRole(
        cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY),
      );
      let tableReady = false;
      let tableError = '';
      let adminTableReady = false;
      let adminUsersCount = 0;
      let bucketReady = false;

      const { error: inqErr } = await supabase
        .from('inquiries')
        .select('id', { count: 'exact', head: true });
      if (inqErr) {
        tableError = formatDatabaseInsertError(
          inqErr.message,
          inqErr.code,
          keyRole,
        );
      } else {
        tableReady = true;
      }

      const { count: adminCount, error: adminTblErr } = await supabase
        .from('admin_users')
        .select('user_id', { count: 'exact', head: true });
      if (!adminTblErr) {
        adminTableReady = true;
        adminUsersCount = adminCount || 0;
      }

      const { data: bucketData } =
        await supabase.storage.getBucket(STORAGE_BUCKET);
      bucketReady = Boolean(bucketData);

      res.json({
        ok: true,
        env: {
          SUPABASE_URL: Boolean(cleanEnvValue(process.env.SUPABASE_URL)),
          SUPABASE_SERVICE_ROLE_KEY: Boolean(
            cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY),
          ),
          SUPABASE_KEY_ROLE: keyRole,
          SUPABASE_STORAGE_BUCKET: STORAGE_BUCKET,
          RESEND_API_KEY: Boolean(cleanEnvValue(process.env.RESEND_API_KEY)),
          RESEND_FROM_EMAIL: Boolean(
            cleanEnvValue(process.env.RESEND_FROM_EMAIL),
          ),
          ADMIN_EMAILS_CONFIGURED: parseAdminEmailsAllowlist().length > 0,
        },
        missingEnv,
        tableReady,
        tableError,
        adminTableReady,
        adminUsersCount,
        bucketReady,
      });
    },
  );

  // 5. Protected Admin Inquiries Routes
  app.get(
    '/api/admin/inquiries',
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const supabase = res.locals.supabaseAdmin as SupabaseClient;
      const projectType = normalizeText(req.query.projectType, 100);
      const status = normalizeText(req.query.status, 40);
      const search = normalizeText(req.query.search, 120).toLowerCase();

      let query = supabase
        .from('inquiries')
        .select('*')
        .order('created_at', { ascending: false });

      if (projectType && projectType !== 'All') {
        query = query.eq('project_type', projectType);
      }
      if (status && status !== 'All') {
        query = query.eq('status', status);
      }

      const { data, error } = await query;
      if (error) {
        console.error('[DEXORA][ADMIN] Failed to query inquiries:', {
          code: error.code,
          message: error.message,
        });
        res.status(500).json({
          ok: false,
          error: `Failed to fetch inquiries from Supabase: ${error.message}`,
        });
        return;
      }

      const filtered = (data || []).filter((row) => {
        if (!search) return true;
        const haystack = [
          row.full_name,
          row.email,
          row.whatsapp,
          row.company_name,
          row.project_type,
          row.budget,
          row.project_description,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(search);
      });

      res.json({ ok: true, inquiries: filtered });
    },
  );

  app.patch(
    '/api/admin/inquiries/:id',
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const supabase = res.locals.supabaseAdmin as SupabaseClient;
      const id = normalizeText(req.params.id, 64);
      const status = normalizeText(req.body?.status, 40);

      if (!isValidUuid(id)) {
        res.status(400).json({
          ok: false,
          error: 'Invalid inquiry ID format.',
        });
        return;
      }

      if (
        !VALID_STATUSES.includes(status as (typeof VALID_STATUSES)[number])
      ) {
        res.status(400).json({
          ok: false,
          error: `Status must be one of: ${VALID_STATUSES.join(', ')}`,
        });
        return;
      }

      const { data, error } = await supabase
        .from('inquiries')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select('*')
        .maybeSingle();

      if (error) {
        console.error('[DEXORA][ADMIN] Failed to update inquiry status:', {
          code: error.code,
          message: error.message,
        });
        res.status(500).json({
          ok: false,
          error: `Failed to update status: ${error.message}`,
        });
        return;
      }

      if (!data) {
        res.status(404).json({
          ok: false,
          error: 'Inquiry not found.',
        });
        return;
      }

      res.json({ ok: true, inquiry: data });
    },
  );

  app.delete(
    '/api/admin/inquiries/:id',
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const supabase = res.locals.supabaseAdmin as SupabaseClient;
      const id = normalizeText(req.params.id, 64);

      if (!isValidUuid(id)) {
        res.status(400).json({
          ok: false,
          error: 'Invalid inquiry ID format.',
        });
        return;
      }

      const { data, error } = await supabase
        .from('inquiries')
        .delete()
        .eq('id', id)
        .select('id, attachment_path')
        .maybeSingle();

      if (error) {
        console.error('[DEXORA][ADMIN] Failed to delete inquiry:', {
          code: error.code,
          message: error.message,
        });
        res.status(500).json({
          ok: false,
          error: `Failed to delete inquiry: ${error.message}`,
        });
        return;
      }

      if (!data) {
        res.status(404).json({
          ok: false,
          error: 'Inquiry not found.',
        });
        return;
      }

      if (data.attachment_path) {
        await supabase.storage
          .from(STORAGE_BUCKET)
          .remove([data.attachment_path])
          .catch(() => {});
      }

      console.info(`[DEXORA][ADMIN] Inquiry deleted id=${data.id}`);
      res.json({ ok: true, deletedId: data.id });
    },
  );

  app.get(
    '/api/admin/inquiries/:id/attachment',
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const supabase = res.locals.supabaseAdmin as SupabaseClient;
      const id = normalizeText(req.params.id, 64);

      if (!isValidUuid(id)) {
        res.status(400).json({ ok: false, error: 'Invalid inquiry ID format.' });
        return;
      }

      const { data: row, error } = await supabase
        .from('inquiries')
        .select('attachment_path, attachment_name, attachment_mime')
        .eq('id', id)
        .maybeSingle();

      if (error) {
        console.error('[DEXORA][ADMIN] Failed to look up attachment metadata:', {
          code: error.code,
          message: error.message,
        });
        res.status(500).json({
          ok: false,
          error: `Database error while locating attachment: ${error.message}`,
        });
        return;
      }

      if (!row || !row.attachment_path) {
        res.status(404).json({ ok: false, error: 'Attachment not found.' });
        return;
      }

      const { data: blob, error: dlError } = await supabase.storage
        .from(STORAGE_BUCKET)
        .download(row.attachment_path);

      if (dlError || !blob) {
        console.error('[DEXORA][STORAGE] Failed to download attachment:', {
          message: dlError?.message || 'Storage error',
        });
        res.status(500).json({
          ok: false,
          error: `Could not download attachment: ${dlError?.message || 'Storage error'}`,
        });
        return;
      }

      const arrayBuffer = await blob.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const safeName = sanitizeFilename(row.attachment_name || 'attachment');

      res.setHeader(
        'Content-Type',
        row.attachment_mime || 'application/octet-stream',
      );
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${safeName}"`,
      );
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(buffer);
    },
  );

  // Unmatched /api/* JSON 404 handler so API routes never emit HTML
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({
      ok: false,
      code: 'NOT_FOUND',
      error: 'API endpoint not found.',
    });
  });

  // Global /api JSON error middleware so unexpected errors never emit HTML
  app.use(
    '/api',
    (err: unknown, _req: Request, res: Response, _next: NextFunction) => {
      const message =
        err instanceof Error ? err.message : 'Internal API error.';
      console.error('[DEXORA][API] Unhandled API middleware error:', message);
      if (!res.headersSent) {
        res.status(500).json({ ok: false, error: message });
      }
    },
  );

  return app;
}

async function startServer(): Promise<void> {
  const app = createApiApp();

  // 6. Vite Middleware (Dev) or Static Assets + SPA Fallback (Prod)
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (req: Request, res: Response, next: NextFunction) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', async () => {
    const keyRole = detectSupabaseKeyRole(
      cleanEnvValue(process.env.SUPABASE_SERVICE_ROLE_KEY),
    );
    const supabase = getSupabaseAdmin();
    console.info(
      `[DEXORA] Server listening on http://0.0.0.0:${PORT} | supabase=${Boolean(supabase)} (keyRole=${keyRole}) | bucket=${STORAGE_BUCKET} | resend=${Boolean(getResendClient())}`,
    );
    if (keyRole === 'anon' || keyRole === 'sb_publishable') {
      console.error(
        '[DEXORA][CONFIG] SUPABASE_SERVICE_ROLE_KEY is set to a public/anon key! Set it to the Supabase service_role secret key.',
      );
    }
    if (supabase) {
      const { error: probeErr } = await supabase
        .from('inquiries')
        .select('id', { count: 'exact', head: true });
      if (probeErr) {
        console.error('[DEXORA][DB] Startup inquiries probe failed:', {
          code: probeErr.code,
          message: probeErr.message,
          keyRole,
        });
      } else {
        console.info('[DEXORA][DB] Startup inquiries probe succeeded.');
      }
    }
  });
}

const isDirectEntry =
  !process.env.VERCEL &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === __filename;

if (isDirectEntry) {
  startServer().catch((err) => {
    console.error('Failed to start DEXORA STUDIO server:', err);
    process.exit(1);
  });
}
