"use client";

import { useState } from "react";

interface PdfPreviewProps {
  blobUrl: string;
  className?: string;
}

export default function PdfPreview({ blobUrl, className = "" }: PdfPreviewProps) {
  const [loaded, setLoaded] = useState(false);

  // Append hash parameters to hide the browser's native PDF UI.
  // This makes it look like a clean canvas but renders instantly via the browser's highly optimized native engine.
  const viewerUrl = `${blobUrl}#toolbar=0&navpanes=0&scrollbar=0&view=FitH`;

  return (
    <div className={`relative overflow-hidden bg-gray-100 ${className}`} style={{ aspectRatio: "210/297", maxHeight: "70vh" }}>
      {!loaded && (
        <div className="absolute inset-0 flex items-center justify-center text-gray-400">
          <svg className="w-8 h-8 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        </div>
      )}
      <iframe
        src={viewerUrl}
        className={`w-full h-full transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
        title="PDF Preview"
        style={{ border: "none" }}
        onLoad={() => setLoaded(true)}
      />
    </div>
  );
}
