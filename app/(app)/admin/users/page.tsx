'use client';

import { FormEvent, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { callApi } from '@/lib/apiClient';
import { supabase } from '@/lib/supabaseClient';
import { isApiError } from '@/lib/auth';
import { Avatar, Badge, Button, Card, ErrorBanner, Field, Input, LoadingState, Modal, PageHeader, Select, Tabs, useToast } from '@/components/ui';
import { Icon } from '@/components/icons';
import type { PublicUser, Role } from '@/types/api';

type Tab = 'TEAM' | 'CLIENTS';

function roleLabel(role: Role): string {
  if (role === 'FOUNDER_ADMIN') return 'Founder / Admin';
  if (role === 'CLIENT') return 'Client';
  return 'Employee';
}

const errorText = (err: unknown) => (isApiError(err) ? err.message : err instanceof Error ? err.message : 'Something went wrong.');

export default function UsersPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: () => callApi<PublicUser[]>('admin_list_users'),
    staleTime: 60_000
  });
  const [tab, setTab] = useState<Tab>('TEAM');
  const [query, setQuery] = useState('');
  const [showNew, setShowNew] = useState(false);
  const [editing, setEditing] = useState<PublicUser | null>(null);

  const toggleStatus = useMutation({
    mutationFn: (payload: { p_user_id: string; p_status: string }) => callApi('admin_update_user', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
    }
  });

  const users = useMemo(() => data ?? [], [data]);
  const team = users.filter((u) => u.role !== 'CLIENT');
  const clients = users.filter((u) => u.role === 'CLIENT');
  const q = query.trim().toLowerCase();
  const rows = (tab === 'TEAM' ? team : clients).filter((u) => !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q));

  return (
    <div>
      <PageHeader
        icon="users"
        eyebrow="Admin"
        title="Users"
        subtitle="Your team's logins and the client master. There is no self-signup. Clients don't log in; their email is just contact information you can fill in later."
        actions={
          <Button icon="plus" onClick={() => setShowNew(true)}>
            New user
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'TEAM', label: 'Team', count: team.length },
            { value: 'CLIENTS', label: 'Clients', count: clients.length }
          ]}
        />
        <div className="relative ml-auto w-full sm:w-64">
          <Icon name="search" size={15} className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search name or email…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" />
        </div>
      </div>

      {isLoading || !data ? (
        <LoadingState />
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-4 py-2">Name</th>
                <th className="px-4 py-2">Email</th>
                {tab === 'TEAM' && <th className="px-4 py-2">Role</th>}
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => {
                const placeholder = u.email.endsWith('@clients.mnco.in');
                return (
                  <tr key={u.userId} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/60">
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2.5">
                        <Avatar name={u.name} size={26} />
                        <span className="font-medium text-ink">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-2">
                      {placeholder ? <span className="text-xs text-slate-400 italic">No email yet</span> : <span className="text-slate-600">{u.email}</span>}
                    </td>
                    {tab === 'TEAM' && <td className="px-4 py-2 text-slate-600">{roleLabel(u.role)}</td>}
                    <td className="px-4 py-2">
                      <Badge tone={u.status === 'ACTIVE' ? 'green' : 'slate'} dot>
                        {u.status === 'ACTIVE' ? 'Active' : 'Deactivated'}
                      </Badge>
                    </td>
                    <td className="px-4 py-2 text-right whitespace-nowrap">
                      <button className="mr-3 text-xs font-medium text-brand hover:underline" onClick={() => setEditing(u)}>
                        Edit
                      </button>
                      <button
                        className="text-xs text-slate-500 hover:underline"
                        disabled={toggleStatus.isPending}
                        onClick={() => toggleStatus.mutate({ p_user_id: u.userId, p_status: u.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })}
                      >
                        {u.status === 'ACTIVE' ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">
                    No matches.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </Card>
      )}

      <NewUserModal open={showNew} onClose={() => setShowNew(false)} defaultRole={tab === 'CLIENTS' ? 'CLIENT' : 'EMPLOYEE'} />
      {editing && <EditUserModal user={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function NewUserModal({ open, onClose, defaultRole }: { open: boolean; onClose: () => void; defaultRole: Role }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<Role>(defaultRole);
  const [initialPassword, setInitialPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const createUser = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke('create-user', { body: { name, email, role, initialPassword } });
      if (error) throw error;
      if (data && data.ok === false) throw new Error(data.error?.message ?? 'Failed to create user.');
      return data;
    },
    onSuccess: () => {
      toast(`${name} added`);
      setError(null);
      setName('');
      setEmail('');
      setInitialPassword('');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      onClose();
    },
    onError: (err) => setError(errorText(err))
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    createUser.mutate();
  }

  return (
    <Modal open={open} onClose={onClose} title="New user">
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field label="Name">
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email">
          <Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Role">
          <Select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            <option value="EMPLOYEE">Employee</option>
            <option value="FOUNDER_ADMIN">Founder / Admin</option>
            <option value="CLIENT">Client</option>
          </Select>
        </Field>
        <Field label="Initial password" hint="At least 8 characters.">
          <Input type="text" required minLength={8} value={initialPassword} onChange={(e) => setInitialPassword(e.target.value)} />
        </Field>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon="plus" loading={createUser.isPending}>
            Create user
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function EditUserModal({ user, onClose }: { user: PublicUser; onClose: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const placeholder = user.email.endsWith('@clients.mnco.in');
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(placeholder ? '' : user.email);
  const [error, setError] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: async () => {
      if (name.trim() && name.trim() !== user.name) await callApi('admin_update_user', { p_user_id: user.userId, p_name: name.trim() });
      if (email.trim() && email.trim().toLowerCase() !== user.email) await callApi('admin_set_user_email', { p_user_id: user.userId, p_email: email.trim() });
    },
    onSuccess: () => {
      toast('Saved');
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['users'] });
      queryClient.invalidateQueries({ queryKey: ['compliance'] });
      onClose();
    },
    onError: (err) => setError(errorText(err))
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    save.mutate();
  }

  return (
    <Modal open onClose={onClose} title={`Edit ${roleLabel(user.role).toLowerCase()}`}>
      <form onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field label="Name">
          <Input required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Email" hint={user.role === 'CLIENT' ? 'Contact email. Clients never log in.' : 'This is also their login. They sign in with the new address from now on.'}>
          <Input type="email" placeholder={placeholder ? 'No email yet' : undefined} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        {error && <ErrorBanner message={error} />}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon="check" loading={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
