import { useState, useRef } from 'react';
import { Check, X, Eye, Loader2, ChevronLeft, Camera, Paperclip } from 'lucide-react';
import { Button } from '../../components/ui/ButtonLegacy';
import { DropZone } from '../../components/ui/DropZone';
import { DatePicker } from '@/components/ui/date-picker';
import { PdfViewer } from '../../components/ui/PdfViewer';
import { api } from '../../lib/api';

interface Question {
  id: string;
  label: string;
  expectedAnswer: string;
  orderIndex: number;
}

interface QuestionFormProps {
  testId: string;
  testName: string;
  siteName: string;
  questions: Question[];
  periodStart: string;
  periodEnd: string;
  frequency: string;
  procedure: string | null;
  onComplete: () => void;
  onClose: () => void;
}

type AnswerValue = 'conforme' | 'non_conforme' | null;

interface ResponseState {
  answer: AnswerValue;
  note: string;
  attachment: File | null;
}

export function QuestionForm({
  testId, testName, siteName, questions, periodStart, periodEnd, frequency, procedure, onComplete, onClose,
}: QuestionFormProps) {
  const sorted = [...questions].sort((a, b) => a.orderIndex - b.orderIndex);

  const [responses, setResponses] = useState<Record<string, ResponseState>>(
    () => Object.fromEntries(sorted.map((q) => [q.id, { answer: null, note: '', attachment: null }])),
  );
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]!);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [step, setStep] = useState<'questions' | 'summary'>('questions');
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const [pdfPreview, setPdfPreview] = useState<{ url: string; filename: string } | null>(null);

  const setAnswer = (qId: string, value: AnswerValue) => {
    setResponses((prev) => ({ ...prev, [qId]: { ...prev[qId]!, answer: value } }));
  };

  const setNote = (qId: string, value: string) => {
    setResponses((prev) => ({ ...prev, [qId]: { ...prev[qId]!, note: value } }));
  };

  const setAttachment = (qId: string, file: File | null) => {
    setResponses((prev) => ({ ...prev, [qId]: { ...prev[qId]!, attachment: file } }));
  };

  const allAnswered = sorted.every((q) => responses[q.id]?.answer !== null);
  const answeredCount = sorted.filter((q) => responses[q.id]?.answer !== null).length;
  const hasNonConform = sorted.some((q) => responses[q.id]?.answer === 'non_conforme');
  const [completedResult, setCompletedResult] = useState<{ isConform: boolean; documentUrl: string | null } | null>(null);

  const handleSubmit = async () => {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await api.post(`/tests/${testId}/complete`, {
        controlDate: new Date(date).toISOString(),
        responses: sorted.map((q) => ({
          questionId: q.id,
          answer: responses[q.id]!.answer === 'conforme' ? 'Conforme' : 'Non conforme',
          note: responses[q.id]!.note || undefined,
        })),
        comment: comment || undefined,
      });

      // Upload attachments
      const testResponses = res.data.test?.responses ?? [];
      for (const tr of testResponses) {
        const file = responses[tr.testQuestionId]?.attachment;
        if (file) {
          const formData = new FormData();
          formData.append('file', file);
          await api.post(`/tests/responses/${tr.id}/attachment`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
      }

      // Show success screen, then wait for PDF (async generation)
      const test = res.data.test;
      setCompletedResult({ isConform: test.isConform, documentUrl: test.documentUrl });

      // Poll for PDF URL if not yet available (generated async)
      if (!test.documentUrl) {
        for (let i = 0; i < 10; i++) {
          await new Promise((r) => setTimeout(r, 1000));
          try {
            const check = await api.get(`/tests/history?limit=1&status=${test.status}`);
            const found = check.data.tests?.find((t: any) => t.id === testId);
            if (found?.documentUrl) {
              setCompletedResult((prev) => prev ? { ...prev, documentUrl: found.documentUrl } : prev);
              break;
            }
          } catch { break; }
        }
      }
    } catch (err: unknown) {
      const message = (err as { response?: { data?: { error?: { message?: string } } } })
        .response?.data?.error?.message ?? 'Erreur lors de l\'enregistrement du test';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewPdf = (docUrl: string) => {
    const filename = docUrl.split('/').pop() ?? 'rapport.pdf';
    setPdfPreview({ url: docUrl, filename });
  };

  // ─── Success screen ──────────────────────────────────────────────
  if (completedResult) {
    return (
      <div className="fixed inset-0 z-50 bg-surface-base flex flex-col items-center justify-center px-6">
        <div className="max-w-sm w-full text-center space-y-6">
          {/* Icon */}
          <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center ${
            completedResult.isConform ? 'bg-status-ok/10' : 'bg-status-nok/10'
          }`}>
            {completedResult.isConform
              ? <Check className="w-10 h-10 text-status-ok" />
              : <X className="w-10 h-10 text-status-nok" />
            }
          </div>

          {/* Status */}
          <div>
            <h2 className="text-2xl font-bold text-white">Test enregistre</h2>
            <p className={`text-lg font-semibold mt-1 ${completedResult.isConform ? 'text-status-ok' : 'text-status-nok'}`}>
              {completedResult.isConform ? 'CONFORME' : 'NON CONFORME'}
            </p>
            <p className="text-sm text-white/60 mt-2">{testName} — {siteName}</p>
          </div>

          {/* PDF download */}
          {completedResult.documentUrl ? (
            <button
              type="button"
              onClick={() => handleViewPdf(completedResult.documentUrl!)}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 bg-picoty-red text-white rounded-xl font-semibold hover:bg-picoty-red/90 transition-colors"
            >
              <Eye className="w-5 h-5" />
              Voir le rapport PDF
            </button>
          ) : (
            <div className="flex items-center justify-center gap-2 text-sm text-white/60">
              <Loader2 className="animate-spin w-4 h-4 text-picoty-red" />
              Generation du rapport en cours...
            </div>
          )}

          {/* Close */}
          <button
            type="button"
            onClick={onComplete}
            className="w-full px-5 py-3 border border-[#2a2a2a] text-white rounded-xl font-semibold hover:bg-white/5 transition-colors"
          >
            Retour aux tests
          </button>
        </div>

        {/* PDF Viewer modal */}
        {pdfPreview && (
          <PdfViewer
            url={pdfPreview.url}
            filename={pdfPreview.filename}
            fetchWithAuth
            onClose={() => setPdfPreview(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-surface-base flex flex-col">
      {/* Header */}
      <header className="bg-surface-card border-b border-[#2a2a2a] px-4 py-3 flex items-center justify-between shrink-0">
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold text-white truncate">{testName}</h2>
          <p className="text-xs text-white/60">{siteName}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="p-2 text-white/60 hover:text-picoty-red transition-colors shrink-0 ml-3"
        >
          <X className="w-6 h-6" />
        </button>
      </header>

      {/* Progress stepper */}
      <div className="px-4 py-4 flex items-center justify-center gap-1 shrink-0">
        {sorted.map((q, i) => {
          const r = responses[q.id];
          const isAnswered = r?.answer !== null;
          const isNonConform = r?.answer === 'non_conforme';

          return (
            <div key={q.id} className="flex items-center">
              {i > 0 && (
                <div className={`w-6 sm:w-10 h-0.5 ${isAnswered ? 'bg-picoty-red' : 'bg-[#2a2a2a]'}`} />
              )}
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 shrink-0 ${
                isAnswered
                  ? isNonConform
                    ? 'bg-status-nok border-status-nok text-white'
                    : 'bg-picoty-red border-picoty-red text-white'
                  : 'bg-surface-card border-[#2a2a2a] text-white/60'
              }`}>
                {isAnswered ? (
                  isNonConform ? <X className="w-4 h-4" strokeWidth={3} /> : <Check className="w-4 h-4" strokeWidth={3} />
                ) : (
                  i + 1
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-24">
        {step === 'questions' ? (
          <div className="space-y-4 max-w-xl mx-auto">
            {/* Procedure banner */}
            {procedure && (
              <div className="bg-surface-elevated rounded-xl p-4 text-sm text-white/60 whitespace-pre-line border-l-4 border-picoty-red">
                {procedure}
              </div>
            )}

            {/* Question cards */}
            {sorted.map((q) => {
              const r = responses[q.id]!;
              const isNonConform = r.answer === 'non_conforme';

              return (
                <div
                  key={q.id}
                  className={`bg-surface-card rounded-[20px] border p-4 space-y-3 transition-colors ${
                    r.answer === 'conforme'
                      ? 'border-status-ok'
                      : isNonConform
                        ? 'border-status-nok'
                        : 'border-[#2a2a2a]'
                  }`}
                >
                  {/* Question label */}
                  <div>
                    <p className="font-semibold text-white leading-snug">{q.label}</p>
                    <p className="text-xs text-white/60 mt-1 italic">(Controle visuel)</p>
                  </div>

                  {/* Conforme / Non Conforme buttons */}
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setAnswer(q.id, 'conforme')}
                      className={`py-3 px-4 rounded-lg text-sm font-semibold border-2 transition-all min-h-[48px] ${
                        r.answer === 'conforme'
                          ? 'bg-status-ok border-status-ok text-white'
                          : 'bg-surface-card border-[#2a2a2a] text-white hover:border-status-ok hover:text-status-ok'
                      }`}
                    >
                      Conforme
                    </button>
                    <button
                      type="button"
                      onClick={() => setAnswer(q.id, 'non_conforme')}
                      className={`py-3 px-4 rounded-lg text-sm font-semibold border-2 transition-all min-h-[48px] ${
                        isNonConform
                          ? 'bg-status-nok border-status-nok text-white'
                          : 'bg-surface-card border-[#2a2a2a] text-white hover:border-status-nok hover:text-status-nok'
                      }`}
                    >
                      Non Conforme
                    </button>
                  </div>

                  {/* Non-conform details */}
                  {isNonConform && (
                    <div className="pt-2 border-t border-[#2a2a2a]">
                      <textarea
                        value={r.note}
                        onChange={(e) => setNote(q.id, e.target.value)}
                        rows={2}
                        placeholder="Décrivez la non-conformité..."
                        className="w-full px-3 py-2.5 rounded-lg border border-[#2a2a2a] bg-surface-elevated text-white focus:outline-none focus:ring-2 focus:ring-picoty-red/50 text-sm resize-none"
                      />
                    </div>
                  )}

                  {/* Attachment (always available) */}
                  {r.answer !== null && (
                    <div className="pt-2 border-t border-[#2a2a2a]">
                      <input
                        ref={(el) => { fileRefs.current[q.id] = el; }}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="hidden"
                        onChange={(e) => {
                          setAttachment(q.id, e.target.files?.[0] ?? null);
                          // Reset so the same file can be re-selected
                          e.target.value = '';
                        }}
                      />
                      <DropZone
                        accept="image/*"
                        onFile={(file) => setAttachment(q.id, file)}
                        className="rounded-lg"
                      >
                        {r.attachment ? (
                          <div className="relative rounded-lg overflow-hidden">
                            <img
                              src={URL.createObjectURL(r.attachment)}
                              alt="Pièce jointe"
                              className="w-full h-40 object-cover rounded-lg"
                            />
                            <button
                              type="button"
                              onClick={() => setAttachment(q.id, null)}
                              aria-label="Supprimer la pièce jointe"
                              className="absolute top-2 right-2 w-8 h-8 bg-black/50 rounded-full flex items-center justify-center text-white hover:bg-black/70 transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <p className="text-xs text-white/60 mt-1 truncate">{r.attachment.name}</p>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => fileRefs.current[q.id]?.click()}
                            className="flex items-center gap-2 text-sm text-white/60 hover:text-picoty-red transition-colors px-3 py-2.5 border border-dashed border-[#2a2a2a] rounded-lg w-full min-h-[44px]"
                          >
                            <Camera className="w-5 h-5 shrink-0" />
                            Ajouter une photo ou glisser-deposer
                          </button>
                        )}
                      </DropZone>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* Summary step */
          <div className="space-y-4 max-w-xl mx-auto">
            <h3 className="font-semibold text-lg text-white">Recapitulatif</h3>

            {/* Date */}
            <div>
              <label className="block text-sm font-medium text-white/60 mb-1">
                Date de contrôle
              </label>
              <DatePicker
                value={date}
                onChange={setDate}
                placeholder="Choisir la date"
                minDate={periodStart.split('T')[0]}
                maxDate={periodEnd.split('T')[0]}
              />
              <p className="text-xs text-white/40 mt-1.5">
                Période {frequency === 'weekly' ? 'hebdomadaire' : frequency === 'monthly' ? 'mensuelle' : frequency === 'annual' ? 'annuelle' : frequency} : {new Date(periodStart).toLocaleDateString('fr-FR')} — {new Date(periodEnd).toLocaleDateString('fr-FR')}
              </p>
            </div>

            {/* Answers summary */}
            <div className="space-y-2">
              {sorted.map((q) => {
                const r = responses[q.id]!;
                return (
                  <div key={q.id} className="flex items-center gap-3 p-3 bg-surface-elevated rounded-lg">
                    <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                      r.answer === 'conforme' ? 'bg-status-ok text-white' : 'bg-status-nok text-white'
                    }`}>
                      {r.answer === 'conforme' ? <Check className="w-3.5 h-3.5" strokeWidth={3} /> : <X className="w-3.5 h-3.5" strokeWidth={3} />}
                    </span>
                    <p className="text-sm text-white flex-1 min-w-0 truncate">{q.label}</p>
                    {r.attachment && (
                      <Paperclip className="w-4 h-4 text-white/60 shrink-0" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Overall status */}
            <div className={`text-center py-4 rounded-xl font-bold text-lg ${
              hasNonConform ? 'bg-status-nok-light text-status-nok' : 'bg-status-ok-light text-status-ok'
            }`}>
              {hasNonConform ? 'NON CONFORME' : 'CONFORME'}
            </div>

            {/* Comment */}
            <div>
              <label htmlFor={`comment-${testId}`} className="block text-sm font-medium text-white/60 mb-1">
                Commentaire (optionnel)
              </label>
              <textarea
                id={`comment-${testId}`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                placeholder="Observations, remarques..."
                className="w-full px-3 py-2.5 rounded-lg border border-[#2a2a2a] bg-surface-elevated text-white focus:outline-none focus:ring-2 focus:ring-picoty-red/50 text-base resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom action bar */}
      <div className="fixed bottom-0 inset-x-0 bg-surface-card/95 backdrop-blur-sm border-t border-[#2a2a2a] px-4 py-3 z-10 space-y-2">
        {submitError && (
          <div className="bg-status-nok/10 text-status-nok text-sm px-3 py-2 rounded-lg">{submitError}</div>
        )}
        <div className="flex items-center justify-between">
        <div className="text-sm text-white/60">
          {step === 'questions' ? (
            <>{answeredCount}/{sorted.length} repondu{answeredCount > 1 ? 's' : ''}</>
          ) : (
            <button
              type="button"
              onClick={() => setStep('questions')}
              className="text-picoty-red font-medium hover:underline flex items-center gap-1"
            >
              <ChevronLeft className="w-4 h-4" />
              Modifier
            </button>
          )}
        </div>

        {step === 'questions' ? (
          <Button
            size="lg"
            disabled={!allAnswered}
            onClick={() => setStep('summary')}
          >
            Suivant
          </Button>
        ) : (
          <Button
            size="lg"
            loading={submitting}
            onClick={handleSubmit}
          >
            Valider le test
          </Button>
        )}
        </div>
      </div>
    </div>
  );
}
