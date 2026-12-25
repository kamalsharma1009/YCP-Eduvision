import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { Plus, Trash2, Sparkles, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

export function TeacherAssignmentCreatePage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const { data: subjectsData } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/college/subjects'),
  });
  const { data: classesData } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/college/classes'),
  });

  const subjects = subjectsData?.subjects || [];
  const classes = classesData?.classes || [];

  const defaultDue = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

  const [title, setTitle] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [selectedClassIds, setSelectedClassIds] = useState([]);
  const [description, setDescription] = useState('');
  const [instructions, setInstructions] = useState('');
  const [maxMarks, setMaxMarks] = useState(20);
  const [dueDate, setDueDate] = useState(defaultDue);
  const [allowLateSubmission, setAllowLateSubmission] = useState(true);
  const [submissionFormat, setSubmissionFormat] = useState('Handwritten scan (PDF, JPG, PNG)');
  const [outcomesText, setOutcomesText] = useState('');
  const [rubricCriteria, setRubricCriteria] = useState([
    { criterion: 'Conceptual accuracy & completeness', maxPoints: 10, description: '' },
    { criterion: 'Worked steps & mathematical justification', maxPoints: 10, description: '' },
  ]);

  const rubricSum = rubricCriteria.reduce((acc, r) => acc + Number(r.maxPoints || 0), 0);

  const createMutation = useMutation({
    mutationFn: (status) =>
      api.post('/assignments', {
        title,
        description,
        instructions,
        subjectId: subjectId || subjects[0]?.id,
        targetClassIds: selectedClassIds,
        maxMarks: Number(maxMarks),
        dueDate: new Date(dueDate).toISOString(),
        allowLateSubmission,
        submissionFormat,
        expectedOutcomes: outcomesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        status,
        rubricCriteria: rubricCriteria.map((r) => ({
          criterion: r.criterion,
          maxPoints: Number(r.maxPoints),
          description: r.description,
        })),
      }),
    onSuccess: (res) => {
      toast({
        title: res.assignment.status === 'PUBLISHED' ? 'Assignment published' : 'Draft saved',
        type: 'success',
      });
      navigate('/teacher/assignments');
    },
    onError: (err) => toast({ title: 'Could not save assignment', message: err.message, type: 'error' }),
  });

  const toggleClass = (cid) => {
    setSelectedClassIds((prev) =>
      prev.includes(cid) ? prev.filter((id) => id !== cid) : [...prev, cid]
    );
  };

  return (
    <AppShell>
      <div className="w-full space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Create Handwritten Assignment</h1>
          <p className="text-sm text-muted mt-1">
            Publish an assignment with rubric criteria and instructions. Students upload their completed handwritten pages for OCR, AI analysis, and your manual evaluation.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-8">
            <CardContent className="p-6 space-y-5">
              <Input
                label="Assignment Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., CS301 Assignment 2 — Dynamic Programming & Memoization"
              />

              <div className="grid sm:grid-cols-3 gap-4">
                <Select
                  label="Subject"
                  value={subjectId || subjects[0]?.id || ''}
                  onChange={(e) => setSubjectId(e.target.value)}
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Maximum Marks"
                  type="number"
                  min={1}
                  max={500}
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                />
                <Input
                  label="Submission Deadline"
                  type="datetime-local"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>

              {classes.length > 0 && (
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-charcoal/80">Target Classes</label>
                  <div className="flex flex-wrap gap-2">
                    {classes.map((c) => {
                      const active = selectedClassIds.includes(c.id);
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => toggleClass(c.id)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium border transition ${
                            active ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/15'
                          }`}
                        >
                          {c.subject?.code} • {c.title}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <Input
                label="Short Summary (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief overview displayed on student assignment cards"
              />

              <Textarea
                label="Detailed Assignment Instructions"
                rows={4}
                required
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Explain the questions, required derivations, formatting, and submission expectations..."
              />

              <div className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="Expected Learning Outcomes (comma-separated)"
                  value={outcomesText}
                  onChange={(e) => setOutcomesText(e.target.value)}
                  placeholder="Optimal substructure, DP state transition, Complexity proof"
                />
                <Input
                  label="Submission Format"
                  value={submissionFormat}
                  onChange={(e) => setSubmissionFormat(e.target.value)}
                />
              </div>

              {/* Dynamic Rubric Builder */}
              <div className="space-y-3 pt-2 border-t border-charcoal/10">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Grading Rubric</p>
                    <p className="text-xs text-muted">
                      Rubric total: <strong>{rubricSum}</strong> / {maxMarks} marks
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setRubricCriteria((prev) => [
                        ...prev,
                        { criterion: '', maxPoints: 5, description: '' },
                      ])
                    }
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Criterion
                  </Button>
                </div>

                {rubricCriteria.map((r, idx) => (
                  <div key={idx} className="grid sm:grid-cols-12 gap-2 items-center bg-stone/50 p-3 rounded-2xl">
                    <div className="sm:col-span-6">
                      <input
                        placeholder="Criterion name"
                        value={r.criterion}
                        onChange={(e) =>
                          setRubricCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, criterion: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 rounded-xl border border-charcoal/15 bg-white px-3 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-4">
                      <input
                        placeholder="Description (optional)"
                        value={r.description}
                        onChange={(e) =>
                          setRubricCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 rounded-xl border border-charcoal/15 bg-white px-3 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-1">
                      <input
                        type="number"
                        min={1}
                        value={r.maxPoints}
                        onChange={(e) =>
                          setRubricCriteria((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, maxPoints: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 rounded-xl border border-charcoal/15 bg-white px-2 text-xs text-center"
                      />
                    </div>
                    <div className="sm:col-span-1 text-right">
                      <button
                        type="button"
                        onClick={() => setRubricCriteria((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1.5 text-muted hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium">
                <input
                  type="checkbox"
                  checked={allowLateSubmission}
                  onChange={(e) => setAllowLateSubmission(e.target.checked)}
                />
                Allow late submissions (marked as LATE_SUBMISSION)
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <Button
                  variant="outline"
                  disabled={createMutation.isPending}
                  onClick={() => createMutation.mutate('DRAFT')}
                >
                  Save as Draft
                </Button>
                <Button
                  disabled={createMutation.isPending || !title || !instructions}
                  onClick={() => createMutation.mutate('PUBLISHED')}
                >
                  {createMutation.isPending ? 'Saving...' : 'Publish Assignment'}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card className="lg:col-span-4 bg-mint/40 border-sage/60">
            <CardContent className="p-5 space-y-3">
              <div className="flex items-center gap-2 font-semibold text-sm">
                <Sparkles className="h-4 w-4" /> Human-in-the-Loop Evaluation
              </div>
              <ul className="text-xs text-charcoal/85 space-y-2.5">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  Students submit complete multi-page handwritten scans (PDF, JPG, PNG).
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  OCR &amp; Groq generate advisory criterion-wise suggestions only.
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  You inspect the original pages and award the official final grade.
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
