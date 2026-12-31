import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { AlertCircle, Download, ExternalLink, FileText, Loader2, ZoomIn, ZoomOut } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getDownloadUrl } from '../lib/api';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfCanvasViewerProps {
  url: string;
  fileName?: string;
  showToolbarActions?: boolean;
  className?: string;
}

interface PdfPageCanvasProps {
  pdfDoc: pdfjsLib.PDFDocumentProxy;
  pageNumber: number;
  containerWidth: number;
  zoom: number;
}

function PdfPageCanvas({ pdfDoc, pageNumber, containerWidth, zoom }: PdfPageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    let renderTask: pdfjsLib.RenderTask | null = null;

    const renderPage = async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        if (cancelled) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.max(260, (containerWidth - 32) * zoom);
        const cssScale = targetWidth / baseViewport.width;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const renderViewport = page.getViewport({ scale: cssScale * dpr });

        canvas.width = Math.floor(renderViewport.width);
        canvas.height = Math.floor(renderViewport.height);
        canvas.style.width = `${Math.floor(baseViewport.width * cssScale)}px`;
        canvas.style.height = `${Math.floor(baseViewport.height * cssScale)}px`;

        renderTask = page.render({
          canvas,
          canvasContext: ctx,
          viewport: renderViewport,
        });
        await renderTask.promise;
      } catch {
        // Ignore cancelled renders when zooming or unmounting
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, pageNumber, containerWidth, zoom]);

  return (
    <div className="shadow-xl shadow-black/15 dark:shadow-black/50 rounded-sm overflow-hidden bg-white mx-auto">
      <canvas ref={canvasRef} className="block" />
    </div>
  );
}

export function PdfCanvasViewer({
  url,
  fileName = 'document.pdf',
  showToolbarActions = false,
  className = '',
}: PdfCanvasViewerProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<pdfjsLib.PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [containerWidth, setContainerWidth] = useState(720);
  const [zoom, setZoom] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const updateWidth = () => {
      setContainerWidth(Math.max(280, el.clientWidth));
    };
    updateWidth();
    const ro = new ResizeObserver(updateWidth);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const loadPdf = async () => {
      setLoading(true);
      setError(null);
      setPdfDoc(null);
      setNumPages(0);

      try {
        // Strip PDF URL fragments like #view=FitH before fetching bytes
        const cleanUrl = url.split('#')[0];
        const response = await fetch(cleanUrl);
        if (!response.ok) {
          throw new Error(
            response.status === 404
              ? 'This PDF file was not found on this host. If viewing on GitHub Pages, make sure data/uploads is pushed/synced and redeployed.'
              : `Unable to load PDF (status ${response.status}).`
          );
        }
        const buffer = await response.arrayBuffer();
        if (cancelled) return;

        loadingTask = pdfjsLib.getDocument({ data: buffer });
        const doc = await loadingTask.promise;
        if (cancelled) return;

        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not render this PDF inline. Use Download or Open to view it directly.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
    };
  }, [url]);

  const cleanHref = url.split('#')[0];

  return (
    <div className={`flex flex-col h-full bg-slate-100 dark:bg-[#07090D] ${className}`}>
      {/* Minimal PDF toolbar */}
      <div className="px-4 py-2.5 border-b border-slate-900/10 dark:border-white/10 bg-white dark:bg-[#0C0F16] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0 font-mono text-[11px] text-slate-600 dark:text-[#9AA3B5]">
          <FileText className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
          <span className="truncate">{fileName}</span>
          {numPages > 0 && (
            <span className="shrink-0 text-slate-400 dark:text-[#6D768A]">
              · {numPages} {numPages === 1 ? 'page' : 'pages'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.6, Number((z - 0.15).toFixed(2))))}
            aria-label="Zoom out"
            className="w-7 h-7 rounded-md border border-slate-900/12 dark:border-white/12 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            className="px-2 h-7 rounded-md border border-slate-900/12 dark:border-white/12 font-mono text-[10px] text-slate-700 dark:text-slate-200 tabular-nums hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
            aria-label="Zoom in"
            className="w-7 h-7 rounded-md border border-slate-900/12 dark:border-white/12 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          {showToolbarActions && (
            <>
              <a
                href={getDownloadUrl(cleanHref, fileName)}
                download={fileName}
                className="ml-1 inline-flex items-center gap-1 px-2.5 h-7 rounded-md bg-[#2563EB] dark:bg-[#3B82F6] text-white font-mono text-[10px] uppercase tracking-wider hover:opacity-90"
              >
                <Download className="w-3 h-3" />
                <span className="hidden sm:inline">PDF</span>
              </a>
              <a
                href={cleanHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Open PDF in new tab"
                className="w-7 h-7 rounded-md border border-slate-900/12 dark:border-white/12 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </>
          )}
        </div>
      </div>

      {/* Scrollable canvas stage */}
      <div ref={scrollRef} className="flex-1 overflow-auto p-4 sm:p-5">
        {loading && (
          <div className="h-full min-h-[320px] flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-[#7D879C]">
            <Loader2 className="w-6 h-6 animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
            <p className="font-mono text-xs uppercase tracking-[0.16em]">Rendering PDF...</p>
          </div>
        )}

        {!loading && error && (
          <div className="h-full min-h-[320px] flex flex-col items-center justify-center text-center px-6 gap-4">
            <div className="w-12 h-12 rounded-full border border-red-500/30 bg-red-500/10 flex items-center justify-center">
              <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <div className="max-w-sm space-y-1.5">
              <p className="font-display text-base font-semibold text-[#090B10] dark:text-white">
                PDF Preview Unavailable
              </p>
              <p className="text-xs text-slate-600 dark:text-[#9AA3B5] leading-relaxed">{error}</p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <a
                href={getDownloadUrl(cleanHref, fileName)}
                download={fileName}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2563EB] dark:bg-[#3B82F6] text-white text-xs font-mono uppercase tracking-wider hover:opacity-90"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download PDF</span>
              </a>
              <a
                href={cleanHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-900/15 dark:border-white/15 text-xs font-mono uppercase tracking-wider text-slate-700 dark:text-slate-200 hover:border-[#2563EB]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open in Tab</span>
              </a>
            </div>
          </div>
        )}

        {!loading && !error && pdfDoc && (
          <div className="flex flex-col gap-5 items-center min-w-fit">
            {Array.from({ length: numPages }, (_, idx) => (
              <PdfPageCanvas
                key={idx + 1}
                pdfDoc={pdfDoc}
                pageNumber={idx + 1}
                containerWidth={containerWidth}
                zoom={zoom}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
