import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from '@tanstack/react-query';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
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
  const subjects = subjectsData?.subjects || [];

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
      <div className="max-w-3xl space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Create Descriptive Assessment</h1>
          <p className="text-sm text-muted mt-1">
            Define the question, reference answer, key concepts, and rubric for AI-assisted handwritten evaluation.
          </p>
        </div>

        <Card>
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
      </div>
    </AppShell>
  );
}
