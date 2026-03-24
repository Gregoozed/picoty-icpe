import { useState, useEffect } from 'react';
import { FileText, Download, X, Loader2, AlertCircle } from 'lucide-react';

interface PdfViewerProps {
  /** Blob URL or fetch URL for the PDF */
  url: string;
  filename: string;
  /** If true, url is a fetch URL (needs auth token). If false, url is already a blob/object URL or API-managed. */
  fetchWithAuth?: boolean;
  onClose: () => void;
}

export function PdfViewer({ url, filename, fetchWithAuth, onClose }: PdfViewerProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let revoke: string | null = null;

    if (fetchWithAuth) {
      const token = localStorage.getItem('token');
      fetch(url, { headers: { Authorization: `Bearer ${token}` } })
        .then((res) => {
          if (!res.ok) throw new Error('Fetch failed');
          return res.blob();
        })
        .then((blob) => {
          const objectUrl = URL.createObjectURL(blob);
          revoke = objectUrl;
          setBlobUrl(objectUrl);
        })
        .catch(() => setError(true))
        .finally(() => setLoading(false));
    } else {
      setBlobUrl(url);
      setLoading(false);
    }

    return () => {
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [url, fetchWithAuth]);

  const handleDownload = () => {
    if (!blobUrl) return;
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = filename;
    a.click();
  };

  // Close on escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-black/60 backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-surface-card border-b border-[#2a2a2a] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <FileText className="w-5 h-5 text-picoty-red shrink-0" />
          <span className="text-sm font-medium text-picoty-gray-900 truncate">{filename}</span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            className="p-2 rounded-lg text-white/60 hover:bg-white/5 hover:text-white transition-colors"
            title="Télécharger"
          >
            <Download className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/60 hover:bg-white/5 hover:text-white transition-colors"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-3">
              <Loader2 className="animate-spin w-8 h-8 text-picoty-red mx-auto" />
              <p className="text-sm text-white/80">Chargement du document...</p>
            </div>
          </div>
        ) : error ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-center space-y-3 px-6">
              <AlertCircle className="w-12 h-12 text-white/40 mx-auto" strokeWidth={1.5} />
              <p className="text-sm text-white/80">Impossible de charger le document</p>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 bg-white text-[#111] rounded-full text-sm font-semibold hover:bg-white/90 transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        ) : (
          <iframe
            src={blobUrl + '#toolbar=1&navpanes=0'}
            className="w-full h-full border-0"
            title={filename}
          />
        )}
      </div>
    </div>
  );
}
