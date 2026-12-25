import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, Clock, MapPin, User } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { EmptyState } from '../../components/shared/EmptyState';
import { SUBJECT_COLOR_MAP } from '../../lib/utils';

export function ClassesAndSubjects() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const { data: subjectsData, isLoading: loadingSubjects } = useQuery({
    queryKey: ['subjects', search, category],
    queryFn: () => api.get(`/college/subjects?search=${encodeURIComponent(search)}&category=${encodeURIComponent(category)}`),
  });

  const { data: classesData, isLoading: loadingClasses } = useQuery({
    queryKey: ['classes'],
    queryFn: () => api.get('/college/classes'),
  });

  const subjects = subjectsData?.subjects || [];
  const classes = classesData?.classes || [];

  return (
    <AppShell searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search subjects by name or code...">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Classes &amp; Subjects</h1>
            <p className="text-sm text-muted mt-1">Explore enrolled subjects, faculty assignments, and class schedules.</p>
          </div>
          <div className="flex gap-2">
            {['All', 'Algorithms', 'Systems', 'AI & ML'].map((c) => (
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
                <Card key={s.id}>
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
                      <span>{s.totalModules} Modules</span>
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
                      <span className="text-xs text-muted flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" /> {cls.room || 'Room TBA'}
                      </span>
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
      </div>
    </AppShell>
  );
}
