import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '../../components/layout/AppShell';
import { api } from '../../lib/api';
import { Card, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';

export function AdminUsersPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', search, roleFilter],
    queryFn: () => api.get(`/admin/users?search=${encodeURIComponent(search)}&role=${roleFilter}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => api.patch(`/admin/users/${id}`, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast({ title: 'User updated', type: 'success' });
    },
    onError: (err) => toast({ title: 'Update failed', message: err.message, type: 'error' }),
  });

  const users = data?.users || [];

  return (
    <AppShell searchValue={search} onSearchChange={setSearch} searchPlaceholder="Search users by name or email...">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-3xl font-semibold">User Management</h1>
            <p className="text-sm text-muted mt-1">Manage student, teacher, and administrator roles and account status.</p>
          </div>
          <div className="flex gap-2">
            {['ALL', 'STUDENT', 'TEACHER', 'ADMIN'].map((r) => (
              <button
                key={r}
                onClick={() => setRoleFilter(r)}
                className={`rounded-2xl px-3.5 py-1.5 text-xs font-semibold border transition ${
                  roleFilter === r ? 'bg-charcoal text-ivory border-charcoal' : 'bg-white border-charcoal/10'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>

        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-stone/70 border-b border-charcoal/10 text-xs uppercase text-muted">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-charcoal/[0.06]">
                {isLoading ? (
                  <tr><td colSpan={4} className="px-5 py-6 text-center text-muted">Loading users...</td></tr>
                ) : (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td className="px-5 py-3.5 font-medium">{u.fullName}</td>
                      <td className="px-5 py-3.5 text-muted text-xs">{u.email}</td>
                      <td className="px-5 py-3.5">
                        <select
                          value={u.role}
                          onChange={(e) => updateMutation.mutate({ id: u.id, payload: { role: e.target.value } })}
                          className="rounded-xl border border-charcoal/15 bg-white px-2.5 py-1 text-xs font-medium"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="TEACHER">TEACHER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                      <td className="px-5 py-3.5">
                        <select
                          value={u.status}
                          onChange={(e) => updateMutation.mutate({ id: u.id, payload: { status: e.target.value } })}
                          className="rounded-xl border border-charcoal/15 bg-white px-2.5 py-1 text-xs font-medium"
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="SUSPENDED">SUSPENDED</option>
                          <option value="PENDING">PENDING</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
}
