import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function TeacherCodingExamsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openCreate, setOpenCreate] = useState(false);

  const { data: subjectsData } = useQuery({ queryKey: ['subjects'], queryFn: () => api.get('/college/subjects') });
  const { data: examsData } = useQuery({ queryKey: ['coding-exams'], queryFn: () => api.get('/coding/exams') });
  const { data: subsData } = useQuery({ queryKey: ['code-submissions'], queryFn: () => api.get('/coding/submissions') });

  const subjects = subjectsData?.subjects || [];
  const exams = examsData?.exams || [];
  const submissions = subsData?.submissions || [];

  const [form, setForm] = useState({
    title: '',
    subjectId: '',
    durationMinutes: 60,
    qTitle: '',
    qDesc: '',
    sampleInput: '2 3',
    sampleOutput: '5',
    hiddenInput: '10 20',
    hiddenOutput: '30',
    marks: 25,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      api.post('/coding/exams', {
        title: form.title,
        subjectId: form.subjectId || subjects[0]?.id,
        durationMinutes: Number(form.durationMinutes),
        allowedLanguages: ['PYTHON', 'CPP', 'JAVA', 'C'],
        questions: [
          {
            title: form.qTitle,
            description: form.qDesc,
            inputFormat: 'Standard input',
            outputFormat: 'Standard output',
            constraints: 'Time limit 2s',
            sampleInput: form.sampleInput,
            sampleOutput: form.sampleOutput,
            marks: Number(form.marks),
            testCases: [
              { input: form.sampleInput, expectedOutput: form.sampleOutput, isHidden: false, weight: 1 },
              { input: form.hiddenInput, expectedOutput: form.hiddenOutput, isHidden: true, weight: 2 },
            ],
          },
        ],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['coding-exams'] });
      setOpenCreate(false);
      toast({ title: 'Coding exam published', type: 'success' });
    },
    onError: (err) => toast({ title: 'Creation failed', message: err.message, type: 'error' }),
  });

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Coding Exam Management</h1>
            <p className="text-sm text-muted mt-1">Create programming exams with hidden test cases and review student scores.</p>
          </div>
          <Button onClick={() => setOpenCreate(true)}>
            <Plus className="h-4 w-4" /> Create Coding Exam
          </Button>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {exams.map((exam) => (
            <Card key={exam.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="mint">{exam.subject.code}</Badge>
                  <span className="text-xs text-muted">{exam.durationMinutes} mins</span>
                </div>
                <h3 className="font-serif text-xl font-semibold">{exam.title}</h3>
                <p className="text-xs text-muted">
                  {exam._count.questions} Question(s) • {exam._count.submissions} Submissions
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Student Submissions &amp; Analytics</h2>
          <Card>
            <CardContent className="p-0 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-stone/70 border-b border-charcoal/10 text-xs uppercase text-muted">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-5 py-3">Question</th>
                    <th className="px-5 py-3">Language</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Score</th>
                    <th className="px-5 py-3">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-charcoal/[0.06]">
                  {submissions.map((s) => (
                    <tr key={s.id}>
                      <td className="px-5 py-3.5 font-medium">{s.student.fullName}</td>
                      <td className="px-5 py-3.5">{s.question.title}</td>
                      <td className="px-5 py-3.5 font-mono text-xs">{s.language}</td>
                      <td className="px-5 py-3.5"><Badge variant="lavender">{s.status}</Badge></td>
                      <td className="px-5 py-3.5 font-semibold">{s.score} / {s.maxScore}</td>
                      <td className="px-5 py-3.5 text-xs text-muted">{formatDateTime(s.submittedAt)}</td>
                    </tr>
                  ))}
                  {submissions.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-6 text-center text-muted">No submissions yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </section>

        <Dialog open={openCreate} onClose={() => setOpenCreate(false)} title="Create Coding Exam" maxWidth="max-w-xl">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input label="Exam Title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Subject" value={form.subjectId || subjects[0]?.id || ''} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </Select>
              <Input label="Duration (mins)" type="number" value={form.durationMinutes} onChange={(e) => setForm({ ...form, durationMinutes: e.target.value })} />
            </div>
            <Input label="Question Title" required value={form.qTitle} onChange={(e) => setForm({ ...form, qTitle: e.target.value })} />
            <Textarea label="Problem Description" rows={3} required value={form.qDesc} onChange={(e) => setForm({ ...form, qDesc: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Sample Input" value={form.sampleInput} onChange={(e) => setForm({ ...form, sampleInput: e.target.value })} />
              <Input label="Sample Output" value={form.sampleOutput} onChange={(e) => setForm({ ...form, sampleOutput: e.target.value })} />
              <Input label="Hidden Test Input" value={form.hiddenInput} onChange={(e) => setForm({ ...form, hiddenInput: e.target.value })} />
              <Input label="Hidden Test Output" value={form.hiddenOutput} onChange={(e) => setForm({ ...form, hiddenOutput: e.target.value })} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Publish Exam</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
