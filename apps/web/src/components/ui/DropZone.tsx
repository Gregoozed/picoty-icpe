import { useState, useRef, useCallback } from 'react';
import { Upload } from 'lucide-react';

interface DropZoneProps {
  accept?: string;
  onFile: (file: File) => void;
  children: React.ReactNode;
  /** Class applied to the wrapper */
  className?: string;
  /** Disable drop zone */
  disabled?: boolean;
}

/**
 * Wraps any content and adds drag-and-drop file upload capability.
 * Shows an overlay when a file is dragged over.
 */
export function DropZone({ accept, onFile, children, className = '', disabled }: DropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const dragCounter = useRef(0);

  const acceptTypes = accept
    ?.split(',')
    .map((t) => t.trim().toLowerCase())
    ?? [];

  const isFileAccepted = (file: File): boolean => {
    if (acceptTypes.length === 0) return true;
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    const mime = file.type.toLowerCase();
    return acceptTypes.some((t) =>
      t.startsWith('.') ? ext === t
        : t.endsWith('/*') ? mime.startsWith(t.replace('/*', '/'))
        : mime === t
    );
  };

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    dragCounter.current++;
    if (dragCounter.current === 1) setIsDragging(true);
  }, [disabled]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    if (dragCounter.current === 0) setIsDragging(false);
  }, []);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setIsDragging(false);
    if (disabled) return;

    const file = e.dataTransfer.files[0];
    if (file && isFileAccepted(file)) {
      onFile(file);
    }
  }, [disabled, onFile, acceptTypes]);

  return (
    <div
      className={`relative ${className}`}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {children}

      {/* Drag overlay */}
      {isDragging && (
        <div className="absolute inset-0 z-40 rounded-xl border-2 border-dashed border-picoty-red bg-picoty-red/10 backdrop-blur-[2px] flex flex-col items-center justify-center gap-2 pointer-events-none">
          <Upload className="w-8 h-8 text-picoty-red animate-bounce" />
          <p className="text-sm font-semibold text-picoty-red">Deposer le fichier ici</p>
        </div>
      )}
    </div>
  );
}
