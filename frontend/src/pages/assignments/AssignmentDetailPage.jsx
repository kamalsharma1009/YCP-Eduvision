import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  Trash2,
  UploadCloud,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function AssignmentDetailPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [files, setFiles] = useState([]);
  const [dragActive, setDragActive] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['assignment', id],
    queryFn: () => api.get(`/assignments/${id}`),
  });

  const assignment = data?.assignment;
  const latestSubmission = assignment?.submissions?.[0];

  const handleAddFiles = (incoming) => {
    const allowed = ['application/pdf', 'image/jpeg', 'image/png'];
    const valid = [];
    for (const f of Array.from(incoming || [])) {
      if (!allowed.includes(f.type)) {
        toast({ title: 'Unsupported file', message: `${f.name} is not PDF, JPG, or PNG.`, type: 'error' });
        continue;
      }
      if (f.size > 10 * 1024 * 1024) {
        toast({ title: 'File too large', message: `${f.name} exceeds 10 MB limit.`, type: 'error' });
        continue;
      }
      valid.push({ file: f, previewUrl: f.type.startsWith('image/') ? URL.createObjectURL(f) : null });
    }
    setFiles((prev) => [...prev, ...valid].slice(0, 10));
  };

  const removeFile = (idx) => {
    setFiles((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const submitMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      for (const item of files) {
        fd.append('files', item.file);
      }
      return api.post(`/assignments/${id}/submit`, fd);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment', id] });
      queryClient.invalidateQueries({ queryKey: ['student-assignments'] });
      setFiles([]);
      toast({
        title: 'Assignment submitted',
        message: 'Pages processed and sent to your teacher for evaluation.',
        type: 'success',
      });
    },
    onError: (err) => toast({ title: 'Submission failed', message: err.message, type: 'error' }),
  });

  const canSubmit =
    !latestSubmission ||
    latestSubmission.status === 'RESUBMISSION_REQUESTED' ||
    !latestSubmission.teacherEvaluation?.isPublished;

  return (
    <AppShell>
      <div className="w-full space-y-6">
        <Link to="/assignments">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" /> Back to Assignments
          </Button>
        </Link>

        {isLoading ? (
          <p className="text-sm text-muted">Loading assignment...</p>
        ) : error ? (
          <div className="rounded-3xl bg-peach p-6 text-sm">{error.message}</div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            {/* Left: Instructions & Rubric */}
            <div className="lg:col-span-7 space-y-5">
              <Card>
                <CardContent className="p-6 space-y-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="mint">{assignment.subject?.code}</Badge>
                    <Badge variant="lavender">Max Marks: {assignment.maxMarks}</Badge>
                    <span className="text-xs text-muted flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" /> Due {formatDateTime(assignment.dueDate)}
                    </span>
                  </div>

                  <div>
                    <h1 className="font-serif text-3xl font-semibold">{assignment.title}</h1>
                    <p className="text-xs text-muted mt-1">
                      Instructor: {assignment.teacherProfile?.user?.fullName} • Format: {assignment.submissionFormat}
                    </p>
                  </div>

                  <div className="rounded-2xl bg-stone/60 p-4 space-y-1.5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">Instructions</p>
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{assignment.instructions}</p>
                  </div>

                  {assignment.expectedOutcomes?.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Expected Learning Outcomes</p>
                      <div className="flex flex-wrap gap-1.5">
                        {assignment.expectedOutcomes.map((o) => (
                          <Badge key={o} variant="mint">{o}</Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {assignment.rubricCriteria?.length > 0 && (
                    <div className="space-y-2 pt-2 border-t border-charcoal/10">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted">Grading Rubric</p>
                      <div className="space-y-2">
                        {assignment.rubricCriteria.map((r) => (
                          <div key={r.id} className="rounded-2xl bg-ivory border border-charcoal/10 px-4 py-2.5 flex items-center justify-between text-xs">
                            <div>
                              <p className="font-semibold">{r.criterion}</p>
                              {r.description && <p className="text-muted">{r.description}</p>}
                            </div>
                            <span className="font-semibold shrink-0">{r.maxPoints} pts</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Published Teacher Result (only shown after teacher publishes) */}
              {latestSubmission?.teacherEvaluation?.isPublished && (
                <Card className="bg-mint/35 border-sage">
                  <CardContent className="p-6 space-y-3">
                    <div className="flex items-center justify-between">
                      <h2 className="font-serif text-2xl font-semibold flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-emerald-700" /> Final Evaluation
                      </h2>
                      <span className="font-serif text-2xl font-semibold">
                        {latestSubmission.teacherEvaluation.awardedMarks} / {assignment.maxMarks}
                      </span>
                    </div>
                    {latestSubmission.teacherEvaluation.feedback && (
                      <div className="rounded-2xl bg-white/80 p-4 text-sm">
                        <p className="text-xs font-semibold text-muted mb-1">Teacher Feedback</p>
                        <p>{latestSubmission.teacherEvaluation.feedback}</p>
                      </div>
                    )}
                    <p className="text-xs text-muted">
                      Evaluated by {latestSubmission.teacherEvaluation.reviewer?.fullName || 'Faculty'} on{' '}
                      {formatDateTime(latestSubmission.teacherEvaluation.reviewedAt)}
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Right: Upload & Submission Status */}
            <div className="lg:col-span-5 space-y-5">
              {canSubmit && (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <h2 className="font-serif text-xl font-semibold">
                      {latestSubmission ? 'Replace / Resubmit Assignment' : 'Upload Completed Assignment'}
                    </h2>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragActive(true);
                      }}
                      onDragLeave={() => setDragActive(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragActive(false);
                        handleAddFiles(e.dataTransfer.files);
                      }}
                      className={`rounded-2xl border-2 border-dashed p-6 text-center transition ${
                        dragActive ? 'border-charcoal bg-mint/40' : 'border-charcoal/20 bg-stone/40'
                      }`}
                    >
                      <UploadCloud className="h-8 w-8 mx-auto text-muted mb-2" />
                      <p className="text-sm font-medium">Drag &amp; drop your scanned pages here</p>
                      <p className="text-xs text-muted mt-1">PDF, JPG, JPEG, or PNG • Up to 10 pages (10 MB each)</p>
                      <label className="inline-block mt-3">
                        <input
                          type="file"
                          multiple
                          accept=".pdf,.jpg,.jpeg,.png"
                          onChange={(e) => handleAddFiles(e.target.files)}
                          className="hidden"
                        />
                        <span className="cursor-pointer inline-flex items-center rounded-xl bg-white border border-charcoal/15 px-3.5 py-1.5 text-xs font-semibold hover:bg-stone">
                          Select Files
                        </span>
                      </label>
                    </div>

                    {files.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted">Selected Pages ({files.length})</p>
                        <div className="grid grid-cols-2 gap-2.5">
                          {files.map((item, idx) => (
                            <div key={idx} className="relative rounded-2xl border border-charcoal/10 bg-white p-2 flex items-center gap-2">
                              {item.previewUrl ? (
                                <img src={item.previewUrl} alt={item.file.name} className="h-12 w-12 rounded-xl object-cover shrink-0" />
                              ) : (
                                <div className="h-12 w-12 rounded-xl bg-stone flex items-center justify-center shrink-0">
                                  <FileText className="h-5 w-5" />
                                </div>
                              )}
                              <div className="min-w-0 flex-1">
                                <p className="text-xs font-semibold truncate">Page {idx + 1}</p>
                                <p className="text-[11px] text-muted truncate">{item.file.name}</p>
                              </div>
                              <button
                                type="button"
                                onClick={() => removeFile(idx)}
                                className="p-1 text-muted hover:text-red-600"
                                title="Remove page"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="rounded-2xl bg-lavender/40 p-3 text-xs text-charcoal/80 flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>
                        Your handwritten pages are checked via OCR &amp; AI assistance, then evaluated manually by your teacher.
                      </span>
                    </div>

                    <Button
                      className="w-full"
                      disabled={files.length === 0 || submitMutation.isPending}
                      onClick={() => submitMutation.mutate()}
                    >
                      {submitMutation.isPending ? 'Uploading & Processing...' : `Submit Assignment (${files.length} page${files.length === 1 ? '' : 's'})`}
                    </Button>
                  </CardContent>
                </Card>
              )}

              {/* Latest Submission Status & Previews */}
              {latestSubmission && (
                <Card>
                  <CardContent className="p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-serif text-lg font-semibold">Latest Submission</h2>
                      <Badge variant="lavender">{latestSubmission.status}</Badge>
                    </div>
                    <p className="text-xs text-muted">
                      Attempt #{latestSubmission.attemptNumber} • Submitted {formatDateTime(latestSubmission.submittedAt)}
                      {latestSubmission.isLate && ' (Late)'}
                    </p>

                    <div className="grid grid-cols-3 gap-2">
                      {latestSubmission.files?.map((f) => (
                        <a
                          key={f.id}
                          href={f.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-xl border border-charcoal/10 p-1.5 text-center hover:bg-stone/50 transition"
                        >
                          {f.mimeType === 'application/pdf' ? (
                            <FileText className="h-8 w-8 mx-auto my-2 text-charcoal" />
                          ) : (
                            <img src={f.fileUrl} alt={f.fileName} className="h-14 w-full object-cover rounded-lg" />
                          )}
                          <span className="text-[10px] font-medium block mt-1 truncate">Page {f.pageNumber}</span>
                        </a>
                      ))}
                    </div>

                    {latestSubmission.ocrResult?.extractedText && (
                      <div className="rounded-2xl bg-stone/60 p-3 text-xs space-y-1">
                        <p className="font-semibold">Extracted Text Preview</p>
                        <p className="text-muted line-clamp-4 whitespace-pre-wrap">
                          {latestSubmission.ocrResult.extractedText}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
