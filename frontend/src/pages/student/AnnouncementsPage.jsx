import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Megaphone, Pin, Plus, Trash2 } from 'lucide-react';
import { AppShell } from '../../components/layout/AppShell';
import { useAuth } from '../../lib/auth';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select, Textarea } from '../../components/ui/Input';
import { EmptyState } from '../../components/shared/EmptyState';
import { useToast } from '../../components/ui/Toast';
import { formatDateTime } from '../../lib/utils';

export function AnnouncementsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [category, setCategory] = useState('All');
  const [openCreate, setOpenCreate] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', category: 'General', targetRole: '', pinned: false });

  const canPublish = user?.role === 'TEACHER' || user?.role === 'ADMIN';

  const { data, isLoading } = useQuery({
    queryKey: ['announcements', category],
    queryFn: () => api.get(`/college/announcements?category=${encodeURIComponent(category)}`),
  });

  const createMutation = useMutation({
    mutationFn: (payload) =>
      api.post('/college/announcements', {
        ...payload,
        targetRole: payload.targetRole || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      setOpenCreate(false);
      setForm({ title: '', content: '', category: 'General', targetRole: '', pinned: false });
      toast({ title: 'Announcement published', type: 'success' });
    },
    onError: (err) => toast({ title: 'Failed', message: err.message, type: 'error' }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => api.delete(`/college/announcements/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['announcements'] });
      toast({ title: 'Announcement removed', type: 'info' });
    },
  });

  const announcements = data?.announcements || [];

  return (
    <AppShell>
      <div className="max-w-4xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">Announcements &amp; Notices</h1>
            <p className="text-sm text-muted mt-1">Official academic, examination, and campus updates.</p>
          </div>
          {canPublish && (
            <Button onClick={() => setOpenCreate(true)}>
              <Plus className="h-4 w-4" /> Post Announcement
            </Button>
          )}
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {['All', 'General', 'Academics', 'Examinations'].map((c) => (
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

        {isLoading ? (
          <p className="text-sm text-muted">Loading announcements...</p>
        ) : announcements.length === 0 ? (
          <EmptyState icon={Megaphone} title="No announcements" description="Nothing posted in this category yet." />
        ) : (
          <div className="space-y-4">
            {announcements.map((a) => (
              <Card key={a.id} className={a.pinned ? 'border-charcoal/20 bg-butter/20' : ''}>
                <CardContent className="p-6 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="mint">{a.category}</Badge>
                      {a.pinned && (
                        <Badge variant="butter">
                          <Pin className="h-3 w-3" /> Pinned
                        </Badge>
                      )}
                      {a.targetRole && <Badge variant="lavender">{a.targetRole}</Badge>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted">{formatDateTime(a.publishedAt)}</span>
                      {canPublish && (user?.role === 'ADMIN' || a.authorId === user?.id) && (
                        <button
                          onClick={() => deleteMutation.mutate(a.id)}
                          className="p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-red-50"
                          title="Delete announcement"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                  <h3 className="font-serif text-xl font-semibold">{a.title}</h3>
                  <p className="text-sm text-charcoal/85 leading-relaxed">{a.content}</p>
                  <p className="text-xs text-muted pt-1">Posted by {a.author?.fullName}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={openCreate} onClose={() => setOpenCreate(false)} title="Post Announcement">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createMutation.mutate(form);
            }}
            className="space-y-4"
          >
            <Input
              label="Title"
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Category"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              >
                <option value="General">General</option>
                <option value="Academics">Academics</option>
                <option value="Examinations">Examinations</option>
              </Select>
              <Select
                label="Audience"
                value={form.targetRole}
                onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
              >
                <option value="">Everyone</option>
                <option value="STUDENT">Students Only</option>
                <option value="TEACHER">Teachers Only</option>
              </Select>
            </div>
            <Textarea
              label="Message"
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
            />
            <label className="flex items-center gap-2 text-xs font-medium">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
              />
              Pin announcement to top
            </label>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setOpenCreate(false)}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending}>Publish</Button>
            </div>
          </form>
        </Dialog>
      </div>
    </AppShell>
  );
}
