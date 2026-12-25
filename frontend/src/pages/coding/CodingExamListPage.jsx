import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Code2, Clock, ArrowRight, CheckCircle2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { EmptyState } from '../../components/shared/EmptyState';
import { formatDateTime } from '../../lib/utils';

export function CodingExamListPage() {
  const { data: examsData, isLoading } = useQuery({
    queryKey: ['coding-exams'],
    queryFn: () => api.get('/coding/exams'),
  });

  const { data: subsData } = useQuery({
    queryKey: ['code-submissions'],
    queryFn: () => api.get('/coding/submissions'),
  });

  const exams = examsData?.exams || [];
  const submissions = subsData?.submissions || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Online Coding Examinations</h1>
          <p className="text-sm text-muted mt-1">
            Isolated sandbox execution with C, C++, Java &amp; Python support.
          </p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading coding exams...</p>
        ) : exams.length === 0 ? (
          <EmptyState icon={Code2} title="No coding exams available" description="Check back when your instructor publishes an exam." />
        ) : (
          <div className="grid sm:grid-cols-2 gap-5">
            {exams.map((exam) => (
              <Card key={exam.id} className="overflow-hidden">
                <div className="bg-mint/70 px-6 py-4 flex items-center justify-between">
                  <Badge variant="default">{exam.subject.code}</Badge>
                  <span className="text-xs font-semibold flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {exam.durationMinutes} mins
                  </span>
                </div>
                <CardContent className="p-6 space-y-4">
                  <div>
                    <h2 className="font-serif text-xl font-semibold">{exam.title}</h2>
                    <p className="text-xs text-muted mt-1">{exam.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {exam.allowedLanguages.map((lang) => (
                      <Badge key={lang} variant="lavender">{lang}</Badge>
                    ))}
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-charcoal/[0.06]">
                    <span className="text-xs text-muted">{exam._count.questions} Question(s)</span>
                    <Link to={`/coding/${exam.id}`}>
                      <Button size="sm">
                        Start Exam <ArrowRight className="h-4 w-4" />
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Recent Coding Submissions */}
        {submissions.length > 0 && (
          <section className="space-y-3 pt-2">
            <h2 className="font-serif text-xl font-semibold">Your Recent Code Submissions</h2>
            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone/70 border-b border-charcoal/10 text-xs uppercase text-muted">
                    <tr>
                      <th className="px-5 py-3">Exam / Question</th>
                      <th className="px-5 py-3">Language</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Test Cases</th>
                      <th className="px-5 py-3">Score</th>
                      <th className="px-5 py-3">Submitted</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-charcoal/[0.06]">
                    {submissions.map((s) => (
                      <tr key={s.id}>
                        <td className="px-5 py-3.5 font-medium">{s.question.title}</td>
                        <td className="px-5 py-3.5 font-mono text-xs">{s.language}</td>
                        <td className="px-5 py-3.5">
                          <Badge variant={s.status === 'ACCEPTED' ? 'success' : 'warning'}>
                            <CheckCircle2 className="h-3 w-3" /> {s.status}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">{s.passedCount} / {s.totalCount}</td>
                        <td className="px-5 py-3.5 font-semibold">{s.score} / {s.maxScore}</td>
                        <td className="px-5 py-3.5 text-xs text-muted">{formatDateTime(s.submittedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </section>
        )}
      </div>
    </AppShell>
  );
}
