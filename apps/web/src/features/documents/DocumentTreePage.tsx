import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, Trash2, Upload, Loader2, ChevronRight, ChevronLeft } from 'lucide-react';
import { Card } from '../../components/ui/CardLegacy';
import { DropZone } from '../../components/ui/DropZone';
import { DocumentTreeSkeleton } from '../../components/ui/PageSkeletons';
import { SiteCombobox } from '../../components/ui/SiteCombobox';
import { PdfViewer } from '../../components/ui/PdfViewer';
import { api } from '../../lib/api';
import { useAppContext } from '../../layouts/AppLayout';

interface FolderNode {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  slotsTotal: number;
  slotsFilled: number;
  children: FolderNode[];
}

interface SlotDocument {
  id: string;
  name: string;
  filename: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
}

interface SlotItem {
  id: string;
  name: string;
  slotType: string;
  orderIndex: number;
  documents: SlotDocument[];
}

interface SiteOption {
  id: string;
  name: string;
}

const SLOT_TYPE_LABELS: Record<string, string> = {
  generique: 'Générique',
  specifique: 'Spécifique',
  vp: 'VP',
  dhyca: 'Dhyca',
};

const SLOT_TYPE_COLORS: Record<string, string> = {
  generique: 'bg-white/10 text-white/60',
  specifique: 'bg-blue-500/15 text-blue-400',
  vp: 'bg-purple-500/15 text-purple-400',
  dhyca: 'bg-amber-500/15 text-amber-400',
};

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}

export function DocumentTreePage() {
  const { siteId: paramSiteId } = useParams();
  const location = useLocation();
  const cameFromSite = !!(paramSiteId && location.key !== 'default');
  const { isAdmin, userSites } = useAppContext();
  const queryClient = useQueryClient();
  const [selectedSiteId, setSelectedSiteId] = useState<string>(paramSiteId ?? '');
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [uploadingSlotId, setUploadingSlotId] = useState<string | null>(null);
  const [pdfPreview, setPdfPreview] = useState<{ url: string; filename: string } | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  // Track which rubriques are expanded (by folder id)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // Sites query (admin only)
  const { data: sitesData } = useQuery({
    queryKey: ['sites'],
    queryFn: () => api.get('/sites').then(r => r.data),
    enabled: isAdmin,
    staleTime: 10 * 60_000,
  });
  const sites: SiteOption[] = sitesData?.sites ?? [];

  // Auto-select first site
  useEffect(() => {
    if (selectedSiteId) return;
    if (isAdmin && sites.length > 0) setSelectedSiteId(sites[0].id);
    else if (!isAdmin && userSites.length > 0) setSelectedSiteId(userSites[0].id);
  }, [sites, isAdmin, userSites, selectedSiteId, setSelectedSiteId]);

  // Folder tree query
  const { data: treeData, isLoading: loading } = useQuery({
    queryKey: ['document-tree', selectedSiteId],
    queryFn: () => api.get(`/documents/tree/${selectedSiteId}`).then(r => r.data),
    enabled: !!selectedSiteId,
    staleTime: 2 * 60_000,
  });
  const folders: FolderNode[] = treeData?.folders ?? [];

  // Auto-expand on tree load
  useEffect(() => {
    if (!treeData) return;
    setSelectedFolderId(null);
    const autoExpand: Record<string, boolean> = {};
    for (const classeur of treeData.folders) {
      autoExpand[classeur.id] = true;
      for (const rubrique of classeur.children ?? []) {
        autoExpand[rubrique.id] = true;
      }
    }
    setExpanded(autoExpand);
  }, [treeData]);

  // Slots query
  const { data: slotsData, isLoading: loadingSlots } = useQuery({
    queryKey: ['document-slots', selectedFolderId],
    queryFn: () => api.get(`/documents/folder/${selectedFolderId}/slots`).then(r => r.data),
    enabled: !!selectedFolderId,
    staleTime: 2 * 60_000,
  });
  const slots: SlotItem[] = slotsData?.slots ?? [];
  const selectedFolderName = slotsData?.folder?.name ?? '';

  const handleUploadToSlot = async (slotId: string, file: File) => {
    setUploadingSlotId(slotId);
    const formData = new FormData();
    formData.append('file', file);
    try {
      await api.post(`/documents/slots/${slotId}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // Refresh slots and tree
      queryClient.invalidateQueries({ queryKey: ['document-slots', selectedFolderId] });
      queryClient.invalidateQueries({ queryKey: ['document-tree', selectedSiteId] });
    } catch {
      // handled by interceptor
    } finally {
      setUploadingSlotId(null);
    }
  };

  const handleDelete = async (docId: string) => {
    try {
      await api.delete(`/documents/${docId}`);
      // Refresh
      queryClient.invalidateQueries({ queryKey: ['document-slots', selectedFolderId] });
      queryClient.invalidateQueries({ queryKey: ['document-tree', selectedSiteId] });
    } catch {}
  };

  const handleViewOrDownload = (docId: string, filename: string, mimeType: string) => {
    if (mimeType === 'application/pdf') {
      api.get(`/documents/${docId}/download`, { responseType: 'blob' })
        .then(({ data }) => {
          const url = URL.createObjectURL(data);
          setPdfPreview({ url, filename });
        })
        .catch(() => {});
    } else {
      api.get(`/documents/${docId}/download`, { responseType: 'blob' })
        .then(({ data }) => {
          const url = URL.createObjectURL(data);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
        })
        .catch(() => {});
    }
  };

  const toggleExpanded = (folderId: string) => {
    setExpanded((prev) => ({ ...prev, [folderId]: !prev[folderId] }));
  };

  // Find a leaf folder (has slots but no children, or has children that are leaves)
  const isLeaf = (f: FolderNode) => f.children.length === 0;

  const selectFolder = (f: FolderNode) => {
    if (isLeaf(f)) {
      setSelectedFolderId(f.id);
    } else {
      toggleExpanded(f.id);
    }
  };

  const filledCount = slots.filter((s) => s.documents.length > 0).length;
  const firstEmptySlot = useMemo(() => slots.find((s) => s.documents.length === 0), [slots]);

  if (loading && folders.length === 0) {
    return <DocumentTreeSkeleton />;
  }

  return (
    <div className="space-y-4">
      {paramSiteId && cameFromSite && (
        <nav className="flex items-center gap-1.5 text-sm">
          <Link to="/sites" className="text-white/40 hover:text-white transition-colors">Sites</Link>
          <ChevronLeft className="w-3.5 h-3.5 text-white/20 rotate-180" />
          <Link to={`/sites/${paramSiteId}`} className="text-white/40 hover:text-white transition-colors truncate max-w-[200px]">
            {sites.find(s => s.id === paramSiteId)?.name ?? userSites.find(s => s.id === paramSiteId)?.name ?? 'Site'}
          </Link>
          <ChevronLeft className="w-3.5 h-3.5 text-white/20 rotate-180" />
          <span className="text-white">Classeur ICPE</span>
        </nav>
      )}
      <h1 className="text-2xl font-bold text-white">Classeur ICPE</h1>

      {/* Site selector (admin only, multiple sites) */}
      {isAdmin && sites.length > 1 && (
        <SiteCombobox
          sites={sites}
          value={selectedSiteId}
          onChange={setSelectedSiteId}
        />
      )}

      {/* Tree + Slots panels */}
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-4">
        {/* Folder tree */}
        <div className="sm:col-span-2">
          <Card className="p-0 overflow-hidden">
            <div className="max-h-[70vh] overflow-y-auto">
              {folders.map((classeur) => (
                <div key={classeur.id}>
                  {/* Classeur header */}
                  <button
                    type="button"
                    onClick={() => toggleExpanded(classeur.id)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-white/5 border-b border-white/10 text-left"
                  >
                    <span className="font-bold text-sm text-white uppercase tracking-wide">{classeur.name}</span>
                    <div className="flex items-center gap-2">
                      <ProgressBadge filled={classeur.slotsFilled} total={classeur.slotsTotal} />
                      <ChevronIcon open={expanded[classeur.id]} />
                    </div>
                  </button>

                  {expanded[classeur.id] && classeur.children.map((rubrique) => (
                    <div key={rubrique.id}>
                      {/* Rubrique header */}
                      <button
                        type="button"
                        onClick={() => toggleExpanded(rubrique.id)}
                        className="w-full flex items-center justify-between px-4 py-2.5 border-b border-white/10 text-left hover:bg-white/5 transition-colors"
                        style={{ paddingLeft: '12px' }}
                      >
                        <span className="font-semibold text-sm text-white">{rubrique.name}</span>
                        <div className="flex items-center gap-2">
                          <ProgressBadge filled={rubrique.slotsFilled} total={rubrique.slotsTotal} />
                          <ChevronIcon open={expanded[rubrique.id]} />
                        </div>
                      </button>

                      {expanded[rubrique.id] && rubrique.children.map((onglet) => (
                        <div key={onglet.id}>
                          {/* Onglet — leaf or has sous-parties */}
                          <button
                            type="button"
                            onClick={() => selectFolder(onglet)}
                            className={`w-full flex items-center justify-between py-2 border-b border-white/10 text-left transition-colors min-h-[44px] ${
                              selectedFolderId === onglet.id
                                ? 'bg-picoty-red/10 text-picoty-red'
                                : 'text-white hover:bg-white/5'
                            }`}
                            style={{ paddingLeft: '24px', paddingRight: '8px' }}
                          >
                            <span className="text-sm flex-1 pr-2 leading-snug">{onglet.name}</span>
                            <div className="flex items-center gap-2 shrink-0">
                              {onglet.slotsTotal > 0 && (
                                <ProgressBadge filled={onglet.slotsFilled} total={onglet.slotsTotal} small />
                              )}
                              {!isLeaf(onglet) && <ChevronIcon open={expanded[onglet.id]} />}
                            </div>
                          </button>

                          {/* Sous-parties */}
                          {expanded[onglet.id] && onglet.children.map((sp) => (
                            <button
                              key={sp.id}
                              type="button"
                              onClick={() => setSelectedFolderId(sp.id)}
                              className={`w-full flex items-center justify-between py-2 border-b border-white/10 text-left transition-colors min-h-[44px] ${
                                selectedFolderId === sp.id
                                  ? 'bg-picoty-red/10 text-picoty-red'
                                  : 'text-white/60 hover:bg-white/5'
                              }`}
                              style={{ paddingLeft: '36px', paddingRight: '8px' }}
                            >
                              <span className="text-sm flex-1 pr-2 leading-snug">{sp.name}</span>
                              {sp.slotsTotal > 0 && (
                                <ProgressBadge filled={sp.slotsFilled} total={sp.slotsTotal} small />
                              )}
                            </button>
                          ))}
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Slot panel */}
        <div className="sm:col-span-3">
          {selectedFolderId ? (
            <DropZone
              accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
              onFile={(file) => {
                if (firstEmptySlot) handleUploadToSlot(firstEmptySlot.id, file);
              }}
              disabled={!firstEmptySlot || !!uploadingSlotId}
              className="rounded-2xl"
            >
            <Card className="space-y-4">
              <h2 className="font-semibold text-white text-lg">{selectedFolderName}</h2>

              {loadingSlots ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin w-6 h-6 border-3 border-picoty-red border-t-transparent rounded-full" />
                </div>
              ) : slots.length === 0 ? (
                <p className="text-sm text-white/60 text-center py-8">Aucun emplacement dans ce dossier</p>
              ) : (
                <>
                  {/* Progress bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-white/60">{filledCount}/{slots.length} emplacements remplis</span>
                      <span className={`font-semibold ${filledCount === slots.length ? 'text-status-ok' : 'text-white/60'}`}>
                        {Math.round((filledCount / slots.length) * 100)}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-white/10 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${filledCount === slots.length ? 'bg-status-ok' : 'bg-picoty-red'}`}
                        style={{ width: `${(filledCount / slots.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Slots list */}
                  <div className="divide-y divide-white/10">
                    {slots.map((slot) => {
                      const isFilled = slot.documents.length > 0;
                      const doc = slot.documents[0];
                      const isUploading = uploadingSlotId === slot.id;

                      return (
                        <div key={slot.id} className="py-3 flex items-center gap-3">
                            {/* Status icon */}
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                              isFilled ? 'bg-status-ok/10' : 'bg-white/10'
                            }`}>
                              {isFilled ? (
                                <Check className="w-4 h-4 text-status-ok" strokeWidth={3} />
                              ) : (
                                <div className="w-3 h-3 rounded-full border-2 border-white/30" />
                              )}
                            </div>

                            {/* Slot info */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <p className={`text-sm truncate ${isFilled ? 'font-medium text-white' : 'text-white/60'}`}>
                                  {slot.name}
                                </p>
                                <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${SLOT_TYPE_COLORS[slot.slotType] ?? SLOT_TYPE_COLORS.generique}`}>
                                  {SLOT_TYPE_LABELS[slot.slotType] ?? slot.slotType}
                                </span>
                              </div>
                              {doc && (
                                <button
                                  type="button"
                                  onClick={() => handleViewOrDownload(doc.id, doc.filename, doc.mimeType)}
                                  className="text-xs text-picoty-red hover:underline mt-0.5 truncate block max-w-full"
                                >
                                  {doc.filename} ({formatSize(doc.fileSize)})
                                </button>
                              )}
                            </div>

                            {/* Actions */}
                            <div className="flex items-center gap-1 shrink-0">
                              {isFilled && isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDelete(doc!.id)}
                                  className="p-2 text-white/40 hover:text-status-nok transition-colors"
                                  title="Supprimer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                              <input
                                ref={(el) => { fileRefs.current[slot.id] = el; }}
                                type="file"
                                accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                                className="hidden"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleUploadToSlot(slot.id, file);
                                  e.target.value = '';
                                }}
                              />
                              <button
                                type="button"
                                onClick={() => fileRefs.current[slot.id]?.click()}
                                disabled={isUploading}
                                className={`p-2 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg ${
                                  isFilled
                                    ? 'text-white/40 hover:text-picoty-red'
                                    : 'text-picoty-red hover:bg-picoty-red/10'
                                }`}
                                title={isFilled ? 'Remplacer' : 'Ajouter'}
                              >
                                {isUploading ? (
                                  <Loader2 className="animate-spin w-4 h-4 text-picoty-red" />
                                ) : (
                                  <Upload className="w-5 h-5" />
                                )}
                              </button>
                            </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </Card>
            </DropZone>
          ) : (
            <Card>
              <p className="text-sm text-white/60 text-center py-8">
                Sélectionnez un onglet pour voir les emplacements
              </p>
            </Card>
          )}
        </div>
      </div>

      {/* PDF Viewer modal */}
      {pdfPreview && (
        <PdfViewer
          url={pdfPreview.url}
          filename={pdfPreview.filename}
          onClose={() => {
            URL.revokeObjectURL(pdfPreview.url);
            setPdfPreview(null);
          }}
        />
      )}
    </div>
  );
}

function ProgressBadge({ filled, total, small }: { filled: number; total: number; small?: boolean }) {
  if (total === 0) return null;
  const isComplete = filled === total;
  return (
    <span className={`${small ? 'text-[10px] px-1.5 py-0.5' : 'text-xs px-2 py-0.5'} rounded-full font-semibold ${
      isComplete ? 'bg-status-ok/10 text-status-ok' : 'bg-white/10 text-white/60'
    }`}>
      {filled}/{total}
    </span>
  );
}

function ChevronIcon({ open }: { open?: boolean }) {
  return (
    <ChevronRight className={`w-4 h-4 text-white/40 transition-transform shrink-0 ${open ? 'rotate-90' : ''}`} />
  );
}
