import { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ArrowLeft,
  Clock,
  Eye,
  FileText,
  Image as ImageIcon,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  ShieldOff,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildWatermarkText,
  drawCanvasWatermark,
} from '../utils/watermark';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).toString();

interface AuthorizedDocument {
  key: string;
  title: string;
  category: 'Resume' | 'Certification';
  contentType: 'application/pdf' | 'image/jpeg';
  description: string;
  expiresAt: string;
}

interface CredentialsMeResponse {
  client: {
    email: string;
    name: string;
    status: string;
  };
  invitation: {
    status: string;
    invitedAt: string;
    expiresAt: string;
  };
  documents: AuthorizedDocument[];
}

interface CredentialsRoomProps {
  onBackHome: () => void;
}

function formatDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString();
}

export function CredentialsRoom({ onBackHome }: CredentialsRoomProps) {
  const [session, setSession] = useState<CredentialsMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [denial, setDenial] = useState<{
    status: number;
    code?: string;
    message: string;
  } | null>(null);

  const [selectedDoc, setSelectedDoc] = useState<AuthorizedDocument | null>(
    null,
  );
  const [docLoading, setDocLoading] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pageCount, setPageCount] = useState(0);

  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const activeBufferRef = useRef<{
    key: string;
    contentType: 'application/pdf' | 'image/jpeg';
    bytes: ArrayBuffer;
  } | null>(null);

  const loadSession = useCallback(async () => {
    setLoading(true);
    setDenial(null);
    try {
      const res = await fetch('/api/credentials/me', {
        credentials: 'same-origin',
        cache: 'no-store',
      });
      const payload = (await res.json().catch(() => ({}))) as {
        error?: string;
        code?: string;
      } & Partial<CredentialsMeResponse>;

      if (!res.ok) {
        setSession(null);
        setSelectedDoc(null);
        setDenial({
          status: res.status,
          code: payload.code,
          message:
            payload.error ||
            'Authorization is required to enter the Credentials Room.',
        });
        return;
      }

      const data = payload as CredentialsMeResponse;
      setSession(data);
      if (data.documents.length > 0) {
        setSelectedDoc((prev) =>
          prev && data.documents.some((d) => d.key === prev.key)
            ? prev
            : data.documents[0],
        );
      } else {
        setSelectedDoc(null);
      }
    } catch {
      setDenial({
        status: 503,
        message: 'Unable to connect to the Credentials Room service.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  // Clear rendered pages and re-validate session upon invitation expiration or periodic check
  useEffect(() => {
    if (!session) return;

    const clearRenderedViewer = () => {
      activeBufferRef.current = null;
      if (canvasContainerRef.current) {
        canvasContainerRef.current.innerHTML = '';
      }
    };

    const expiresMs = Date.parse(session.invitation.expiresAt);
    const msUntilExpiry = Number.isFinite(expiresMs)
      ? Math.max(0, expiresMs - Date.now() + 250)
      : null;

    const expiryTimer =
      msUntilExpiry !== null
        ? window.setTimeout(() => {
            clearRenderedViewer();
            void loadSession();
          }, msUntilExpiry)
        : null;

    const pollInterval = window.setInterval(() => {
      void loadSession();
    }, 60_000);

    return () => {
      if (expiryTimer !== null) window.clearTimeout(expiryTimer);
      window.clearInterval(pollInterval);
    };
  }, [session, loadSession]);

  const renderBufferedDocument = useCallback(
    async (
      doc: AuthorizedDocument,
      bytes: ArrayBuffer,
      clientEmail: string,
      scaleFactor: number,
    ) => {
      const container = canvasContainerRef.current;
      if (!container) return;
      container.innerHTML = '';

      const watermarkText = buildWatermarkText(clientEmail);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (doc.contentType === 'image/jpeg') {
        setPageCount(1);
        const blob = new Blob([bytes], { type: 'image/jpeg' });
        const objectUrl = URL.createObjectURL(blob);

        try {
          const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new Image();
            image.onload = () => resolve(image);
            image.onerror = () =>
              reject(new Error('Unable to decode certificate image.'));
            image.src = objectUrl;
          });

          const maxBaseWidth = Math.min(860, img.naturalWidth);
          const displayWidth = Math.round(maxBaseWidth * scaleFactor);
          const displayHeight = Math.round(
            (img.naturalHeight / img.naturalWidth) * displayWidth,
          );

          const canvas = document.createElement('canvas');
          canvas.width = Math.round(displayWidth * dpr);
          canvas.height = Math.round(displayHeight * dpr);
          canvas.style.width = `${displayWidth}px`;
          canvas.style.height = `${displayHeight}px`;
          canvas.className =
            'mx-auto rounded-lg border border-border-subtle bg-white shadow-sm select-none';

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.scale(dpr, dpr);
            ctx.drawImage(img, 0, 0, displayWidth, displayHeight);
            drawCanvasWatermark(ctx, displayWidth, displayHeight, watermarkText);
          }

          container.appendChild(canvas);
        } finally {
          URL.revokeObjectURL(objectUrl);
        }
        return;
      }

      // PDF rendering via pdfjs-dist onto watermarked canvas pages
      const loadingTask = pdfjsLib.getDocument({
        data: bytes.slice(0),
      });
      const pdf = await loadingTask.promise;
      setPageCount(pdf.numPages);

      for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
        const page = await pdf.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.min(840, container.clientWidth || 760);
        const fitScale = (targetWidth / baseViewport.width) * scaleFactor;
        const viewport = page.getViewport({ scale: fitScale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width * dpr);
        canvas.height = Math.round(viewport.height * dpr);
        canvas.style.width = `${Math.round(viewport.width)}px`;
        canvas.style.height = `${Math.round(viewport.height)}px`;
        canvas.className =
          'mx-auto rounded-lg border border-border-subtle bg-white shadow-sm select-none';

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.scale(dpr, dpr);
          await page.render({
            canvasContext: ctx,
            viewport,
            canvas,
          }).promise;
          drawCanvasWatermark(
            ctx,
            viewport.width,
            viewport.height,
            watermarkText,
          );
        }

        container.appendChild(canvas);
      }
    },
    [],
  );

  // Fetch document bytes from authenticated Worker endpoint when selectedDoc changes
  useEffect(() => {
    if (!selectedDoc || !session) return;
    let cancelled = false;

    const loadDoc = async () => {
      setDocLoading(true);
      setDocError(null);
      setPageCount(0);
      activeBufferRef.current = null;
      if (canvasContainerRef.current) {
        canvasContainerRef.current.innerHTML = '';
      }

      try {
        const res = await fetch(
          `/api/credentials/documents/${encodeURIComponent(selectedDoc.key)}`,
          {
            credentials: 'same-origin',
            cache: 'no-store',
          },
        );

        if (!res.ok) {
          const errPayload = (await res.json().catch(() => ({}))) as {
            error?: string;
          };
          if (!cancelled) {
            setDocError(
              errPayload.error ||
                'You are not authorized to view this document.',
            );
          }
          return;
        }

        const bytes = await res.arrayBuffer();
        if (cancelled) return;

        activeBufferRef.current = {
          key: selectedDoc.key,
          contentType: selectedDoc.contentType,
          bytes,
        };

        await renderBufferedDocument(
          selectedDoc,
          bytes,
          session.client.email,
          zoom,
        );
      } catch {
        if (!cancelled) {
          setDocError('Unable to load and render the requested document.');
        }
      } finally {
        if (!cancelled) {
          setDocLoading(false);
        }
      }
    };

    void loadDoc();

    return () => {
      cancelled = true;
    };
  }, [selectedDoc, session, renderBufferedDocument]);

  // Re-render buffered document cleanly when zoom changes without re-fetching
  useEffect(() => {
    if (
      !selectedDoc ||
      !session ||
      !activeBufferRef.current ||
      activeBufferRef.current.key !== selectedDoc.key
    ) {
      return;
    }
    void renderBufferedDocument(
      selectedDoc,
      activeBufferRef.current.bytes,
      session.client.email,
      zoom,
    );
  }, [zoom, selectedDoc, session, renderBufferedDocument]);

  // Loading state
  if (loading) {
    return (
      <section className="bg-surface-light py-20 min-h-[75vh]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-border-subtle bg-white p-10 text-center shadow-xs">
            <RefreshCw
              className="mx-auto h-8 w-8 animate-spin text-emerald-600"
              aria-hidden="true"
            />
            <p className="mt-4 text-sm font-medium text-navy-950">
              Verifying your Cloudflare Access session and document
              permissions...
            </p>
          </div>
        </div>
      </section>
    );
  }

  // Denied / Expired / Revoked / Unauthenticated screens
  if (denial) {
    const isExpired = denial.code === 'INVITATION_EXPIRED';
    const isRevoked =
      denial.code === 'ACCESS_REVOKED' || denial.code === 'CLIENT_SUSPENDED';
    const isUnauth = denial.status === 401;

    const heading = isUnauth
      ? 'Client Authentication Required'
      : isExpired
        ? 'Invitation Expired'
        : isRevoked
          ? 'Access Revoked or Suspended'
          : 'Authorization Required';

    return (
      <section className="bg-surface-light py-20 min-h-[75vh]">
        <div className="mx-auto max-w-2xl px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-2 rounded-lg border border-border-subtle bg-white px-4 py-2 text-xs font-semibold text-navy-950 hover:border-emerald-500/50 transition-colors mb-6"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Public Website
          </button>

          <div className="rounded-2xl border border-border-subtle bg-white p-8 shadow-sm space-y-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-navy-950 text-emerald-400">
              {isExpired ? (
                <Clock className="h-6 w-6" aria-hidden="true" />
              ) : isRevoked ? (
                <ShieldOff className="h-6 w-6" aria-hidden="true" />
              ) : (
                <ShieldAlert className="h-6 w-6" aria-hidden="true" />
              )}
            </div>

            <h1 className="font-display text-2xl font-bold text-navy-950">
              {heading}
            </h1>
            <p className="text-sm text-slate-secondary leading-relaxed">
              {denial.message}
            </p>
            <p className="text-xs font-mono text-slate-500">
              HTTP {denial.status}
              {denial.code ? ` • ${denial.code}` : ''}
            </p>
          </div>
        </div>
      </section>
    );
  }

  if (!session) return null;

  return (
    <section className="bg-surface-light py-10 sm:py-14 min-h-[80vh] print:hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Welcome & Status Banner */}
        <div className="rounded-2xl bg-navy-950 text-white p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-mono font-medium text-emerald-400">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              AUTHORIZED CLIENT SESSION
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome, {session.client.name}
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm text-slate-300">
              <span>
                Verified identity:{' '}
                <span className="font-mono text-white">
                  {session.client.email}
                </span>
              </span>
              <span className="text-slate-500">&bull;</span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                Access expires: {formatDate(session.invitation.expiresAt)}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void loadSession()}
              className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 transition-colors"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh Access
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-xs font-semibold text-navy-950 hover:bg-emerald-600 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Public Website
            </button>
          </div>
        </div>

        {/* Main Workspace: Authorized Documents + Viewer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Authorized Document List */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="rounded-2xl border border-border-subtle bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-navy-950">
                  Authorized Documents
                </h2>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-700">
                  {session.documents.length}
                </span>
              </div>

              {session.documents.length === 0 ? (
                <p className="text-sm text-slate-secondary py-4">
                  No documents are currently authorized for your account.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {session.documents.map((doc) => {
                    const active = selectedDoc?.key === doc.key;
                    const Icon =
                      doc.contentType === 'application/pdf'
                        ? FileText
                        : ImageIcon;
                    return (
                      <button
                        key={doc.key}
                        type="button"
                        onClick={() => {
                          setZoom(1);
                          setSelectedDoc(doc);
                        }}
                        className={`w-full text-left rounded-xl border p-4 transition-colors ${
                          active
                            ? 'border-emerald-500 bg-emerald-50/60'
                            : 'border-border-subtle bg-surface-light/60 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${
                              active
                                ? 'bg-navy-950 text-emerald-400'
                                : 'bg-white border border-border-subtle text-navy-950'
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-navy-950">
                              {doc.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-secondary">
                              {doc.category} &bull; Expires{' '}
                              {formatDate(doc.expiresAt)}
                            </p>
                          </div>
                          <Eye
                            className={`h-4 w-4 shrink-0 mt-0.5 ${
                              active ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                            aria-hidden="true"
                          />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="rounded-lg border border-border-subtle bg-surface-light p-3 text-[11px] text-slate-secondary leading-relaxed flex items-start gap-2">
                <Lock
                  className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>
                  Documents are streamed privately and watermarked with your
                  verified identity.
                </span>
              </div>
            </div>
          </aside>

          {/* Right: Watermarked Document Viewer */}
          <div className="lg:col-span-8">
            <div
              className="rounded-2xl border border-border-subtle bg-white shadow-xs overflow-hidden"
              onContextMenu={(e) => e.preventDefault()}
            >
              {/* Viewer Toolbar (No Download / Print Buttons) */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-navy-950 px-5 py-3.5 text-white">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">
                    {selectedDoc?.title ?? 'Select a document'}
                  </p>
                  <p className="font-mono text-[11px] text-slate-300">
                    {pageCount > 0 ? `${pageCount} page(s) • ` : ''}
                    Watermarked for {session.client.email}
                  </p>
                </div>

                {selectedDoc && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))
                      }
                      aria-label="Zoom out"
                      className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:bg-white/10"
                    >
                      <ZoomOut className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <span className="font-mono text-xs text-slate-200 w-12 text-center">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setZoom((z) => Math.min(1.5, Number((z + 0.25).toFixed(2))))
                      }
                      aria-label="Zoom in"
                      className="rounded-lg border border-white/15 bg-white/5 p-1.5 text-slate-200 hover:bg-white/10"
                    >
                      <ZoomIn className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {/* Canvas Viewport */}
              <div className="bg-surface-light p-4 sm:p-6 min-h-[520px] max-h-[78vh] overflow-auto">
                {docLoading && (
                  <div className="flex flex-col items-center justify-center py-24 text-slate-secondary">
                    <RefreshCw
                      className="h-7 w-7 animate-spin text-emerald-600"
                      aria-hidden="true"
                    />
                    <p className="mt-3 text-xs font-medium">
                      Streaming and rendering protected document...
                    </p>
                  </div>
                )}

                {docError && (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center space-y-2">
                    <ShieldAlert
                      className="mx-auto h-7 w-7 text-red-600"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-semibold text-red-950">
                      Document Unavailable
                    </p>
                    <p className="text-xs text-red-800">{docError}</p>
                  </div>
                )}

                <div
                  ref={canvasContainerRef}
                  className="space-y-6"
                  aria-label="Protected document canvas viewer"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
