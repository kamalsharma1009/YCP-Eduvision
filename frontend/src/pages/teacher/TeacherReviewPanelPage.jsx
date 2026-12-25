import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileCheck2, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';

export function TeacherReviewPanelPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [finalMarks, setFinalMarks] = useState('');
  const [comments, setComments] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['teacher-submissions'],
    queryFn: () => api.get('/evaluations/submissions'),
  });

  const submissions = data?.submissions || [];
  const active = submissions.find((s) => s.id === selectedId) || submissions[0];

  const reviewMutation = useMutation({
    mutationFn: () =>
      api.post(`/evaluations/submissions/${active.id}/review`, {
        decision,
        finalMarks: Number(finalMarks || active.aiEvaluation?.suggestedMarks || 0),
        comments,
        isPublished,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teacher-submissions'] });
      queryClient.invalidateQueries({ queryKey: ['teacher-dashboard'] });
      toast({ title: 'Review saved', message: isPublished ? 'Final marks published to student.' : 'Saved as draft.', type: 'success' });
    },
    onError: (err) => toast({ title: 'Review failed', message: err.message, type: 'error' }),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">AI Evaluation Review Panel</h1>
          <p className="text-sm text-muted mt-1">
            Inspect handwritten answer sheets, OCR text, and AI-suggested marks before approving and publishing final grades.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading submissions...</p>
        ) : submissions.length === 0 ? (
          <EmptyState icon={FileCheck2} title="No student submissions yet" description="Submissions will appear here once students upload answer sheets." />
        ) : (
          <div className="grid lg:grid-cols-12 gap-6">
            {/* Queue List */}
            <div className="lg:col-span-4 space-y-2.5">
              {submissions.map((s) => (
                <button
                  key={s.id}
                  onClick={() => {
                    setSelectedId(s.id);
                    setFinalMarks(s.teacherReview?.finalMarks ?? s.aiEvaluation?.suggestedMarks ?? '');
                    setComments(s.teacherReview?.comments ?? '');
                  }}
                  className={`w-full text-left rounded-2xl border p-4 transition ${
                    active?.id === s.id ? 'bg-mint/50 border-charcoal' : 'bg-white border-charcoal/10 hover:bg-stone/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{s.student.fullName}</span>
                    <Badge variant={s.status === 'PUBLISHED' ? 'success' : 'lavender'}>{s.status}</Badge>
                  </div>
                  <p className="text-xs text-muted mt-1">{s.assessment.title}</p>
                  <p className="text-xs font-medium mt-1">
                    AI Suggested: {s.aiEvaluation?.suggestedMarks ?? '—'} / {s.question.maxMarks}
                  </p>
                </button>
              ))}
            </div>

            {/* Active Review Workspace */}
            {active && (
              <div className="lg:col-span-8 space-y-5">
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="font-serif text-xl font-semibold">{active.student.fullName}</h2>
                        <p className="text-xs text-muted">{active.assessment.title} — Q{active.question.questionNumber}</p>
                      </div>
                      {active.isDemoMode && <Badge variant="butter">Demo Mode AI</Badge>}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-semibold mb-2">Handwritten Sheet</p>
                        <img
                          src={active.fileUrl}
                          alt={active.fileName}
                          className="w-full h-56 object-contain rounded-2xl bg-stone border border-charcoal/10"
                        />
                      </div>
                      <div>
                        <p className="text-xs font-semibold mb-2">OCR Extracted Text</p>
                        <div className="h-56 overflow-y-auto rounded-2xl bg-stone/70 p-3.5 text-xs leading-relaxed">
                          {active.ocrResult?.extractedText || active.ocrResult?.errorMessage || 'No text'}
                        </div>
                      </div>
                    </div>

                    {active.aiEvaluation && (
                      <div className="rounded-2xl bg-lavender/40 p-4 space-y-1.5 text-xs">
                        <p className="font-semibold">
                          AI Suggestion: {active.aiEvaluation.suggestedMarks} / {active.question.maxMarks} ({active.aiEvaluation.conceptCoverage}% concept coverage)
                        </p>
                        <p className="text-charcoal/85">{active.aiEvaluation.feedback}</p>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        reviewMutation.mutate();
                      }}
                      className="space-y-4 pt-2 border-t border-charcoal/10"
                    >
                      <div className="grid sm:grid-cols-2 gap-4">
                        <Select label="Decision" value={decision} onChange={(e) => setDecision(e.target.value)}>
                          <option value="APPROVED">Approve AI Suggestion</option>
                          <option value="MODIFIED">Modify Marks</option>
                          <option value="REJECTED">Reject &amp; Override</option>
                        </Select>
                        <Input
                          label={`Final Marks (Max ${active.question.maxMarks})`}
                          type="number"
                          step="0.5"
                          min={0}
                          max={active.question.maxMarks}
                          required
                          value={finalMarks !== '' ? finalMarks : active.aiEvaluation?.suggestedMarks ?? 0}
                          onChange={(e) => setFinalMarks(e.target.value)}
                        />
                      </div>
                      <Textarea
                        label="Faculty Comments"
                        rows={2}
                        value={comments}
                        onChange={(e) => setComments(e.target.value)}
                        placeholder="Constructive feedback for the student..."
                      />
                      <div className="flex items-center justify-between">
                        <label className="flex items-center gap-2 text-xs font-medium">
                          <input
                            type="checkbox"
                            checked={isPublished}
                            onChange={(e) => setIsPublished(e.target.checked)}
                          />
                          Publish final grade to student immediately
                        </label>
                        <Button type="submit" disabled={reviewMutation.isPending}>
                          <CheckCircle2 className="h-4 w-4" />
                          {reviewMutation.isPending ? 'Saving...' : 'Save Review'}
                        </Button>
                      </div>
                    </form>
                  </CardContent>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
