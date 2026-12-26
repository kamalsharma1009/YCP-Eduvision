import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Editor from '@monaco-editor/react';
import { ArrowLeft, Clock, Play, Send, CheckCircle2, XCircle } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card, CardContent } from '../../components/ui/Card';
import { Textarea } from '../../components/ui/Input';
import { ConfirmDialog } from '../../components/ui/Dialog';
import { useToast } from '../../components/ui/Toast';

const STARTER_TEMPLATES = {
  PYTHON: `# Write your Python solution here\nimport sys\n\ndef solve():\n    data = sys.stdin.read().strip().split()\n    if not data:\n        return\n    # TODO: implement\n    print("0 1")\n\nif __name__ == "__main__":\n    solve()\n`,
  CPP: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your C++ solution here\n    return 0;\n}\n`,
  C: `#include <stdio.h>\n\nint main() {\n    // Write your C solution here\n    return 0;\n}\n`,
  JAVA: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your Java solution here\n    }\n}\n`,
};

const MONACO_LANG = {
  PYTHON: 'python',
  CPP: 'cpp',
  C: 'c',
  JAVA: 'java',
};

export function CodingExamEditorPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['coding-exam', id],
    queryFn: () => api.get(`/coding/exams/${id}`),
  });

  const exam = data?.exam;
  const [questionIdx, setQuestionIdx] = useState(0);
  const question = exam?.questions?.[questionIdx];

  const [language, setLanguage] = useState('PYTHON');
  const [code, setCode] = useState(STARTER_TEMPLATES.PYTHON);
  const [customInput, setCustomInput] = useState('');
  const [runOutput, setRunOutput] = useState(null);
  const [submitResult, setSubmitResult] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(3600);

  // Initialize timer and autosaved code
  useEffect(() => {
    if (exam) {
      setSecondsLeft((exam.durationMinutes || 60) * 60);
      if (exam.allowedLanguages?.length && !exam.allowedLanguages.includes(language)) {
        const firstLang = exam.allowedLanguages[0];
        setLanguage(firstLang);
        setCode(STARTER_TEMPLATES[firstLang]);
      }
    }
  }, [exam]);

  useEffect(() => {
    if (question) {
      setCustomInput(question.sampleInput || '');
      const saved = localStorage.getItem(`ycp_code_${id}_${question.id}_${language}`);
      if (saved) setCode(saved);
    }
  }, [id, question?.id, language]);

  // Autosave
  useEffect(() => {
    if (question && code) {
      localStorage.setItem(`ycp_code_${id}_${question.id}_${language}`, code);
    }
  }, [id, question?.id, language, code]);

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const runMutation = useMutation({
    mutationFn: () => api.post('/coding/run', { language, sourceCode: code, stdin: customInput }),
    onSuccess: (res) => {
      setRunOutput(res.result);
    },
    onError: (err) => toast({ title: 'Run failed', message: err.message, type: 'error' }),
  });

  const submitMutation = useMutation({
    mutationFn: () =>
      api.post('/coding/submit', {
        examId: id,
        questionId: question.id,
        language,
        sourceCode: code,
      }),
    onSuccess: (res) => {
      setSubmitResult(res.submission);
      setConfirmOpen(false);
      queryClient.invalidateQueries({ queryKey: ['code-submissions'] });
      toast({
        title: `Submission: ${res.submission.status}`,
        message: `Passed ${res.submission.passedCount}/${res.submission.totalCount} test cases`,
        type: res.submission.status === 'ACCEPTED' ? 'success' : 'info',
      });
    },
    onError: (err) => {
      setConfirmOpen(false);
      toast({ title: 'Submission failed', message: err.message, type: 'error' });
    },
  });

  const formatTimer = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  if (isLoading) {
    return (
      <AppShell>
        <p className="text-sm text-muted">Loading coding environment...</p>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-charcoal/10 px-5 py-3">
          <div className="flex items-center gap-3">
            <Link to="/coding">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" /> Exams
              </Button>
            </Link>
            <div>
              <h1 className="font-serif text-lg font-semibold">{exam?.title}</h1>
              <p className="text-xs text-muted">{exam?.subject?.code} • Autosave active</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-xl bg-mint/70 px-3 py-1.5 text-xs font-semibold">
              <Clock className="h-3.5 w-3.5" /> {formatTimer(secondsLeft)}
            </div>
            <select
              value={language}
              onChange={(e) => {
                const next = e.target.value;
                setLanguage(next);
                setCode(STARTER_TEMPLATES[next] || '');
              }}
              className="h-9 rounded-xl border border-charcoal/15 bg-white px-3 text-xs font-semibold"
            >
              {(exam?.allowedLanguages || ['PYTHON']).map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Split Workspace */}
        <div className="grid lg:grid-cols-12 gap-5">
          {/* Problem Statement */}
          <Card className="lg:col-span-5">
            <CardContent className="p-6 space-y-4">
              {exam?.questions?.length > 1 && (
                <div className="flex gap-2">
                  {exam.questions.map((q, idx) => (
                    <Button
                      key={q.id}
                      size="sm"
                      variant={idx === questionIdx ? 'primary' : 'secondary'}
                      onClick={() => setQuestionIdx(idx)}
                    >
                      Q{idx + 1}
                    </Button>
                  ))}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between">
                  <h2 className="font-serif text-2xl font-semibold">{question?.title}</h2>
                  <Badge variant="mint">{question?.marks} Marks</Badge>
                </div>
                <p className="text-sm text-charcoal/85 mt-3 leading-relaxed">{question?.description}</p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="rounded-2xl bg-stone/70 p-3.5">
                  <p className="font-semibold mb-1">Input Format</p>
                  <p className="text-muted">{question?.inputFormat}</p>
                </div>
                <div className="rounded-2xl bg-stone/70 p-3.5">
                  <p className="font-semibold mb-1">Output Format</p>
                  <p className="text-muted">{question?.outputFormat}</p>
                </div>
                <div className="rounded-2xl bg-stone/70 p-3.5">
                  <p className="font-semibold mb-1">Constraints</p>
                  <p className="font-mono text-muted">{question?.constraints}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-2xl bg-ivory border border-charcoal/10 p-3">
                  <p className="font-semibold mb-1">Sample Input</p>
                  <pre className="font-mono whitespace-pre-wrap text-charcoal">{question?.sampleInput}</pre>
                </div>
                <div className="rounded-2xl bg-ivory border border-charcoal/10 p-3">
                  <p className="font-semibold mb-1">Sample Output</p>
                  <pre className="font-mono whitespace-pre-wrap text-charcoal">{question?.sampleOutput}</pre>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Dark Monaco Editor & Output */}
          <div className="lg:col-span-7 space-y-4">
            <Card className="overflow-hidden bg-[#171717] border-[#2C2C2E] text-white">
              <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-xs">
                <span className="font-mono text-white/80 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#D8FF50]" />
                  {language} Workspace
                </span>
                <span className="rounded-full bg-[#BCA7FF]/20 text-[#BCA7FF] px-2.5 py-0.5 font-mono text-[11px]">
                  Isolated Sandbox
                </span>
              </div>
              <div className="h-[380px] border-b border-white/10">
                <Editor
                  height="100%"
                  language={MONACO_LANG[language] || 'python'}
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  theme="vs-dark"
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    fontFamily: 'JetBrains Mono, monospace',
                    padding: { top: 14 },
                  }}
                />
              </div>
              <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3 bg-[#1E1E20]">
                <p className="text-xs text-white/60">
                  Time Limit: {question?.timeLimitSec}s • Memory: {Math.round((question?.memoryLimitKb || 262144) / 1024)} MB
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => runMutation.mutate()}
                    disabled={runMutation.isPending}
                    className="bg-white/10 border-white/15 text-white hover:bg-white/20"
                  >
                    <Play className="h-4 w-4 text-[#BCA7FF]" /> {runMutation.isPending ? 'Running...' : 'Run Custom Input'}
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => setConfirmOpen(true)}
                    disabled={submitMutation.isPending}
                    className="bg-[#D8FF50] text-[#171717] hover:bg-[#D8FF50]/90 font-semibold"
                  >
                    <Send className="h-4 w-4" /> Submit Solution
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Custom Input & Execution Output */}
            <div className="grid sm:grid-cols-2 gap-4">
              <Card>
                <CardContent className="p-4">
                  <Textarea
                    label="Custom Input (stdin)"
                    rows={4}
                    className="font-mono text-xs"
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                  />
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold">Run Output</span>
                    {runOutput?.isDemoMode && <Badge variant="butter">Demo Execution</Badge>}
                  </div>
                  {runOutput ? (
                    <div className="rounded-xl bg-stone/70 p-3 font-mono text-xs space-y-1">
                      <p className="font-semibold">{runOutput.statusDescription}</p>
                      {runOutput.stdout && <pre className="whitespace-pre-wrap">{runOutput.stdout}</pre>}
                      {runOutput.stderr && <pre className="text-red-600 whitespace-pre-wrap">{runOutput.stderr}</pre>}
                      {runOutput.compileOutput && <pre className="text-red-600 whitespace-pre-wrap">{runOutput.compileOutput}</pre>}
                    </div>
                  ) : (
                    <p className="text-xs text-muted py-4">Click &quot;Run Custom Input&quot; to test your code.</p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Submission Test Results */}
            {submitResult && (
              <Card className="border-charcoal/15">
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="font-serif text-lg font-semibold">Evaluation Result</h3>
                      <Badge variant={submitResult.status === 'ACCEPTED' ? 'success' : 'warning'}>
                        {submitResult.status}
                      </Badge>
                      {submitResult.isDemoMode && <Badge variant="butter">Demo Mode</Badge>}
                    </div>
                    <p className="font-semibold text-sm">
                      Score: {submitResult.score} / {submitResult.maxScore} ({submitResult.passedCount}/{submitResult.totalCount} passed)
                    </p>
                  </div>

                  {submitResult.compileOutput && (
                    <pre className="rounded-xl bg-red-50 border border-red-200 p-3 font-mono text-xs text-red-700 whitespace-pre-wrap">
                      {submitResult.compileOutput}
                    </pre>
                  )}

                  <div className="grid sm:grid-cols-3 gap-2.5">
                    {submitResult.executionResults.map((er, i) => (
                      <div key={er.id} className="rounded-2xl bg-stone/60 p-3 text-xs flex items-center justify-between">
                        <span>
                          Test #{i + 1} {er.isHidden ? '(Hidden)' : '(Sample)'}
                        </span>
                        {er.passed ? (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        ) : (
                          <XCircle className="h-4 w-4 text-red-600" />
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>

        <ConfirmDialog
          open={confirmOpen}
          onClose={() => setConfirmOpen(false)}
          onConfirm={() => submitMutation.mutate()}
          title="Submit Solution?"
          description="Your code will be evaluated against both sample and hidden test cases."
          confirmText="Yes, Submit"
          variant="primary"
          loading={submitMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
