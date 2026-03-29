import { useState, useRef } from 'react';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../lib/api';
import { SiteCombobox } from '@/components/ui/SiteCombobox';
import {
  Wrench,
  Loader2,
  CheckCircle2,
  Paperclip,
  X,
  AlertTriangle,
  Clock,
  CalendarClock,
  Send,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const EQUIPMENT_AREAS = [
  'Distributeur de carburant',
  'Cuve / Réservoir',
  'Tuyauterie',
  'Installation électrique',
  'Jauge / Sonde',
  'Séparateur hydrocarbures',
  'Batiment / Auvent',
  'Signalisation / Éclairage',
  'Autre',
] as const;

const URGENCY_OPTIONS = [
  { value: 'urgente' as const, label: 'Urgente', icon: AlertTriangle, color: 'border-status-nok text-status-nok bg-status-nok/10', dot: 'bg-status-nok' },
  { value: 'sous_48h' as const, label: 'Sous 48h', icon: Clock, color: 'border-status-pending text-status-pending bg-status-pending/10', dot: 'bg-status-pending' },
  { value: 'planifiable' as const, label: 'Planifiable', icon: CalendarClock, color: 'border-white/20 text-white/60 bg-white/5', dot: 'bg-white/40' },
] as const;

type Urgency = typeof URGENCY_OPTIONS[number]['value'];

const ACCEPTED_TYPES = '.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx';
const MAX_FILES = 5;
const MAX_SIZE = 10 * 1024 * 1024; // 10 MB

export function InterventionRequestPage() {
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sites = user?.sites ?? [];
  const defaultSiteId = sites.length === 1 ? sites[0].id : '';

  const [siteId, setSiteId] = useState(defaultSiteId);
  const [urgency, setUrgency] = useState<Urgency | ''>('');
  const [equipmentArea, setEquipmentArea] = useState('');
  const [description, setDescription] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [preferredDate, setPreferredDate] = useState('');
  const [contactName, setContactName] = useState(user?.name ?? '');
  const [contactPhone, setContactPhone] = useState('');

  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isValid =
    siteId &&
    urgency &&
    equipmentArea &&
    description.length >= 20 &&
    contactName.trim().length > 0 &&
    contactPhone.trim().length >= 6;

  const handleAddFiles = (newFiles: FileList | null) => {
    if (!newFiles) return;
    const toAdd = Array.from(newFiles).filter((f) => {
      if (f.size > MAX_SIZE) return false;
      if (files.some((existing) => existing.name === f.name && existing.size === f.size)) return false;
      return true;
    });
    setFiles((prev) => [...prev, ...toAdd].slice(0, MAX_FILES));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid || sending) return;

    setSending(true);
    setError(null);

    const formData = new FormData();
    formData.append('siteId', siteId);
    formData.append('urgency', urgency);
    formData.append('equipmentArea', equipmentArea);
    formData.append('description', description);
    if (preferredDate) formData.append('preferredDate', preferredDate);
    formData.append('contactName', contactName);
    formData.append('contactPhone', contactPhone);
    for (const f of files) {
      formData.append('files', f);
    }

    try {
      await api.post('/interventions/request', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setSent(true);
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        .response?.data?.error?.message ?? "Erreur lors de l'envoi de la demande";
      setError(message);
    } finally {
      setSending(false);
    }
  };

  const handleReset = () => {
    setSiteId(defaultSiteId);
    setUrgency('');
    setEquipmentArea('');
    setDescription('');
    setFiles([]);
    setPreferredDate('');
    setContactName(user?.name ?? '');
    setContactPhone('');
    setSent(false);
    setError(null);
  };

  const today = new Date().toISOString().split('T')[0];

  // Success screen
  if (sent) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center">
        <div className="w-16 h-16 rounded-full bg-status-ok/10 flex items-center justify-center mx-auto mb-5">
          <CheckCircle2 className="w-8 h-8 text-status-ok" />
        </div>
        <h2 className="text-xl font-bold text-white mb-2">Demande envoyée</h2>
        <p className="text-sm text-white/50 mb-8 max-w-sm mx-auto">
          Votre demande d'intervention a été transmise aux services techniques. Vous recevrez un bon de travail en retour.
        </p>
        <button
          type="button"
          onClick={handleReset}
          className="px-5 py-2.5 rounded-xl bg-picoty-red text-white text-sm font-medium hover:bg-picoty-red/90 transition-colors"
        >
          Nouvelle demande
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
          <Wrench className="w-5 h-5 text-amber-400" />
        </div>
        <div>
          <h1 className="text-lg font-bold text-white">Demande d'intervention</h1>
          <p className="text-sm text-white/40">Signaler un problème aux services techniques</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="bg-status-nok/10 border border-status-nok/20 text-status-nok text-sm p-3 rounded-xl flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-status-nok shrink-0" />
            {error}
          </div>
        )}

        {/* Site */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-white/50">Site *</label>
          <SiteCombobox
            sites={sites}
            value={siteId}
            onChange={setSiteId}
            placeholder="Sélectionner le site concerné"
          />
        </div>

        {/* Urgency */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-white/50">Urgence *</label>
          <div className="grid grid-cols-3 gap-2">
            {URGENCY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setUrgency(opt.value)}
                className={cn(
                  'flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition-all',
                  urgency === opt.value
                    ? opt.color
                    : 'border-white/10 text-white/40 bg-transparent hover:border-white/20',
                )}
              >
                <opt.icon className="w-4 h-4" />
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Equipment area */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-white/50">Zone / Équipement *</label>
          <select
            value={equipmentArea}
            onChange={(e) => setEquipmentArea(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
          >
            <option value="">Sélectionner une zone</option>
            {EQUIPMENT_AREAS.map((area) => (
              <option key={area} value={area}>{area}</option>
            ))}
          </select>
        </div>

        {/* Description */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-white/50">Description du problème *</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Décrivez le problème observé, les symptomes, depuis quand..."
            rows={4}
            className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors resize-none"
          />
          {description.length > 0 && description.length < 20 && (
            <p className="text-[11px] text-status-pending">Minimum 20 caractères ({description.length}/20)</p>
          )}
        </div>

        {/* Files */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-white/50">Photos / Documents</label>
          <div className="space-y-2">
            {files.length > 0 && (
              <div className="space-y-1">
                {files.map((f, i) => (
                  <div key={`${f.name}-${f.size}`} className="flex items-center gap-2 px-3 py-2 bg-white/[0.03] border border-white/[0.06] rounded-lg text-sm">
                    <Paperclip className="w-3.5 h-3.5 text-white/30 shrink-0" />
                    <span className="text-white/70 truncate flex-1">{f.name}</span>
                    <span className="text-[11px] text-white/30 shrink-0">{(f.size / 1024 / 1024).toFixed(1)} Mo</span>
                    <button type="button" onClick={() => handleRemoveFile(i)} className="p-0.5 text-white/30 hover:text-status-nok transition-colors">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {files.length < MAX_FILES && (
              <label className="flex items-center justify-center gap-2 py-3 border border-dashed border-white/10 rounded-xl text-sm text-white/40 hover:border-white/20 hover:text-white/60 cursor-pointer transition-colors">
                <Paperclip className="w-4 h-4" />
                Ajouter des fichiers ({files.length}/{MAX_FILES})
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept={ACCEPTED_TYPES}
                  onChange={(e) => handleAddFiles(e.target.files)}
                  className="hidden"
                />
              </label>
            )}
            <p className="text-[11px] text-white/25">JPEG, PNG, PDF, Word — 10 Mo max par fichier</p>
          </div>
        </div>

        {/* Preferred date */}
        <div className="space-y-1.5">
          <label className="block text-xs font-medium text-white/50">Date souhaitée d'intervention</label>
          <input
            type="date"
            value={preferredDate}
            min={today}
            onChange={(e) => setPreferredDate(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
          />
        </div>

        {/* Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-white/50">Contact sur site *</label>
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Nom et prenom"
              className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-white/50">Téléphone *</label>
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="06 12 34 56 78"
              className="w-full px-3.5 py-2.5 bg-secondary border border-border rounded-xl text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-picoty-red/50 focus:ring-1 focus:ring-picoty-red/30 transition-colors"
            />
          </div>
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={!isValid || sending}
          className="w-full py-3 rounded-xl bg-picoty-red text-white text-sm font-semibold hover:bg-picoty-red-dark active:scale-[0.98] transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {sending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Send className="w-4 h-4" />
              Envoyer la demande
            </>
          )}
        </button>
      </form>
    </div>
  );
}
