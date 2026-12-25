import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileCheck2, Upload, Eye, AlertCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Select } from '../../components/ui/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function EvaluationHistoryPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedAssessmentId, setSelectedAssessmentId] = useState('');
  const [selectedQuestionId, setSelectedQuestionId] = useState('');
  const [file, setFile] = useState(null);

  const { data: assessmentsData } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => api.get('/evaluations/assessments'),
  });

  const { data: submissionsData, isLoading } = useQuery({
    queryKey: ['submissions'],
    queryFn: () => api.get('/evaluations/submissions'),
  });

  const assessments = assessmentsData?.assessments || [];
  const activeAssessment = assessments.find((a) => a.id === selectedAssessmentId) || assessments[0];
  const questions = activeAssessment?.questions || [];
  const activeQuestionId = selectedQuestionId || questions[0]?.id || '';

  const uploadMutation = useMutation({
    mutationFn: async () => {
      const formData = new FormData();
      formData.append('assessmentId', activeAssessment.id);
      formData.append('questionId', activeQuestionId);
      formData.append('file', file);
      return api.post('/evaluations/submissions', formData);
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['submissions'] });
      setFile(null);
      toast({
        title: 'Answer sheet processed',
        message: data.submission?.isDemoMode
          ? 'Evaluated in Demo Mode (pending teacher approval).'
          : 'OCR & AI suggestion complete (pending teacher approval).',
        type: 'success',
      });
    },
    onError: (err) => toast({ title: 'Upload failed', message: err.message, type: 'error' }),
  });

  const submissions = submissionsData?.submissions || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">AI Handwritten Answer Evaluation</h1>
          <p className="text-sm text-muted mt-1">
            Upload scanned handwritten answers (JPG, PNG, or PDF). AI provides rubric-based suggestions; final grades are approved by your teacher.
          </p>
        </div>

        {/* Upload Card */}
        <Card className="bg-lavender/30 border-charcoal/10">
          <CardContent className="p-6 space-y-4">
            <h2 className="font-serif text-xl font-semibold">Submit Handwritten Answer Sheet</h2>
            {assessments.length === 0 ? (
              <p className="text-sm text-muted">No descriptive assessments are currently open.</p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!file) {
                    toast({ title: 'Select a file first', type: 'error' });
                    return;
                  }
                  uploadMutation.mutate();
                }}
                className="grid sm:grid-cols-3 gap-4 items-end"
              >
                <Select
                  label="Assessment"
                  value={activeAssessment?.id || ''}
                  onChange={(e) => {
                    setSelectedAssessmentId(e.target.value);
                    setSelectedQuestionId('');
                  }}
                >
                  {assessments.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.subject.code}: {a.title}
                    </option>
                  ))}
                </Select>

                <Select
                  label="Question"
                  value={activeQuestionId}
                  onChange={(e) => setSelectedQuestionId(e.target.value)}
                >
                  {questions.map((q) => (
                    <option key={q.id} value={q.id}>
                      Q{q.questionNumber} ({q.maxMarks} marks) — {q.prompt.slice(0, 40)}...
                    </option>
                  ))}
                </Select>

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-charcoal/80">
                    Answer Sheet (JPG, PNG, PDF • Max 10MB)
                  </label>
                  <input
                    type="file"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="block w-full text-xs text-muted file:mr-3 file:rounded-xl file:border-0 file:bg-charcoal file:px-3 file:py-2 file:text-xs file:font-semibold file:text-ivory hover:file:bg-charcoal/90"
                  />
                </div>

                <div className="sm:col-span-3 flex items-center justify-between pt-2">
                  <p className="text-xs text-muted flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5" /> AI marks are advisory only until reviewed by faculty.
                  </p>
                  <Button type="submit" disabled={uploadMutation.isPending || !file}>
                    <Upload className="h-4 w-4" />
                    {uploadMutation.isPending ? 'Running OCR & AI...' : 'Upload & Evaluate'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Submissions History */}
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Submission &amp; Evaluation History</h2>
          {isLoading ? (
            <p className="text-sm text-muted">Loading submissions...</p>
          ) : submissions.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="No handwritten submissions yet"
              description="Upload your first scanned answer sheet above to see OCR extraction and AI feedback."
            />
          ) : (
            <div className="space-y-3">
              {submissions.map((sub) => (
                <Card key={sub.id}>
                  <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="mint">{sub.assessment.subject.code}</Badge>
                        <Badge variant={sub.status === 'PUBLISHED' ? 'success' : sub.status.includes('FAILED') ? 'danger' : 'lavender'}>
                          {sub.status}
                        </Badge>
                        {sub.isDemoMode && <Badge variant="butter">Demo Mode</Badge>}
                      </div>
                      <h3 className="font-semibold text-base">
                        {sub.assessment.title} — Q{sub.question.questionNumber}
                      </h3>
                      <p className="text-xs text-muted">
                        File: {sub.fileName} • Submitted {formatDateTime(sub.submittedAt)}
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        {sub.teacherReview?.isPublished ? (
                          <>
                            <p className="text-xs text-muted">Final Grade</p>
                            <p className="font-serif text-xl font-semibold">
                              {sub.teacherReview.finalMarks} / {sub.question.maxMarks}
                            </p>
                          </>
                        ) : (
                          <>
                            <p className="text-xs text-muted">AI Suggestion</p>
                            <p className="font-serif text-lg font-semibold text-muted">
                              {sub.aiEvaluation?.suggestedMarks ?? '—'} / {sub.question.maxMarks}
                            </p>
                          </>
                        )}
                      </div>
                      <Link to={`/evaluations/${sub.id}`}>
                        <Button variant="outline" size="sm">
                          <Eye className="h-4 w-4" /> Details
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
