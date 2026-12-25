import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, CheckCircle2, AlertTriangle, FileText } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';

export function EvaluationDetailPage() {
  const { id } = useParams();

  const { data, isLoading, error } = useQuery({
    queryKey: ['submission', id],
    queryFn: () => api.get(`/evaluations/submissions/${id}`),
  });

  const sub = data?.submission;

  return (
    <AppShell>
      <div className="space-y-6">
        <Link to="/evaluations">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" /> Back to Evaluations
          </Button>
        </Link>

        {isLoading ? (
          <p className="text-sm text-muted">Loading evaluation details...</p>
        ) : error ? (
          <div className="rounded-3xl bg-peach p-6 text-sm">{error.message}</div>
        ) : (
          <>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="mint">{sub.assessment.subject.code}</Badge>
                  <Badge variant="lavender">{sub.status}</Badge>
                  {sub.isDemoMode && <Badge variant="butter">Demo Mode</Badge>}
                </div>
                <h1 className="font-serif text-3xl font-semibold">{sub.assessment.title}</h1>
                <p className="text-sm text-muted mt-1">
                  Q{sub.question.questionNumber}: {sub.question.prompt}
                </p>
              </div>
              <div className="rounded-2xl bg-white border border-charcoal/10 px-5 py-3 text-right shrink-0">
                <p className="text-xs text-muted">
                  {sub.teacherReview?.isPublished ? 'Approved Final Score' : 'AI Suggested Score (Pending Review)'}
                </p>
                <p className="font-serif text-3xl font-semibold">
                  {sub.teacherReview?.isPublished
                    ? sub.teacherReview.finalMarks
                    : sub.aiEvaluation?.suggestedMarks ?? '—'}{' '}
                  <span className="text-base text-muted font-sans">/ {sub.question.maxMarks}</span>
                </p>
              </div>
            </div>

            {/* Side-by-side Answer Image & Extracted Text */}
            <div className="grid lg:grid-cols-2 gap-6">
              <Card>
                <CardContent className="p-5 space-y-3">
                  <h2 className="font-serif text-lg font-semibold">Uploaded Answer Sheet</h2>
                  {sub.mimeType === 'application/pdf' ? (
                    <div className="rounded-2xl bg-stone p-8 text-center space-y-3">
                      <FileText className="h-10 w-10 mx-auto text-charcoal" />
                      <p className="text-sm font-medium">{sub.fileName}</p>
                      <a href={sub.fileUrl} target="_blank" rel="noreferrer">
                        <Button size="sm" variant="outline">Open PDF</Button>
                      </a>
                    </div>
                  ) : (
                    <img
                      src={sub.fileUrl}
                      alt={sub.fileName}
                      className="w-full max-h-[420px] object-contain rounded-2xl bg-stone border border-charcoal/10"
                    />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-semibold">OCR Extracted Text</h2>
                    {sub.ocrResult?.confidence && (
                      <Badge variant="mint">{Math.round(sub.ocrResult.confidence * 100)}% confidence</Badge>
                    )}
                  </div>
                  {sub.ocrResult?.errorMessage ? (
                    <div className="rounded-2xl bg-red-50 p-4 text-xs text-red-700">
                      {sub.ocrResult.errorMessage}
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-stone/70 p-4 text-sm leading-relaxed whitespace-pre-wrap min-h-[180px]">
                      {sub.ocrResult?.extractedText || 'No text extracted.'}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* AI Feedback & Concept Coverage */}
            {sub.aiEvaluation && (
              <Card>
                <CardContent className="p-6 space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-xl font-semibold">AI Evaluation Breakdown</h2>
                    <span className="text-xs text-muted">Provider: {sub.aiEvaluation.provider}</span>
                  </div>

                  {sub.aiEvaluation.errorMessage ? (
                    <div className="rounded-2xl bg-red-50 p-4 text-xs text-red-700">
                      {sub.aiEvaluation.errorMessage}
                    </div>
                  ) : (
                    <>
                      <div className="grid sm:grid-cols-2 gap-4">
                        <div className="rounded-2xl bg-mint/40 p-4 space-y-2">
                          <p className="text-xs font-semibold flex items-center gap-1.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-700" /> Covered Concepts
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {(sub.aiEvaluation.coveredConcepts || []).map((c) => (
                              <Badge key={c} variant="mint">{c}</Badge>
                            ))}
                            {!sub.aiEvaluation.coveredConcepts?.length && <span className="text-xs text-muted">None detected</span>}
                          </div>
                        </div>

                        <div className="rounded-2xl bg-peach/50 p-4 space-y-2">
                          <p className="text-xs font-semibold flex items-center gap-1.5">
                            <AlertTriangle className="h-4 w-4 text-amber-700" /> Missing Concepts
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {(sub.aiEvaluation.missingConcepts || []).map((c) => (
                              <Badge key={c} variant="peach">{c}</Badge>
                            ))}
                            {!sub.aiEvaluation.missingConcepts?.length && <span className="text-xs text-muted">All key concepts covered</span>}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-2xl bg-stone/60 p-4 space-y-1">
                        <p className="text-xs font-semibold">Constructive Feedback</p>
                        <p className="text-sm text-charcoal/85">{sub.aiEvaluation.feedback}</p>
                      </div>
                    </>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Teacher Final Review */}
            {sub.teacherReview && (
              <Card className="bg-mint/30 border-sage">
                <CardContent className="p-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-xl font-semibold">Faculty Review</h2>
                    <Badge variant="success">{sub.teacherReview.decision}</Badge>
                  </div>
                  <p className="text-sm">
                    <strong>Final Marks:</strong> {sub.teacherReview.finalMarks} / {sub.question.maxMarks}
                  </p>
                  {sub.teacherReview.comments && (
                    <p className="text-sm text-charcoal/85">
                      <strong>Comments:</strong> {sub.teacherReview.comments}
                    </p>
                  )}
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}
