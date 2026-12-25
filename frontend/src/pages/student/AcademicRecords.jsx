import { useQuery } from '@tanstack/react-query';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';

export function AcademicRecords() {
  const { data, isLoading } = useQuery({
    queryKey: ['academic-records'],
    queryFn: () => api.get('/college/academic-records'),
  });

  const profile = data?.profile;
  const enrollments = data?.enrollments || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Academic Records</h1>
          <p className="text-sm text-muted mt-1">Official enrollment, attendance, and semester grade summary.</p>
        </div>

        {isLoading ? (
          <p className="text-sm text-muted">Loading academic records...</p>
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted">Roll Number</p>
                  <p className="font-semibold text-lg mt-1">{profile?.rollNumber}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted">Department</p>
                  <p className="font-semibold text-lg mt-1">{profile?.department?.code}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted">Cumulative GPA</p>
                  <p className="font-serif text-2xl font-semibold mt-1">{profile?.cgpa?.toFixed(2)}</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="p-5">
                  <p className="text-xs text-muted">Overall Attendance</p>
                  <p className="font-serif text-2xl font-semibold mt-1">{profile?.attendancePct}%</p>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardContent className="p-0 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone/70 border-b border-charcoal/10 text-xs uppercase text-muted">
                    <tr>
                      <th className="px-6 py-3.5">Code</th>
                      <th className="px-6 py-3.5">Subject</th>
                      <th className="px-6 py-3.5">Faculty</th>
                      <th className="px-6 py-3.5">Progress</th>
                      <th className="px-6 py-3.5">Attendance</th>
                      <th className="px-6 py-3.5">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-charcoal/[0.06]">
                    {enrollments.map((enr) => (
                      <tr key={enr.id} className="hover:bg-stone/30">
                        <td className="px-6 py-4 font-mono text-xs font-semibold">{enr.subject.code}</td>
                        <td className="px-6 py-4 font-medium">{enr.subject.name}</td>
                        <td className="px-6 py-4 text-muted">{enr.subject.teacherProfile?.user?.fullName || '—'}</td>
                        <td className="px-6 py-4">{enr.progressPct}%</td>
                        <td className="px-6 py-4">{enr.attendancePct}%</td>
                        <td className="px-6 py-4">
                          <Badge variant="mint">{enr.grade || 'In Progress'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </AppShell>
  );
}
