import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCheck2,
  FileText,
  Maximize2,
  Sparkles,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function TeacherEvaluationWorkspacePage() {
  const [searchParams] = useSearchParams();
  const assignmentFilter = searchParams.get('assignmentId') || '';
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedId, setSelectedId] = useState(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [fullscreenOpen, setFullscreenOpen] = useState(false);

  const [awardedMarks, setAwardedMarks] = useState('');
  const [aiAction, setAiAction] = useState('MODIFIED');
  const [decision, setDecision] = useState('EVALUATED');
  const [feedback, setFeedback] = useState('');
  const [privateNotes, setPrivateNotes] = useState('');
  const [criterionScores, setCriterionScores] = useState([]);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-assignment-submissions', assignmentFilter],
    queryFn: () =>
      api.get(`/assignments/submissions${assignmentFilter ? `?assignmentId=${assignmentFilter}` : ''}`),
  });

  const submissions = data?.submissions || [];
  const active = submissions.find((s) => s.id === selectedId) || submissions[0];

  useEffect(() => {
    if (!active) return;
    setPageIdx(0);
    setZoom(1);
    const existingEval = active.teacherEvaluation;
    const ai = active.aiSuggestion;
    setAwardedMarks(existingEval?.awardedMarks ?? ai?.suggestedMarks ?? 0);
    setAiAction(existingEval?.aiAction || 'MODIFIED');
    setDecision(existingEval?.decision || 'EVALUATED');
    setFeedback(existingEval?.feedback ?? ai?.feedback ?? '');
    setPrivateNotes(existingEval?.privateNotes ?? '');
    setCriterionScores(
      existingEval?.criterionScores ||
        ai?.criterionScores ||
        []
    );
  }, [active?.id]);

  const evaluateMutation = useMutation({
    mutationFn: (isPublished) =>
      api.post(`/assignments/submissions/${active.id}/evaluate`, {
        awardedMarks: Number(awardedMarks),
        criterionScores,
        feedback,
        privateNotes,
        aiAction,
        decision,
        isPublished,
      }),
    onSuccess: (_res, isPublished) => {
      queryClient.invalidateQueries({ queryKey: ['teacher-assignment-submissions'] });
      toast({
        title: isPublished ? 'Final grade published to student' : 'Evaluation draft saved',
        type: 'success',
      });
    },
    onError: (err) => toast({ title: 'Evaluation failed', message: err.message, type: 'error' }),
  });

  const activeFile = active?.files?.[pageIdx];

  return (
    <AppShell>
      <div className="w-full space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Teacher Evaluation Workspace</h1>
          <p className="text-sm text-muted mt-1">
            Inspect original uploaded pages, review handwriting verification &amp; OCR extraction, consider advisory AI suggestions, and award independent final marks.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading submissions...</p>
        ) : submissions.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No assignment submissions yet"
            description="Student submissions will appear here once uploaded."
          />
        ) : (
          <div className="grid xl:grid-cols-12 gap-6 items-start">
            {/* Queue */}
            <div className="xl:col-span-3 space-y-2.5">
              {submissions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedId(s.id)}
                  className={`w-full text-left rounded-2xl border p-3.5 transition ${
                    active?.id === s.id
                      ? 'bg-mint/60 border-charcoal'
                      : 'bg-white border-charcoal/10 hover:bg-stone/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">{s.student.fullName}</span>
                    <Badge variant={s.status === 'PUBLISHED_RESULT' ? 'success' : 'lavender'}>
                      {s.status.replace(/_/g, ' ')}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted mt-1 truncate">{s.assignment.title}</p>
                  <div className="flex items-center justify-between text-[11px] text-muted mt-1.5">
                    <span>{s.files?.length || 0} page(s)</span>
                    <span>AI Sugg: {s.aiSuggestion?.suggestedMarks ?? '—'} / {s.assignment.maxMarks}</span>
                  </div>
                </button>
              ))}
            </div>

            {active && (
              <div className="xl:col-span-9 space-y-5">
                {/* Original Document Viewer + OCR/Handwriting */}
                <div className="grid lg:grid-cols-12 gap-5">
                  <Card className="lg:col-span-7">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-serif text-xl font-semibold">
                            Original Document ({active.files?.length || 0} page{active.files?.length === 1 ? '' : 's'})
                          </h2>
                          <p className="text-xs text-muted">
                            Submitted {formatDateTime(active.submittedAt)} {active.isLate && '• Late'}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} title="Zoom out">
                            <ZoomOut className="h-4 w-4" />
                          </Button>
                          <span className="text-xs font-mono w-10 text-center">{Math.round(zoom * 100)}%</span>
                          <Button size="sm" variant="ghost" onClick={() => setZoom((z) => Math.min(2.5, z + 0.25))} title="Zoom in">
                            <ZoomIn className="h-4 w-4" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setZoom(1)} title="Reset zoom">
                            <RotateCcw className="h-3.5 w-3.5" />
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setFullscreenOpen(true)} title="Full screen">
                            <Maximize2 className="h-4 w-4" />
                          </Button>
                          {activeFile && (
                            <a href={activeFile.fileUrl} download={activeFile.fileName} target="_blank" rel="noreferrer">
                              <Button size="sm" variant="outline" title="Download original">
                                <Download className="h-3.5 w-3.5" />
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>

                      {/* Page Canvas */}
                      <div className="rounded-2xl bg-stone/80 border border-charcoal/10 h-[380px] overflow-auto flex items-center justify-center p-3">
                        {activeFile ? (
                          activeFile.mimeType === 'application/pdf' ? (
                            <div className="text-center space-y-3">
                              <FileText className="h-12 w-12 mx-auto text-charcoal" />
                              <p className="text-sm font-medium">{activeFile.fileName}</p>
                              <a href={activeFile.fileUrl} target="_blank" rel="noreferrer">
                                <Button size="sm" variant="outline">Open PDF in New Tab</Button>
                              </a>
                            </div>
                          ) : (
                            <img
                              src={activeFile.fileUrl}
                              alt={activeFile.fileName}
                              style={{ transform: `scale(${zoom})`, transformOrigin: 'center center' }}
                              className="max-h-full max-w-full object-contain transition-transform"
                            />
                          )
                        ) : (
                          <p className="text-xs text-muted">No file attached</p>
                        )}
                      </div>

                      {/* Page Thumbnails */}
                      {active.files?.length > 1 && (
                        <div className="flex gap-2 overflow-x-auto pt-1">
                          {active.files.map((f, idx) => (
                            <button
                              key={f.id}
                              onClick={() => setPageIdx(idx)}
                              className={`shrink-0 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                                pageIdx === idx ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/15'
                              }`}
                            >
                              Page {f.pageNumber}
                            </button>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Extracted Content & Handwriting Verification */}
                  <Card className="lg:col-span-5">
                    <CardContent className="p-5 space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <h3 className="font-serif text-lg font-semibold">Handwriting Verification</h3>
                          <Badge variant={active.handwritingVerification?.classification === 'HANDWRITING_LIKELY' ? 'mint' : 'butter'}>
                            {active.handwritingVerification?.classification?.replace(/_/g, ' ') || 'UNVERIFIED'}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted leading-relaxed">
                          {active.handwritingVerification?.notes}
                        </p>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-charcoal/10">
                        <div className="flex items-center justify-between">
                          <h3 className="font-serif text-lg font-semibold">OCR Extracted Text</h3>
                          {active.ocrResult?.qualityScore !== null && (
                            <Badge variant="lavender">
                              Quality: {Math.round((active.ocrResult.qualityScore || 0) * 100)}%
                            </Badge>
                          )}
                        </div>
                        <div className="h-[230px] overflow-y-auto rounded-2xl bg-stone/70 p-3.5 text-xs leading-relaxed whitespace-pre-wrap">
                          {active.ocrResult?.extractedText || active.ocrResult?.errorMessage || 'No text extracted.'}
                        </div>
                        {active.ocrResult?.unreadableSections?.length > 0 && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 p-2.5 text-[11px] text-amber-900">
                            <strong>Unreadable / Warnings:</strong> {active.ocrResult.unreadableSections.join('; ')}
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Advisory AI Analysis + Independent Teacher Grading */}
                <div className="grid lg:grid-cols-12 gap-5">
                  <Card className="lg:col-span-5 bg-lavender/35">
                    <CardContent className="p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-lg font-semibold flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4" /> AI Advisory Suggestion
                        </h3>
                        {active.aiSuggestion?.isDemoMode && <Badge variant="butter">Demo Mode</Badge>}
                      </div>

                      <div className="rounded-2xl bg-white/80 p-3.5 flex items-center justify-between">
                        <span className="text-xs font-medium text-muted">AI Suggested Marks (Not Final)</span>
                        <span className="font-serif text-2xl font-semibold">
                          {active.aiSuggestion?.suggestedMarks ?? '—'} / {active.assignment.maxMarks}
                        </span>
                      </div>

                      {active.aiSuggestion?.feedback && (
                        <p className="text-xs text-charcoal/85 leading-relaxed">{active.aiSuggestion.feedback}</p>
                      )}

                      {active.aiSuggestion?.missingConcepts?.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[11px] font-semibold">Missing Concepts</p>
                          <div className="flex flex-wrap gap-1">
                            {active.aiSuggestion.missingConcepts.map((c) => (
                              <Badge key={c} variant="peach">{c}</Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {active.aiSuggestion?.limitations && (
                        <p className="text-[11px] text-muted flex items-start gap-1.5 pt-1">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                          {active.aiSuggestion.limitations}
                        </p>
                      )}
                    </CardContent>
                  </Card>

                  {/* Teacher Independent Grading Controls */}
                  <Card className="lg:col-span-7">
                    <CardContent className="p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-serif text-xl font-semibold">Teacher Final Evaluation</h3>
                        {active.teacherEvaluation?.isPublished && (
                          <Badge variant="success">Published: {active.teacherEvaluation.awardedMarks} / {active.assignment.maxMarks}</Badge>
                        )}
                      </div>

                      <div className="grid sm:grid-cols-3 gap-3">
                        <Input
                          label={`Teacher Awarded Marks (Max ${active.assignment.maxMarks})`}
                          type="number"
                          step="0.5"
                          min={0}
                          max={active.assignment.maxMarks}
                          value={awardedMarks}
                          onChange={(e) => setAwardedMarks(e.target.value)}
                        />
                        <Select label="AI Suggestion Action" value={aiAction} onChange={(e) => setAiAction(e.target.value)}>
                          <option value="ACCEPTED">Accepted AI Suggestion</option>
                          <option value="MODIFIED">Modified AI Suggestion</option>
                          <option value="IGNORED">Ignored AI Suggestion</option>
                        </Select>
                        <Select label="Decision" value={decision} onChange={(e) => setDecision(e.target.value)}>
                          <option value="EVALUATED">Evaluated</option>
                          <option value="RESUBMISSION_REQUESTED">Request Resubmission</option>
                          <option value="REJECTED">Reject</option>
                        </Select>
                      </div>

                      <Textarea
                        label="Student-Visible Feedback"
                        rows={3}
                        value={feedback}
                        onChange={(e) => setFeedback(e.target.value)}
                        placeholder="Write constructive feedback for the student..."
                      />

                      <Textarea
                        label="Private Teacher Notes (Never visible to student)"
                        rows={2}
                        value={privateNotes}
                        onChange={(e) => setPrivateNotes(e.target.value)}
                        placeholder="Internal grading notes..."
                      />

                      <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                        <Button
                          variant="outline"
                          disabled={evaluateMutation.isPending}
                          onClick={() => evaluateMutation.mutate(false)}
                        >
                          Save Draft Evaluation
                        </Button>
                        <Button
                          disabled={evaluateMutation.isPending}
                          onClick={() => evaluateMutation.mutate(true)}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {evaluateMutation.isPending ? 'Publishing...' : 'Publish Final Result'}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </div>
            )}
          </div>
        )}

        <Dialog open={fullscreenOpen} onClose={() => setFullscreenOpen(false)} title={activeFile?.fileName || 'Document Preview'} maxWidth="max-w-5xl">
          {activeFile && (
            <img src={activeFile.fileUrl} alt={activeFile.fileName} className="w-full max-h-[80vh] object-contain rounded-2xl bg-stone" />
          )}
        </Dialog>
      </div>
    </AppShell>
  );
}
