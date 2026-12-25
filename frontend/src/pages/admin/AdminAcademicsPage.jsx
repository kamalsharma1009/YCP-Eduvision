import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/Input';
import { useToast } from '../../components/ui/Toast';

export function AdminAcademicsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [openDept, setOpenDept] = useState(false);
  const [openCourse, setOpenCourse] = useState(false);
  const [form, setForm] = useState({ code: '', name: '', headName: '', description: '' });
  const [courseForm, setCourseForm] = useState({ code: '', title: '', credits: 4, semester: 1, departmentId: '', description: '' });

  const { data: deptData } = useQuery({ queryKey: ['departments'], queryFn: () => api.get('/college/departments') });
  const { data: courseData } = useQuery({ queryKey: ['courses'], queryFn: () => api.get('/college/courses') });

  const createDeptMutation = useMutation({
    mutationFn: () => api.post('/college/departments', form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] });
      setOpenDept(false);
      setForm({ code: '', name: '', headName: '', description: '' });
      toast({ title: 'Department created', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const createCourseMutation = useMutation({
    mutationFn: () =>
      api.post('/college/courses', {
        ...courseForm,
        departmentId: courseForm.departmentId || deptData?.departments?.[0]?.id,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['courses'] });
      setOpenCourse(false);
      setCourseForm({ code: '', title: '', credits: 4, semester: 1, departmentId: '', description: '' });
      toast({ title: 'Course created', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const departments = deptData?.departments || [];
  const courses = courseData?.courses || [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Academic Management</h1>
            <p className="text-sm text-muted mt-1">Manage departments, courses, and institutional records.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpenCourse(true)}>
              <Plus className="h-4 w-4" /> Add Course
            </Button>
            <Button onClick={() => setOpenDept(true)}>
              <Plus className="h-4 w-4" /> Add Department
            </Button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {departments.map((d) => (
            <Card key={d.id}>
              <CardContent className="p-5 space-y-2">
                <div className="flex items-center justify-between">
                  <Badge variant="mint">{d.code}</Badge>
                  <span className="text-xs text-muted">{d._count.students} Students • {d._count.teachers} Faculty</span>
                </div>
                <h3 className="font-serif text-xl font-semibold">{d.name}</h3>
                <p className="text-xs text-muted">{d.description}</p>
                {d.headName && <p className="text-xs font-medium">Head: {d.headName}</p>}
              </CardContent>
            </Card>
          ))}
        </div>

        <section className="space-y-3">
          <h2 className="font-serif text-xl font-semibold">Courses</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            {courses.map((c) => (
              <Card key={c.id}>
                <CardContent className="p-5 space-y-1">
                  <div className="flex items-center justify-between">
                    <Badge variant="lavender">{c.code}</Badge>
                    <span className="text-xs text-muted">{c.credits} Credits • Sem {c.semester}</span>
                  </div>
                  <h3 className="font-semibold text-base mt-1">{c.title}</h3>
                  <p className="text-xs text-muted">{c.department?.name}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>

        <Dialog open={openDept} onClose={() => setOpenDept(false)} title="New Department">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createDeptMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input label="Department Code" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="MECH" />
            <Input label="Department Name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Mechanical Engineering" />
            <Input label="Department Head" value={form.headName} onChange={(e) => setForm({ ...form, headName: e.target.value })} />
            <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenDept(false)}>Cancel</Button>
              <Button type="submit" disabled={createDeptMutation.isPending}>Create</Button>
            </div>
          </form>
        </Dialog>

        <Dialog open={openCourse} onClose={() => setOpenCourse(false)} title="New Course">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createCourseMutation.mutate();
            }}
            className="space-y-4"
          >
            <Input label="Course Code" required value={courseForm.code} onChange={(e) => setCourseForm({ ...courseForm, code: e.target.value })} placeholder="BTECH-CSE-S6" />
            <Input label="Course Title" required value={courseForm.title} onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })} placeholder="B.Tech CSE — Semester 6" />
            <div className="grid grid-cols-3 gap-3">
              <Select label="Department" value={courseForm.departmentId || departments[0]?.id || ''} onChange={(e) => setCourseForm({ ...courseForm, departmentId: e.target.value })}>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.code}</option>
                ))}
              </Select>
              <Input label="Semester" type="number" min={1} max={12} value={courseForm.semester} onChange={(e) => setCourseForm({ ...courseForm, semester: Number(e.target.value) })} />
              <Input label="Credits" type="number" min={1} max={30} value={courseForm.credits} onChange={(e) => setCourseForm({ ...courseForm, credits: Number(e.target.value) })} />
            </div>
            <Input label="Description" value={courseForm.description} onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })} />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenCourse(false)}>Cancel</Button>
              <Button type="submit" disabled={createCourseMutation.isPending}>Create Course</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
