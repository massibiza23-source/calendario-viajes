import React, {useEffect, useMemo, useRef, useState} from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Printer,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {DayEntry, Trip} from '../types/calendar';
import {buildTravelAgencyPdf} from '../utils/pdfExport';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfPreviewModalProps {
  isOpen: boolean;
  initialTripId: string | null;
  days: Record<string, DayEntry>;
  trips: Trip[];
  peopleCount: number;
  budget: number;
  brlPerEur?: number;
  showBrl?: boolean;
  onClose: () => void;
}

export const PdfPreviewModal: React.FC<PdfPreviewModalProps> = ({
  isOpen,
  initialTripId,
  days,
  trips,
  peopleCount,
  budget,
  brlPerEur,
  showBrl,
  onClose,
}) => {
  const [selectedScope, setSelectedScope] = useState<string>(initialTripId ?? 'all');
  const [zoom, setZoom] = useState<number>(1);
  const [numPages, setNumPages] = useState<number>(1);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isRendering, setIsRendering] = useState<boolean>(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [containerWidth, setContainerWidth] = useState<number>(760);

  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const canvasRefs = useRef<Array<HTMLCanvasElement | null>>([]);
  const pageWrapperRefs = useRef<Array<HTMLDivElement | null>>([]);

  const sortedTrips = useMemo(
    () => [...trips].sort((a, b) => a.startDate.localeCompare(b.startDate)),
    [trips],
  );

  useEffect(() => {
    if (isOpen) {
      setSelectedScope(initialTripId ?? 'all');
      setCurrentPage(1);
      setZoom(1);
    }
  }, [isOpen, initialTripId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const measure = () => {
      if (scrollAreaRef.current) {
        setContainerWidth(Math.max(280, scrollAreaRef.current.clientWidth - 32));
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [isOpen]);

  const activeTrip = useMemo(
    () => sortedTrips.find((t) => t.id === selectedScope) ?? null,
    [sortedTrips, selectedScope],
  );

  const builtPdf = useMemo(() => {
    if (!isOpen) return null;
    return buildTravelAgencyPdf({
      days,
      trips,
      activeTrip,
      peopleCount,
      budget,
      brlPerEur,
      showBrl,
    });
  }, [isOpen, days, trips, activeTrip, peopleCount, budget, brlPerEur, showBrl]);

  useEffect(() => {
    if (!isOpen || !builtPdf) return;

    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;
    let pdfDoc: pdfjsLib.PDFDocumentProxy | null = null;

    const renderAllPages = async () => {
      setIsRendering(true);
      setRenderError(null);

      try {
        loadingTask = pdfjsLib.getDocument({data: builtPdf.bytes.slice()});
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const total = pdfDoc.numPages;
        setNumPages(total);
        setCurrentPage((prev) => Math.min(Math.max(1, prev), total));

        // Wait a frame so React mounts all page canvas nodes
        await new Promise((resolve) => window.requestAnimationFrame(resolve));
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const maxDisplayWidth = Math.min(containerWidth, 780);

        for (let pageNum = 1; pageNum <= total; pageNum++) {
          if (cancelled || !pdfDoc) break;
          const page = await pdfDoc.getPage(pageNum);
          if (cancelled) break;

          const baseViewport = page.getViewport({scale: 1});
          const fitScale = maxDisplayWidth / baseViewport.width;
          const finalScale = Math.max(0.4, fitScale * zoom);
          const viewport = page.getViewport({scale: finalScale});

          const canvas = canvasRefs.current[pageNum - 1];
          if (!canvas) continue;

          const ctx = canvas.getContext('2d');
          if (!ctx) continue;

          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, viewport.width, viewport.height);

          await page.render({
            canvasContext: ctx,
            canvas,
            viewport,
          }).promise;
        }
      } catch {
        if (!cancelled) {
          setRenderError('No se pudo renderizar la vista previa en este navegador.');
        }
      } finally {
        if (!cancelled) {
          setIsRendering(false);
        }
      }
    };

    void renderAllPages();

    return () => {
      cancelled = true;
      if (loadingTask) {
        void loadingTask.destroy();
      }
      if (pdfDoc) {
        void pdfDoc.cleanup();
      }
    };
  }, [isOpen, builtPdf, zoom, containerWidth]);

  if (!isOpen || !builtPdf) return null;

  const scrollToPage = (targetPage: number) => {
    const safePage = Math.min(Math.max(1, targetPage), numPages);
    setCurrentPage(safePage);
    pageWrapperRefs.current[safePage - 1]?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const handleScroll = () => {
    const container = scrollAreaRef.current;
    if (!container) return;
    const containerTop = container.getBoundingClientRect().top;
    let closestPage = 1;
    let minDistance = Number.POSITIVE_INFINITY;

    for (let i = 0; i < numPages; i++) {
      const el = pageWrapperRefs.current[i];
      if (!el) continue;
      const dist = Math.abs(el.getBoundingClientRect().top - containerTop - 24);
      if (dist < minDistance) {
        minDistance = dist;
        closestPage = i + 1;
      }
    }
    setCurrentPage(closestPage);
  };

  const handleDownload = () => {
    builtPdf.doc.save(builtPdf.filename);
  };

  const handlePrint = () => {
    const blob = new Blob([builtPdf.bytes.slice()], {type: 'application/pdf'});
    const url = URL.createObjectURL(blob);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.src = url;
    document.body.appendChild(iframe);

    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // Fallback to direct download if browser blocks iframe print
        builtPdf.doc.save(builtPdf.filename);
      }
      window.setTimeout(() => {
        URL.revokeObjectURL(url);
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 60000);
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-0 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full flex-col overflow-hidden bg-stone-200 shadow-2xl sm:max-h-[94vh] sm:max-w-5xl sm:rounded-2xl sm:border sm:border-stone-300 dark:bg-zinc-950 dark:sm:border-zinc-800"
      >
        {/* Top Viewer Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-stone-300 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex min-w-0 items-center gap-2.5">
            <FileText className="h-5 w-5 shrink-0 text-blue-700 dark:text-blue-400" />
            <div className="min-w-0">
              <h2
                id="pdf-viewer-title"
                className="truncate font-display text-base font-semibold text-stone-900 sm:text-lg dark:text-zinc-100"
              >
                Visor PDF · Dossier de viaje
              </h2>
              <p className="truncate text-[11px] text-stone-500 dark:text-zinc-400">
                {builtPdf.filename} · {numPages} {numPages === 1 ? 'página' : 'páginas'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {sortedTrips.length > 0 && (
              <select
                value={selectedScope}
                onChange={(e) => {
                  setSelectedScope(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Seleccionar alcance del PDF"
                className="min-h-[38px] max-w-[200px] rounded-xl border border-stone-300 bg-stone-50 px-2.5 py-1.5 text-xs font-medium text-stone-800 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="all">Todo el calendario</option>
                {sortedTrips.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={handlePrint}
              className="hidden min-h-[38px] items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 transition-colors hover:bg-stone-50 sm:inline-flex dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 whitespace-nowrap"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir</span>
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Descargar PDF</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar visor PDF"
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-stone-300 bg-white text-stone-700 hover:bg-stone-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Secondary Zoom & Page Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-300 bg-stone-100 px-4 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900/70">
          {/* Page Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => scrollToPage(currentPage - 1)}
              aria-label="Página anterior"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="font-mono-num px-1.5 font-medium text-stone-700 dark:text-zinc-300">
              Pág. {currentPage} / {numPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= numPages}
              onClick={() => scrollToPage(currentPage + 1)}
              aria-label="Página siguiente"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Zoom Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={zoom <= 0.6}
              onClick={() => setZoom((z) => Math.max(0.6, Math.round((z - 0.15) * 100) / 100))}
              aria-label="Alejar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <span className="font-mono-num min-w-[44px] text-center font-semibold text-stone-800 dark:text-zinc-200">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              disabled={zoom >= 2.0}
              onClick={() => setZoom((z) => Math.min(2.0, Math.round((z + 0.15) * 100) / 100))}
              aria-label="Acercar"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-700 hover:bg-stone-50 disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            {zoom !== 1 && (
              <button
                type="button"
                onClick={() => setZoom(1)}
                aria-label="Ajustar al ancho"
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-stone-300 bg-white px-2 font-medium text-stone-700 hover:bg-stone-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
              >
                <RotateCcw className="h-3 w-3" />
                <span className="hidden sm:inline">Ajustar</span>
              </button>
            )}
          </div>
        </div>

        {/* Scrollable PDF Pages Area */}
        <div
          ref={scrollAreaRef}
          onScroll={handleScroll}
          className="flex-1 overflow-auto bg-stone-300/80 p-4 sm:p-6 dark:bg-zinc-950"
        >
          {renderError ? (
            <div className="mx-auto my-12 max-w-md rounded-2xl border border-stone-300 bg-white p-6 text-center shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm font-medium text-stone-800 dark:text-zinc-200">{renderError}</p>
              <button
                type="button"
                onClick={handleDownload}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
              >
                <Download className="h-4 w-4" />
                <span>Descargar archivo PDF</span>
              </button>
            </div>
          ) : (
            <div className="mx-auto flex flex-col items-center gap-5">
              {isRendering && (
                <p className="text-xs font-medium text-stone-600 dark:text-zinc-400">
                  Preparando páginas del dossier...
                </p>
              )}
              {Array.from({length: numPages}).map((_, idx) => (
                <div
                  key={`pdf-page-${idx + 1}`}
                  ref={(el) => {
                    pageWrapperRefs.current[idx] = el;
                  }}
                  className="overflow-hidden rounded-sm bg-white shadow-lg ring-1 ring-black/10"
                >
                  <canvas
                    ref={(el) => {
                      canvasRefs.current[idx] = el;
                    }}
                    className="block"
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
