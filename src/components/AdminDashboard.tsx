import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  Search,
  Server,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  OFFICIAL_SERVICES,
  type InquiryStatus,
} from '../config/agency';
import { DexoraLogo } from './DexoraLogo';

interface InquiryRow {
  id: string;
  full_name: string;
  email: string;
  whatsapp: string;
  company_name: string;
  project_type: string;
  budget: string;
  deadline: string;
  project_description: string;
  reference_website: string;
  attachment_path: string | null;
  attachment_name: string | null;
  attachment_mime: string | null;
  attachment_size: number | null;
  status: InquiryStatus;
  email_status?: 'Pending' | 'Sent' | 'Failed' | 'Skipped' | null;
  email_error?: string | null;
  created_at: string;
}

interface DiagnosticsData {
  env: {
    SUPABASE_URL: boolean;
    SUPABASE_SERVICE_ROLE_KEY: boolean;
    SUPABASE_KEY_ROLE?: string;
    SUPABASE_STORAGE_BUCKET: string;
    RESEND_API_KEY: boolean;
    RESEND_FROM_EMAIL: boolean;
    ADMIN_EMAILS_CONFIGURED: boolean;
  };
  missingEnv: string[];
  tableReady: boolean;
  tableError: string;
  adminTableReady?: boolean;
  adminUsersCount?: number;
  bucketReady?: boolean;
}

interface AdminUser {
  id: string;
  email: string;
  role: string;
}

interface AdminDashboardProps {
  currentRoute: 'admin' | 'admin-login';
  onRedirectAdminPath: (target: '/admin' | '/admin/login') => void;
  onBackToSite: () => void;
}

const STATUS_OPTIONS: InquiryStatus[] = [
  'New',
  'Contacted',
  'In Progress',
  'Completed',
];

const STATUS_STYLE: Record<InquiryStatus, string> = {
  New: 'bg-[#2455E8] text-[#FFFFFF]',
  Contacted: 'bg-[#FFE58A] text-[#171923]',
  'In Progress': 'bg-[#FF7138] text-[#171923]',
  Completed: 'bg-[#171923] text-[#F7F3E9]',
};

const EMAIL_STATUS_STYLE: Record<string, string> = {
  Sent: 'bg-[#FFE58A] text-[#171923]',
  Failed: 'bg-[#FF7138] text-[#171923]',
  Skipped: 'bg-[#F7F3E9] text-[#464B5E]',
  Pending: 'bg-[#2455E8]/15 text-[#2455E8]',
};

function isSafeExternalUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentRoute,
  onRedirectAdminPath,
  onBackToSite,
}) => {
  const [token, setToken] = useState<string | null>(null);
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingConfig, setCheckingConfig] = useState(true);
  const [supabaseReady, setSupabaseReady] = useState(true);
  const [configError, setConfigError] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [diagnostics, setDiagnostics] = useState<DiagnosticsData | null>(null);
  const [loadingList, setLoadingList] = useState(false);
  const [listError, setListError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<InquiryRow | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Redirect unauthenticated visitors on /admin -> /admin/login,
  // and authenticated admins on /admin/login -> /admin.
  useEffect(() => {
    if (!token && currentRoute !== 'admin-login') {
      onRedirectAdminPath('/admin/login');
    } else if (token && currentRoute !== 'admin') {
      onRedirectAdminPath('/admin');
    }
  }, [token, currentRoute, onRedirectAdminPath]);

  const checkAuthStatus = useCallback(async () => {
    setCheckingConfig(true);
    setConfigError(null);
    try {
      const res = await fetch('/api/admin/auth-status');
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();

      let data: {
        ok?: boolean;
        supabaseConfigured?: boolean;
        error?: string;
      } | null = null;
      if (rawText && contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawText) as {
            ok?: boolean;
            supabaseConfigured?: boolean;
            error?: string;
          };
        } catch {
          data = null;
        }
      }

      if (!res.ok || !data || typeof data.supabaseConfigured !== 'boolean') {
        setConfigError(
          data?.error ||
            `Admin authentication API returned HTTP ${res.status} (${contentType.includes('application/json') ? 'unexpected payload' : 'non-JSON response'}). Check Vercel API routing or server logs.`,
        );
        return;
      }

      setSupabaseReady(data.supabaseConfigured);
    } catch {
      setConfigError(
        'Unable to reach the admin authentication API (/api/admin/auth-status). Check your network connection or backend deployment.',
      );
    } finally {
      setCheckingConfig(false);
    }
  }, []);

  useEffect(() => {
    checkAuthStatus();
  }, [checkAuthStatus]);

  const clearSessionAndRedirect = useCallback(
    (reason?: string) => {
      setToken(null);
      setAdminUser(null);
      setInquiries([]);
      setDiagnostics(null);
      setSelectedId(null);
      setPendingDelete(null);
      setDeletingId(null);
      setNotification(null);
      setListError(null);
      if (reason) {
        setAuthError(reason);
      }
      onRedirectAdminPath('/admin/login');
    },
    [onRedirectAdminPath],
  );

  const fetchDiagnostics = useCallback(async (activeToken: string) => {
    try {
      const res = await fetch('/api/admin/diagnostics', {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) return;
      const data = (await res.json()) as { ok?: boolean } & DiagnosticsData;
      if (data.ok && data.env) {
        setDiagnostics({
          env: data.env,
          missingEnv: data.missingEnv || [],
          tableReady: Boolean(data.tableReady),
          tableError: data.tableError || '',
          adminTableReady: Boolean(data.adminTableReady),
          adminUsersCount: data.adminUsersCount ?? 0,
          bucketReady: Boolean(data.bucketReady),
        });
      }
    } catch {
      // Non-blocking diagnostics fetch
    }
  }, []);

  const fetchInquiries = useCallback(
    async (activeToken: string) => {
      setLoadingList(true);
      setListError(null);
      try {
        const [inqRes] = await Promise.all([
          fetch('/api/admin/inquiries', {
            headers: { Authorization: `Bearer ${activeToken}` },
          }),
          fetchDiagnostics(activeToken),
        ]);
        const data = (await inqRes.json()) as {
          ok?: boolean;
          inquiries?: InquiryRow[];
          error?: string;
        };
        if (inqRes.status === 401 || inqRes.status === 403) {
          clearSessionAndRedirect(
            data.error || 'Admin session expired. Please sign in again.',
          );
          return;
        }
        if (!inqRes.ok || !data.ok) {
          setListError(data.error || 'Could not load inquiries.');
          return;
        }
        const rows = data.inquiries || [];
        setInquiries(rows);
        setSelectedId((prev) =>
          prev && rows.some((r) => r.id === prev) ? prev : rows[0]?.id || null,
        );
      } catch {
        setListError('Network error while loading inquiries.');
      } finally {
        setLoadingList(false);
      }
    },
    [clearSessionAndRedirect, fetchDiagnostics],
  );

  useEffect(() => {
    if (token) {
      fetchInquiries(token);
    }
  }, [token, fetchInquiries]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setAuthError('Enter both your administrator email and password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmedEmail, password }),
      });
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      let data: {
        ok?: boolean;
        token?: string;
        user?: AdminUser;
        error?: string;
      } | null = null;
      if (rawText && contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawText) as {
            ok?: boolean;
            token?: string;
            user?: AdminUser;
            error?: string;
          };
        } catch {
          data = null;
        }
      }

      if (!data) {
        setAuthError(
          `Authentication API returned HTTP ${res.status} (non-JSON response). Verify Vercel API routing and server logs.`,
        );
        return;
      }

      if (!res.ok || !data.ok || !data.token || !data.user) {
        setAuthError(data.error || `Authentication failed (HTTP ${res.status}).`);
        return;
      }
      setPassword('');
      setShowPassword(false);
      setAdminUser(data.user);
      setToken(data.token);
      onRedirectAdminPath('/admin');
    } catch {
      setAuthError(
        'Unable to reach /api/admin/login. Check your network connection or backend deployment.',
      );
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    const currentToken = token;
    clearSessionAndRedirect();
    if (currentToken) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${currentToken}` },
      }).catch(() => {});
    }
  };

  const handleStatusChange = async (id: string, nextStatus: InquiryStatus) => {
    if (!token) return;
    setUpdatingId(id);
    setListError(null);
    try {
      const res = await fetch(`/api/admin/inquiries/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        inquiry?: InquiryRow;
        error?: string;
      };
      if (res.status === 401 || res.status === 403) {
        clearSessionAndRedirect(
          data.error || 'Session expired. Please sign in again.',
        );
        return;
      }
      if (res.ok && data.ok && data.inquiry) {
        setInquiries((prev) =>
          prev.map((item) => (item.id === id ? data.inquiry! : item)),
        );
      } else {
        setListError(data.error || 'Failed to update status.');
      }
    } catch {
      setListError('Network error while updating inquiry status.');
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDownloadAttachment = async (row: InquiryRow) => {
    if (!token || !row.attachment_name) return;
    setListError(null);
    const res = await fetch(
      `/api/admin/inquiries/${encodeURIComponent(row.id)}/attachment`,
      {
        headers: { Authorization: `Bearer ${token}` },
      },
    );
    if (res.status === 401 || res.status === 403) {
      clearSessionAndRedirect('Session expired. Please sign in again.');
      return;
    }
    if (!res.ok) {
      setListError('Could not download attachment.');
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = row.attachment_name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  useEffect(() => {
    if (!notification || notification.type !== 'success') return;
    const timer = window.setTimeout(() => {
      setNotification(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [notification]);

  useEffect(() => {
    if (!pendingDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingId) {
        setPendingDelete(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete, deletingId]);

  const requestDeleteInquiry = (row: InquiryRow) => {
    if (deletingId) return;
    setPendingDelete(row);
  };

  const handleConfirmDelete = async () => {
    if (!token || !pendingDelete || deletingId) return;
    const target = pendingDelete;
    setDeletingId(target.id);
    setNotification(null);
    try {
      const res = await fetch(
        `/api/admin/inquiries/${encodeURIComponent(target.id)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      const contentType = res.headers.get('content-type') || '';
      const rawText = await res.text();
      let data: { ok?: boolean; deletedId?: string; error?: string } | null =
        null;
      if (rawText && contentType.includes('application/json')) {
        try {
          data = JSON.parse(rawText) as {
            ok?: boolean;
            deletedId?: string;
            error?: string;
          };
        } catch {
          data = null;
        }
      }

      if (res.status === 401 || res.status === 403) {
        setPendingDelete(null);
        clearSessionAndRedirect(
          data?.error || 'Session expired. Please sign in again.',
        );
        return;
      }

      if (!res.ok || !data?.ok) {
        setPendingDelete(null);
        setNotification({
          type: 'error',
          message:
            data?.error || `Failed to delete inquiry (HTTP ${res.status}).`,
        });
        return;
      }

      setInquiries((prev) => prev.filter((item) => item.id !== target.id));
      setSelectedId((prev) => (prev === target.id ? null : prev));
      setPendingDelete(null);
      setNotification({
        type: 'success',
        message: 'Inquiry deleted permanently.',
      });
    } catch {
      setPendingDelete(null);
      setNotification({
        type: 'error',
        message: 'Network error while deleting inquiry. Please try again.',
      });
    } finally {
      setDeletingId(null);
    }
  };

  const filteredInquiries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inquiries.filter((row) => {
      if (filterType !== 'All' && row.project_type !== filterType) return false;
      if (filterStatus !== 'All' && row.status !== filterStatus) return false;
      if (!q) return true;
      return [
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
        .toLowerCase()
        .includes(q);
    });
  }, [inquiries, search, filterType, filterStatus]);

  const selectedInquiry = selectedId
    ? filteredInquiries.find((i) => i.id === selectedId) || null
    : null;

  // Unauthenticated Admin Login Page (/admin/login)
  if (!token) {
    return (
      <div className="min-h-screen bg-dot-cream flex flex-col justify-between p-4 sm:p-8">
        <div className="max-w-md w-full mx-auto my-auto rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[8px_8px_0px_#171923] p-6 sm:p-8">
          <div className="flex items-center justify-between border-b border-[#171923]/15 pb-4 mb-6">
            <DexoraLogo size="sm" tone="dark" />
            <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#2455E8]">
              <Lock className="w-3.5 h-3.5" />
              <span>Supabase Auth</span>
            </div>
          </div>

          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase text-[#171923]">
            Admin Login
          </h1>
          <p className="mt-2 text-sm text-[#464B5E]">
            Sign in with your authorized DEXORA STUDIO Supabase administrator
            account to review project inquiries, download attachments, and update
            statuses.
          </p>

          {!checkingConfig && configError && (
            <div className="mt-4 rounded-lg bg-[#FF7138]/20 border border-[#171923] p-3 text-xs text-[#171923]">
              <p className="font-semibold">Backend Connection Error</p>
              <p className="mt-1">{configError}</p>
            </div>
          )}

          {!checkingConfig && !configError && !supabaseReady && (
            <div className="mt-4 rounded-lg bg-[#FFE58A] border border-[#171923] p-3 text-xs text-[#171923]">
              Supabase server credentials (<span className="font-mono">SUPABASE_URL</span>{' '}
              and <span className="font-mono">SUPABASE_SERVICE_ROLE_KEY</span>) must be
              configured before signing in.
            </div>
          )}

          <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourstudio.com"
                className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2.5 text-sm text-[#171923] focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#171923] mb-1.5"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] pl-3.5 pr-11 py-2.5 text-sm text-[#171923] focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#464B5E] hover:text-[#171923] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="rounded-lg bg-[#FF7138]/20 border border-[#171923] p-3 text-xs font-medium text-[#171923]"
              >
                {authError}
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting || checkingConfig}
              className="neo-button w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#2455E8] hover:bg-[#171923] text-[#FFFFFF] px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{authSubmitting ? 'Signing In...' : 'Sign In'}</span>
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToSite}
            className="mt-6 w-full inline-flex items-center justify-center gap-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#464B5E] hover:text-[#171923] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Public Website</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-dot-cream text-[#171923] p-4 sm:p-6 lg:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Toolbar */}
        <header className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[6px_6px_0px_#171923] px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <DexoraLogo size="sm" tone="dark" />
            <span className="hidden sm:inline font-mono text-xs uppercase tracking-[0.14em] text-[#2455E8] font-semibold">
              PRIVATE INQUIRY DESK
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {adminUser?.email && (
              <span className="hidden md:inline-flex items-center gap-1.5 rounded-lg bg-[#F7F3E9] border border-[#171923]/30 px-3 py-1.5 font-mono text-[11px] text-[#171923]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#2455E8]" />
                <span>{adminUser.email}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => fetchInquiries(token)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFE58A] border-[1.5px] border-[#171923] px-3 py-2 font-mono text-xs font-semibold uppercase cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingList ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3 py-2 font-mono text-xs font-semibold uppercase cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Website</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#171923] text-[#F7F3E9] border-[1.5px] border-[#171923] px-3 py-2 font-mono text-xs font-semibold uppercase cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Live Status Summary Counters (computed strictly from real DB records) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#171923] p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#464B5E]">
              TOTAL
            </p>
            <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
              {inquiries.length}
            </p>
          </div>
          {STATUS_OPTIONS.map((status) => (
            <div
              key={status}
              className="rounded-xl bg-[#FFFFFF] border-[1.5px] border-[#171923] p-4"
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#464B5E]">
                {status}
              </p>
              <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">
                {inquiries.filter((i) => i.status === status).length}
              </p>
            </div>
          ))}
        </div>

        {/* Private Developer / Studio Integration Diagnostics Panel */}
        {diagnostics && (
          <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#171923]/15">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#171923]">
                <Server className="w-4 h-4 text-[#2455E8]" />
                <span>Backend Integration &amp; Storage Diagnostics</span>
              </div>
              <span className="font-mono text-[11px] uppercase text-[#464B5E]">
                Bucket: {diagnostics.env.SUPABASE_STORAGE_BUCKET} (
                {diagnostics.bucketReady ? 'Ready' : 'Pending'}) · Key Role:{' '}
                {diagnostics.env.SUPABASE_KEY_ROLE || 'unknown'}
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 font-mono text-[11px]">
              {[
                { label: 'SUPABASE_URL', ok: diagnostics.env.SUPABASE_URL },
                {
                  label: 'SERVICE_ROLE_KEY',
                  ok:
                    diagnostics.env.SUPABASE_SERVICE_ROLE_KEY &&
                    diagnostics.env.SUPABASE_KEY_ROLE !== 'anon' &&
                    diagnostics.env.SUPABASE_KEY_ROLE !== 'sb_publishable',
                },
                { label: 'INQUIRIES_TABLE', ok: diagnostics.tableReady },
                { label: 'RESEND_API_KEY', ok: diagnostics.env.RESEND_API_KEY },
                {
                  label: 'RESEND_FROM_EMAIL',
                  ok: diagnostics.env.RESEND_FROM_EMAIL,
                },
                {
                  label: 'ADMIN_RBAC',
                  ok:
                    Boolean(diagnostics.adminTableReady) ||
                    diagnostics.env.ADMIN_EMAILS_CONFIGURED,
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-1.5 ${
                    item.ok
                      ? 'bg-[#FFE58A]/45 border-[#171923]/30 text-[#171923]'
                      : 'bg-[#FF7138]/15 border-[#171923]/30 text-[#171923]'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  {item.ok ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#2455E8] shrink-0" />
                  ) : (
                    <AlertCircle className="w-3.5 h-3.5 text-[#FF7138] shrink-0" />
                  )}
                </div>
              ))}
            </div>

            {(diagnostics.missingEnv.length > 0 || !diagnostics.tableReady) && (
              <p className="mt-3 font-mono text-xs text-[#464B5E]">
                {diagnostics.missingEnv.length > 0
                  ? `Missing server secrets: ${diagnostics.missingEnv.join(', ')}. `
                  : ''}
                {!diagnostics.tableReady
                  ? `Database table status: ${diagnostics.tableError || 'Run supabase/schema.sql in Supabase SQL Editor.'}`
                  : ''}
              </p>
            )}
          </div>
        )}

        {/* Supabase Setup Notice if missing */}
        {(!supabaseReady || listError) && (
          <div className="rounded-xl bg-[#FFE58A] border-[1.5px] border-[#171923] p-4 text-sm text-[#171923]">
            <p className="font-bold">Database Status</p>
            <p className="mt-1">
              {listError ||
                'Connect SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY (and run supabase/schema.sql) to store and view live client inquiries.'}
            </p>
          </div>
        )}

        {/* Action Notification Banner */}
        {notification && (
          <div
            role="status"
            className={`rounded-xl border-[1.5px] px-4 py-3 flex items-center justify-between gap-3 text-sm ${
              notification.type === 'success'
                ? 'bg-[#FFE58A] border-[#171923] text-[#171923]'
                : 'bg-red-50 border-red-700 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2 font-medium">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-[#2455E8] shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-black/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Search + Filters */}
        <div className="rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-[#464B5E] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client name, email, company, brief..."
              className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] pl-10 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#2455E8]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by project type"
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3 py-2 text-sm focus:outline-none"
            >
              <option value="All">All Services</option>
              {OFFICIAL_SERVICES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by status"
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3 py-2 text-sm focus:outline-none"
            >
              <option value="All">All Statuses</option>
              {STATUS_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Workspace Split: Inquiry List + Full Detail Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Inquiry List */}
          <div className="lg:col-span-5 rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[6px_6px_0px_#171923] overflow-hidden">
            <div className="px-4 py-3 bg-[#171923] text-[#F7F3E9] font-mono text-xs uppercase tracking-[0.14em] flex justify-between">
              <span>INQUIRIES</span>
              <span>{filteredInquiries.length} SHOWN</span>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="p-8 text-center text-sm text-[#464B5E]">
                {loadingList
                  ? 'Loading inquiries...'
                  : 'No project inquiries match your current filters.'}
              </div>
            ) : (
              <div className="divide-y divide-[#171923]/15 max-h-[620px] overflow-y-auto">
                {filteredInquiries.map((row) => {
                  const selected = selectedInquiry?.id === row.id;
                  const emailBadge = row.email_status || 'Skipped';
                  return (
                    <div
                      key={row.id}
                      className={`flex items-stretch transition-colors ${
                        selected ? 'bg-[#FFE58A]' : 'hover:bg-[#F7F3E9]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(row.id)}
                        className="flex-1 min-w-0 text-left p-4 cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-bold text-base text-[#171923] truncate">
                            {row.full_name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span
                              className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded-sm border border-[#171923] ${STATUS_STYLE[row.status]}`}
                            >
                              {row.status}
                            </span>
                          </div>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-[#2455E8] font-medium truncate">
                          {row.project_type} · {row.budget}
                        </p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[10px] text-[#464B5E] tabular-nums">
                          <span>{new Date(row.created_at).toLocaleString()}</span>
                          <span
                            className={`px-1.5 py-0.5 rounded border border-[#171923]/25 uppercase ${
                              EMAIL_STATUS_STYLE[emailBadge] ||
                              EMAIL_STATUS_STYLE.Skipped
                            }`}
                          >
                            Email: {emailBadge}
                          </span>
                        </div>
                      </button>
                      <div className="pr-3 pt-3.5 flex items-start shrink-0">
                        <button
                          type="button"
                          disabled={Boolean(deletingId)}
                          onClick={() => requestDeleteInquiry(row)}
                          aria-label={`Delete inquiry from ${row.full_name}`}
                          title="Delete inquiry"
                          className="p-1.5 rounded-md text-[#464B5E] hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-300 transition-colors cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Detail Inspector */}
          <div className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[6px_6px_0px_#171923] p-6 sm:p-7">
            {!selectedInquiry ? (
              <div className="py-16 text-center text-sm text-[#464B5E]">
                Select an inquiry from the ledger to inspect full details.
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#171923]/15">
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#464B5E]">
                      SUBMITTED{' '}
                      {new Date(selectedInquiry.created_at).toLocaleString()}
                    </p>
                    <h2 className="mt-1 font-display text-3xl font-extrabold text-[#171923]">
                      {selectedInquiry.full_name}
                    </h2>
                    {selectedInquiry.company_name && (
                      <p className="text-sm font-medium text-[#464B5E]">
                        {selectedInquiry.company_name}
                      </p>
                    )}
                  </div>

                  <div className="flex items-end gap-2.5">
                    <div>
                      <label
                        htmlFor="detail-status"
                        className="block font-mono text-[10px] uppercase tracking-[0.12em] text-[#464B5E] mb-1"
                      >
                        Status
                      </label>
                      <select
                        id="detail-status"
                        disabled={updatingId === selectedInquiry.id}
                        value={selectedInquiry.status}
                        onChange={(e) =>
                          handleStatusChange(
                            selectedInquiry.id,
                            e.target.value as InquiryStatus,
                          )
                        }
                        className="rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3 py-1.5 font-mono text-xs font-semibold"
                      >
                        {STATUS_OPTIONS.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(deletingId)}
                      onClick={() => requestDeleteInquiry(selectedInquiry)}
                      aria-label={`Delete inquiry from ${selectedInquiry.full_name}`}
                      title="Delete inquiry"
                      className="inline-flex items-center justify-center p-2 rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923]/30 text-[#464B5E] hover:text-red-600 hover:bg-red-50 hover:border-red-600 transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-mono text-xs">
                  <div className="p-3 rounded-lg bg-[#F7F3E9] border border-[#171923]/20">
                    <dt className="text-[#464B5E] uppercase">Email</dt>
                    <dd className="mt-1 font-semibold text-[#171923] break-all">
                      {selectedInquiry.email}
                    </dd>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F7F3E9] border border-[#171923]/20">
                    <dt className="text-[#464B5E] uppercase">WhatsApp</dt>
                    <dd className="mt-1 font-semibold text-[#171923]">
                      {selectedInquiry.whatsapp || 'Not provided'}
                    </dd>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F7F3E9] border border-[#171923]/20">
                    <dt className="text-[#464B5E] uppercase">Project Type</dt>
                    <dd className="mt-1 font-semibold text-[#2455E8]">
                      {selectedInquiry.project_type}
                    </dd>
                  </div>
                  <div className="p-3 rounded-lg bg-[#F7F3E9] border border-[#171923]/20">
                    <dt className="text-[#464B5E] uppercase">Budget &amp; Deadline</dt>
                    <dd className="mt-1 font-semibold text-[#171923]">
                      {selectedInquiry.budget} ·{' '}
                      {selectedInquiry.deadline || 'Flexible'}
                    </dd>
                  </div>
                </dl>

                {/* Email Delivery Audit Row */}
                <div className="rounded-xl bg-[#F7F3E9] border border-[#171923]/20 p-3.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-[#2455E8]" />
                    <span className="uppercase text-[#464B5E]">
                      Studio Email Dispatch:
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded border border-[#171923]/30 font-semibold uppercase ${
                        EMAIL_STATUS_STYLE[
                          selectedInquiry.email_status || 'Skipped'
                        ] || EMAIL_STATUS_STYLE.Skipped
                      }`}
                    >
                      {selectedInquiry.email_status || 'Skipped'}
                    </span>
                  </div>
                  {selectedInquiry.email_error && (
                    <span className="text-[11px] text-[#464B5E]">
                      {selectedInquiry.email_error}
                    </span>
                  )}
                </div>

                <div>
                  <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#464B5E] mb-2">
                    Project Brief
                  </p>
                  <div className="rounded-xl bg-[#F7F3E9] border border-[#171923]/20 p-4 text-sm text-[#171923] whitespace-pre-wrap leading-relaxed">
                    {selectedInquiry.project_description}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  {selectedInquiry.reference_website &&
                    isSafeExternalUrl(selectedInquiry.reference_website) && (
                      <a
                        href={selectedInquiry.reference_website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#F7F3E9] border-[1.5px] border-[#171923] px-3.5 py-2 font-mono text-xs font-semibold hover:bg-[#FFE58A]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Reference Website</span>
                      </a>
                    )}

                  {selectedInquiry.attachment_path && (
                    <button
                      type="button"
                      onClick={() => handleDownloadAttachment(selectedInquiry)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#2455E8] text-[#FFFFFF] border-[1.5px] border-[#171923] px-3.5 py-2 font-mono text-xs font-semibold cursor-pointer hover:bg-[#171923]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>
                        Download {selectedInquiry.attachment_name || 'Attachment'}
                      </span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {pendingDelete && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-inquiry-title"
          className="fixed inset-0 z-50 bg-[#171923]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => {
            if (!deletingId) setPendingDelete(null);
          }}
        >
          <div
            className="max-w-md w-full rounded-2xl bg-[#FFFFFF] border-[1.5px] border-[#171923] shadow-[8px_8px_0px_#171923] p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border-[1.5px] border-red-600 flex items-center justify-center text-red-600 shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3
                  id="delete-inquiry-title"
                  className="font-display text-xl font-extrabold text-[#171923]"
                >
                  Delete this inquiry permanently?
                </h3>
                <p className="mt-1.5 text-sm text-[#464B5E]">
                  This action cannot be undone.
                </p>
                <p className="mt-2 font-mono text-xs text-[#171923] bg-[#F7F3E9] border border-[#171923]/20 rounded-lg px-3 py-2 truncate">
                  {pendingDelete.full_name} · {pendingDelete.project_type}
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setPendingDelete(null)}
                className="rounded-lg bg-[#F7F3E9] hover:bg-[#FFE58A] border-[1.5px] border-[#171923] px-4 py-2 font-mono text-xs font-semibold uppercase text-[#171923] cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={handleConfirmDelete}
                className="rounded-lg bg-red-600 hover:bg-red-700 border-[1.5px] border-[#171923] px-4 py-2 font-mono text-xs font-semibold uppercase text-[#FFFFFF] cursor-pointer disabled:opacity-60"
              >
                {deletingId === pendingDelete.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
