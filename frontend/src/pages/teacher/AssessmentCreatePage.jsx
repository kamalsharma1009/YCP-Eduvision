import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../components/ui/Toast';

export function AssessmentCreatePage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const { data: subjectsData } = useQuery({
    queryKey: ['subjects'],
    queryFn: () => api.get('/college/subjects'),
  });
  const { data: assessmentsData } = useQuery({
    queryKey: ['assessments'],
    queryFn: () => api.get('/evaluations/assessments'),
  });
  const subjects = subjectsData?.subjects || [];
  const assessments = assessmentsData?.assessments || [];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [prompt, setPrompt] = useState('');
  const [maxMarks, setMaxMarks] = useState(10);
  const [referenceAnswer, setReferenceAnswer] = useState('');
  const [conceptsText, setConceptsText] = useState('');
  const [rubricCriterion, setRubricCriterion] = useState('Core concept accuracy');

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/evaluations/assessments', {
        title,
        description,
        subjectId: subjectId || subjects[0]?.id,
        questions: [
          {
            questionNumber: 1,
            prompt,
            maxMarks: Number(maxMarks),
            importantConcepts: conceptsText
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            referenceAnswer,
            rubrics: [
              {
                criterion: rubricCriterion,
                maxPoints: Number(maxMarks),
                description: 'Aligned with reference answer',
              },
            ],
          },
        ],
      }),
    onSuccess: () => {
      toast({ title: 'Assessment created', type: 'success' });
      navigate('/teacher/reviews');
    },
    onError: (err) => toast({ title: 'Creation failed', message: err.message, type: 'error' }),
  });

  return (
    <AppShell>
      <div className="w-full space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Create Descriptive Assessment</h1>
          <p className="text-sm text-muted mt-1">
            Define the question, reference answer, key concepts, and rubric for AI-assisted handwritten evaluation.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-8">
            <CardContent className="p-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4"
            >
              <Input
                label="Assessment Title"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="CS301 Quiz 2 — Graph Algorithms"
              />
              <div className="grid sm:grid-cols-2 gap-4">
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
                  max={100}
                  required
                  value={maxMarks}
                  onChange={(e) => setMaxMarks(e.target.value)}
                />
              </div>
              <Input
                label="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <Textarea
                label="Question Prompt"
                rows={3}
                required
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Explain Dijkstra's shortest path algorithm and its time complexity..."
              />
              <Textarea
                label="Reference Answer"
                rows={4}
                required
                value={referenceAnswer}
                onChange={(e) => setReferenceAnswer(e.target.value)}
                placeholder="Provide the model answer used by the AI evaluator..."
              />
              <Input
                label="Important Concepts (comma-separated)"
                value={conceptsText}
                onChange={(e) => setConceptsText(e.target.value)}
                placeholder="Greedy relaxation, Priority queue, Non-negative weights, O((V+E) log V)"
              />
              <Input
                label="Primary Rubric Criterion"
                value={rubricCriterion}
                onChange={(e) => setRubricCriterion(e.target.value)}
              />
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Assessment'}
              </Button>
            </form>
          </CardContent>
        </Card>

          <div className="lg:col-span-4 space-y-4">
            <Card className="bg-mint/40 border-sage/60">
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 font-semibold text-sm">
                  <Sparkles className="h-4 w-4" /> Rubric &amp; AI Tips
                </div>
                <ul className="text-xs text-charcoal/80 space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    List 3–6 crisp important concepts so Groq can highlight covered vs. missing points.
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    AI marks are advisory only — final grades require your review and approval.
                  </li>
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-lg font-semibold flex items-center gap-2">
                    <BookOpen className="h-4 w-4" /> Existing Assessments
                  </h2>
                  <Badge variant="lavender">{assessments.length}</Badge>
                </div>
                {assessments.length === 0 ? (
                  <p className="text-xs text-muted">No assessments created yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {assessments.slice(0, 5).map((a) => (
                      <div key={a.id} className="rounded-2xl bg-stone/60 p-3 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <Badge variant="mint">{a.subject?.code}</Badge>
                          <span className="font-semibold">{a.totalMarks} Marks</span>
                        </div>
                        <p className="font-semibold text-charcoal">{a.title}</p>
                        <p className="text-muted">{a._count?.submissions || 0} submission(s)</p>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
