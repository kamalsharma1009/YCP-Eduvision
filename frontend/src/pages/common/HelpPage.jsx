import { AppShell } from '../../components/layout/AppShell';
import { Card, CardContent } from '../../components/ui/Card';

export function HelpPage() {
  const faqs = [
    {
      q: 'How does AI Handwritten Answer Evaluation work?',
      a: 'Students upload a clear JPG, PNG, or PDF of their handwritten answer. Our OCR service extracts the text and an AI evaluator suggests concept coverage and marks against the teacher rubric. Final grades are always approved and published by your teacher.',
    },
    {
      q: 'How are Online Coding Exams evaluated?',
      a: 'Code runs in an isolated Judge0 execution sandbox with strict CPU and memory limits. Sample test cases are visible during coding, while hidden test cases are evaluated securely on the backend.',
    },
    {
      q: 'Does Student Marketplace process online payments?',
      a: 'No. In v1, payments and physical item handovers are arranged directly between students on campus. Always meet in safe public campus areas.',
    },
  ];

  return (
    <AppShell>
      <div className="w-full space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Help &amp; Platform Guide</h1>
          <p className="text-sm text-muted mt-1">Frequently asked questions across YCP EduVision modules.</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {faqs.map((item) => (
            <Card key={item.q}>
              <CardContent className="p-6 space-y-2">
                <h3 className="font-serif text-lg font-semibold">{item.q}</h3>
                <p className="text-sm text-muted leading-relaxed">{item.a}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
