import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { BookOpen, Clock, MapPin, Plus, Trash2, User, Users } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog, ConfirmDialog } from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';
import { SUBJECT_COLOR_MAP } from '../../lib/utils';

export function ClassesAndSubjects() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const canManage = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [openSubjectModal, setOpenSubjectModal] = useState(false);
  const [openClassModal, setOpenClassModal] = useState(false);
  const [deleteClassId, setDeleteClassId] = useState(null);
  const [rosterSubject, setRosterSubject] = useState(null);

  const [subjectForm, setSubjectForm] = useState({
    code: '',
    name: '',
    description: '',
    category: 'Core',
    colorTag: 'mint',
    courseId: '',
    totalModules: 5,
  });

  const [classForm, setClassForm] = useState({
    title: '',
    room: '',
    scheduleText: 'Mon, Wed • 10:00 AM',
    topic: '',
    departmentId: '',
    subjectId: '',
  });

  const { data: subjectsData, isLoading: loadingSubjects } = useQuery({
    queryKey: ['subjects', search, category],
    queryFn: () =>
      api.get(`/college/subjects?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`),
  });

  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/college/classes'),
  });

  const { data: coursesData } = useQuery({
    queryKey: ['courses'],
    queryFn: () => api.get('/college/courses'),
    enabled: canManage,
  });

  const { data: deptsData } = useQuery({
    queryKey: ['departments'],
    queryFn: () => api.get('/college/departments'),
    enabled: canManage,
  });

  const { data: rosterData, isLoading: loadingRoster } = useQuery({
    queryKey: ['subject-enrollments', rosterSubject?.id],
    queryFn: () => api.get(`/college/subjects/${rosterSubject.id}/enrollments`),
    enabled: Boolean(rosterSubject?.id),
  });

  const createSubjectMutation = useMutation({
    mutationFn: () =>
      api.post('/college/subjects', {
        ...subjectForm,
        courseId: subjectForm.courseId || coursesData?.courses?.[0]?.id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setOpenSubjectModal(false);
      setSubjectForm({ code: '', name: '', description: '', category: 'Core', colorTag: 'mint', courseId: '', totalModules: 5 });
      toast({ title: 'Subject created', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const createClassMutation = useMutation({
    mutationFn: () => {
      const now = new Date();
      return api.post('/college/classes', {
        ...classForm,
        departmentId: classForm.departmentId || deptsData?.departments?.[0]?.id,
        subjectId: classForm.subjectId || subjectsData?.subjects?.[0]?.id,
        startsAt: new Date(now.getTime() + 3600 * 1000).toISOString(),
        endsAt: new Date(now.getTime() + 7200 * 1000).toISOString(),
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      setOpenClassModal(false);
      setClassForm({ title: '', room: '', scheduleText: 'Mon, Wed • 10:00 AM', topic: '', departmentId: '', subjectId: '' });
      toast({ title: 'Class scheduled', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const deleteClassMutation = useMutation({
    mutationFn: (id) => api.delete(`/college/classes/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['classes'] });
      setDeleteClassId(null);
      toast({ title: 'Class removed', type: 'info' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const updateEnrollmentMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/college/enrollments/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-enrollments', rosterSubject?.id] });
      toast({ title: 'Student record updated', type: 'success' });
    },
    onError: (err) => toast({ title: 'Update failed', message: err.message, type: 'error' }),
  });

  const subjects = subjectsData?.subjects || [];
  const classes = classesData?.classes || [];
  const courses = coursesData?.courses || [];
  const departments = deptsData?.departments || [];
  const enrollments = rosterData?.enrollments || [];

  return (
    <AppShell searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search subjects by name or code...">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Classes &amp; Subjects</h1>
            <p className="text-sm text-muted mt-1">
              {canManage ? 'Manage subjects, class schedules, and student attendance.' : 'Explore enrolled subjects, faculty assignments, and class schedules.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {canManage && (
              <>
                <Button size="sm" variant="outline" onClick={() => setOpenSubjectModal(true)}>
                  <Plus className="h-4 w-4" /> New Subject
                </Button>
                <Button size="sm" onClick={() => setOpenClassModal(true)}>
                  <Plus className="h-4 w-4" /> Schedule Class
                </Button>
              </>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {['All', 'Algorithms', 'Systems', 'AI & ML', 'Core'].map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`rounded-2xl px-3.5 py-1.5 text-xs font-semibold border transition ${
                category === c ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/10'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Subjects Grid */}
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Subjects Catalog</h2>
          {loadingSubjects ? (
            <p className="text-sm text-muted">Loading subjects...</p>
          ) : subjects.length === 0 ? (
            <EmptyState icon={BookOpen} title="No subjects found" description="Try clearing your search filter." />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {subjects.map((s) => (
                <Card key={s.id} className="hover:shadow-card transition-shadow">
                  <CardContent className="p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className={`rounded-xl px-2.5 py-1 text-xs font-semibold ${SUBJECT_COLOR_MAP[s.colorTag] || 'bg-mint'}`}>
                        {s.code}
                      </span>
                      <Badge>{s.category}</Badge>
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">{s.name}</h3>
                      <p className="text-xs text-muted mt-1 line-clamp-2">{s.description}</p>
                    </div>
                    <div className="pt-2 border-t border-charcoal/[0.06] flex items-center justify-between text-xs text-muted">
                      <span className="flex items-center gap-1">
                        <User className="h-3.5 w-3.5" /> {s.teacherProfile?.user?.fullName || 'TBA'}
                      </span>
                      {canManage ? (
                        <Button size="sm" variant="ghost" onClick={() => setRosterSubject(s)}>
                          <Users className="h-3.5 w-3.5" /> Roster ({s._count?.enrollments || 0})
                        </Button>
                      ) : (
                        <span>{s.totalModules} Modules</span>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Class Schedule */}
        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Class Timetable</h2>
          {loadingClasses ? (
            <p className="text-sm text-muted">Loading schedule...</p>
          ) : classes.length === 0 ? (
            <EmptyState title="No classes scheduled" description="Your class timetable will appear here." />
          ) : (
            <div className="grid sm:grid-cols-2 gap-4">
              {classes.map((cls) => (
                <Card key={cls.id}>
                  <CardContent className="p-5 space-y-2">
                    <div className="flex items-center justify-between">
                      <Badge variant="mint">{cls.subject.code}</Badge>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5" /> {cls.room || 'Room TBA'}
                        </span>
                        {canManage && (
                          <button
                            onClick={() => setDeleteClassId(cls.id)}
                            className="p-1 rounded-lg text-muted hover:text-red-600 hover:bg-red-50"
                            title="Delete class"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                    <h3 className="font-semibold text-base">{cls.title}</h3>
                    {cls.topic && <p className="text-xs text-muted">{cls.topic}</p>}
                    <div className="flex items-center justify-between pt-2 text-xs text-muted">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {cls.scheduleText}
                      </span>
                      <span>{cls.teacherProfile?.user?.fullName}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </section>

        {/* Create Subject Modal */}
        <Dialog open={openSubjectModal} onClose={() => setOpenSubjectModal(false)} title="Create Subject">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createSubjectMutation.mutate();
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <Input label="Subject Code" required value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} placeholder="CS304" />
              <Input label="Category" required value={subjectForm.category} onChange={(e) => setSubjectForm({ ...subjectForm, category: e.target.value })} placeholder="Systems" />
            </div>
            <Input label="Subject Name" required value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} placeholder="Operating Systems" />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Course" value={subjectForm.courseId || courses[0]?.id || ''} onChange={(e) => setSubjectForm({ ...subjectForm, courseId: e.target.value })}>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>{c.code} — {c.title}</option>
                ))}
              </Select>
              <Select label="Color Tag" value={subjectForm.colorTag} onChange={(e) => setSubjectForm({ ...subjectForm, colorTag: e.target.value })}>
                <option value="mint">Mint</option>
                <option value="lavender">Lavender</option>
                <option value="peach">Peach</option>
                <option value="sage">Sage</option>
              </Select>
            </div>
            <Input label="Description" value={subjectForm.description} onChange={(e) => setSubjectForm({ ...subjectForm, description: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenSubjectModal(false)}>Cancel</Button>
              <Button type="submit" disabled={createSubjectMutation.isPending}>Create Subject</Button>
            </div>
          </form>
        </Dialog>

        {/* Create Class Modal */}
        <Dialog open={openClassModal} onClose={() => setOpenClassModal(false)} title="Schedule Class">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createClassMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input label="Class Title" required value={classForm.title} onChange={(e) => setClassForm({ ...classForm, title: e.target.value })} placeholder="Graph Algorithms Lecture" />
            <div className="grid grid-cols-2 gap-3">
              <Select label="Subject" value={classForm.subjectId || subjects[0]?.id || ''} onChange={(e) => setClassForm({ ...classForm, subjectId: e.target.value })}>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.code} — {s.name}</option>
                ))}
              </Select>
              <Select label="Department" value={classForm.departmentId || departments[0]?.id || ''} onChange={(e) => setClassForm({ ...classForm, departmentId: e.target.value })}>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code}</option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Schedule" required value={classForm.scheduleText} onChange={(e) => setClassForm({ ...classForm, scheduleText: e.target.value })} />
              <Input label="Room" value={classForm.room} onChange={(e) => setClassForm({ ...classForm, room: e.target.value })} placeholder="LH-204" />
            </div>
            <Input label="Topic" value={classForm.topic} onChange={(e) => setClassForm({ ...classForm, topic: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenClassModal(false)}>Cancel</Button>
              <Button type="submit" disabled={createClassMutation.isPending}>Schedule</Button>
            </div>
          </form>
        </Dialog>

        {/* Roster & Attendance Modal */}
        <Dialog
          open={Boolean(rosterSubject)}
          onClose={() => setRosterSubject(null)}
          title={rosterSubject ? `${rosterSubject.code} — Student Roster & Attendance` : ''}
          maxWidth="max-w-2xl"
        >
          {loadingRoster ? (
            <p className="text-sm text-muted">Loading enrolled students...</p>
          ) : enrollments.length === 0 ? (
            <p className="text-sm text-muted">No students enrolled in this subject yet.</p>
          ) : (
            <div className="space-y-3">
              {enrollments.map((enr) => (
                <div key={enr.id} className="rounded-2xl border border-charcoal/10 p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">{enr.studentProfile.user.fullName}</p>
                    <p className="text-xs text-muted">{enr.studentProfile.rollNumber}</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs">
                    <label className="flex items-center gap-1">
                      Att%:
                      <input
                        type="number"
                        min={0}
                        max={100}
                        defaultValue={enr.attendancePct}
                        onBlur={(e) =>
                          updateEnrollmentMutation.mutate({
                            id: enr.id,
                            payload: { attendancePct: Number(e.target.value) },
                          })
                        }
                        className="w-16 rounded-lg border border-charcoal/15 px-2 py-1"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      Prog%:
                      <input
                        type="number"
                        min={0}
                        max={100}
                        defaultValue={enr.progressPct}
                        onBlur={(e) =>
                          updateEnrollmentMutation.mutate({
                            id: enr.id,
                            payload: { progressPct: Number(e.target.value) },
                          })
                        }
                        className="w-16 rounded-lg border border-charcoal/15 px-2 py-1"
                      />
                    </label>
                    <input
                      type="text"
                      placeholder="Grade"
                      defaultValue={enr.grade || ''}
                      onBlur={(e) =>
                        updateEnrollmentMutation.mutate({
                          id: enr.id,
                          payload: { grade: e.target.value },
                        })
                      }
                      className="w-16 rounded-lg border border-charcoal/15 px-2 py-1"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Dialog>

        <ConfirmDialog
          open={Boolean(deleteClassId)}
          onClose={() => setDeleteClassId(null)}
          onConfirm={() => deleteClassMutation.mutate(deleteClassId)}
          title="Remove Scheduled Class?"
          description="This will remove the class from the timetable."
          confirmText="Remove"
          loading={deleteClassMutation.isPending}
        />
      </div>
    </AppShell>
  );
}
