"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/TextLayer.css";
import "react-pdf/dist/Page/AnnotationLayer.css";
import { ChevronLeft, ChevronRight, Minus, Plus, Maximize, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

interface PdfViewerProps {
  url: string;
}

const ZOOM_STEPS = [0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.25, 1.5, 2];

export default function PdfViewer({ url }: PdfViewerProps) {
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [fitWidth, setFitWidth] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setContainerWidth(entry.contentRect.width);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const onLoadSuccess = useCallback(({ numPages }: { numPages: number }) => {
    setNumPages(numPages);
    setPageNumber(1);
  }, []);

  const goPrev = useCallback(() => {
    setPageNumber((p) => Math.max(1, p - 1));
  }, []);

  const goNext = useCallback(() => {
    setPageNumber((p) => Math.min(numPages ?? p, p + 1));
  }, [numPages]);

  const zoomIn = useCallback(() => {
    setZoom((z) => {
      const next = ZOOM_STEPS.find((s) => s > z + 0.01);
      return next ?? z;
    });
    setFitWidth(false);
  }, []);

  const zoomOut = useCallback(() => {
    setZoom((z) => {
      const prev = [...ZOOM_STEPS].reverse().find((s) => s < z - 0.01);
      return prev ?? z;
    });
    setFitWidth(false);
  }, []);

  const toggleFitWidth = useCallback(() => {
    setFitWidth((f) => !f);
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowLeft") { goPrev(); e.preventDefault(); }
      if (e.key === "ArrowRight") { goNext(); e.preventDefault(); }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  const zoomPercent = Math.round((fitWidth ? 0 : zoom) * 100);
  const effectiveZoom = fitWidth && containerWidth > 0
    ? containerWidth / 600
    : zoom;

  return (
    <div className="flex flex-col h-full overflow-hidden bg-nord-100/50">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-nord-50 border-b border-nord-200 shrink-0">
        {/* Page nav */}
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={goPrev} disabled={pageNumber <= 1}>
            <ChevronLeft size={16} />
          </Button>
          <span className="text-sm text-nord-400 tabular-nums min-w-[100px] text-center">
            Page {pageNumber} / {numPages ?? "—"}
          </span>
          <Button size="sm" variant="ghost" onClick={goNext} disabled={pageNumber >= (numPages ?? 1)}>
            <ChevronRight size={16} />
          </Button>
        </div>

        {/* Zoom controls */}
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost" onClick={zoomOut} disabled={zoom <= 0.5}>
            <Minus size={16} />
          </Button>
          <span className="text-sm text-nord-400 tabular-nums min-w-[40px] text-center">
            {zoomPercent}%
          </span>
          <Button size="sm" variant="ghost" onClick={zoomIn} disabled={zoom >= 2}>
            <Plus size={16} />
          </Button>
          <div className="w-px h-5 bg-nord-200 mx-1" />
          <Button
            size="sm"
            variant={fitWidth ? "default" : "ghost"}
            onClick={toggleFitWidth}
            title="Fit to width"
          >
            <Maximize size={16} />
          </Button>
        </div>
      </div>

      {/* PDF area */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="flex justify-center py-4 min-h-full">
          <Document
            file={url}
            onLoadSuccess={onLoadSuccess}
            loading={
              <div className="flex flex-col items-center gap-3 pt-16">
                <Loader2 size={28} className="animate-spin text-nord-accent" />
                <p className="text-sm text-nord-400">Loading PDF…</p>
              </div>
            }
            error={
              <div className="flex items-center justify-center pt-16">
                <p className="text-sm text-nord-red">Failed to load PDF</p>
              </div>
            }
          >
            <Page
              pageNumber={pageNumber}
              scale={effectiveZoom}
              renderTextLayer
              renderAnnotationLayer
              loading={
                <Skeleton className="w-[600px] h-[800px] rounded-lg" />
              }
              className="shadow-xl"
            />
          </Document>
        </div>
      </div>
    </div>
  );
}
