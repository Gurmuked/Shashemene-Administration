import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  ErrorState,
  FormField,
  LoadingState,
  inputBaseClasses,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

export function CityUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [kebeles, setKebeles] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'kebele_admin',
    kebeleId: '',
    password: '',
  });
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (roleFilter) params.set('role', roleFilter);

      const [userRes, kebRes] = await Promise.all([
        apiClient.get(`/users?${params.toString()}`),
        apiClient.get('/kebeles'),
      ]);
      setUsers(userRes?.data?.users || []);
      setKebeles(kebRes?.data?.kebeles || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleProvision = async (e) => {
    e.preventDefault();
    setBanner(null);
    setSubmitting(true);
    try {
      await apiClient.post('/users', {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        role: form.role,
        kebeleId: form.kebeleId || null,
        password: form.password,
      });
      setForm({
        fullName: '',
        email: '',
        phone: '',
        role: 'kebele_admin',
        kebeleId: '',
        password: '',
      });
      setBanner({ variant: 'success', text: 'User account provisioned.' });
      await loadData();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (targetUser) => {
    setBanner(null);
    try {
      await apiClient.patch(`/users/${targetUser._id}/role`, {
        isActive: !targetUser.isActive,
      });
      await loadData();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    }
  };

  if (loading) return <LoadingState message="Loading user accounts..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">User Administration</h1>
          <p className="mt-1 text-sm text-slate-600">
            Provision staff accounts, inspect Kebele scope assignments, and activate/deactivate users.
          </p>
        </div>
        <select
          aria-label="Filter users by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={`${inputBaseClasses} w-52`}
        >
          <option value="">All Roles</option>
          <option value="citizen">Citizen</option>
          <option value="kebele_admin">Kebele Admin</option>
          <option value="department_officer">Department Officer</option>
          <option value="city_admin">City Admin</option>
          <option value="system_admin">System Admin</option>
        </select>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">User</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Kebele Scope</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email || u.phone}</p>
                      </td>
                      <td className="px-4 py-3 text-xs font-medium uppercase text-slate-700">
                        {u.role.replace(/_/g, ' ')}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {u.kebeleId?.name || 'Citywide / None'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {String(u._id) === String(currentUser?._id) ? (
                          <span className="text-xs text-slate-400">Current User</span>
                        ) : (
                          <Button
                            variant={u.isActive ? 'outline' : 'secondary'}
                            size="sm"
                            onClick={() => toggleActive(u)}
                          >
                            {u.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-4">
          <Card>
            <CardHeader title="Provision Staff Account" />
            <CardBody>
              <form onSubmit={handleProvision} className="space-y-3">
                <FormField id="usr-name" label="Full Name" required>
                  <input
                    id="usr-name"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="usr-email" label="Email" required>
                  <input
                    id="usr-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="usr-role" label="Role" required>
                  <select
                    id="usr-role"
                    value={form.role}
                    onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
                    className={inputBaseClasses}
                  >
                    <option value="kebele_admin">Kebele Admin</option>
                    <option value="department_officer">Department Officer</option>
                    <option value="city_admin">City Admin</option>
                    {currentUser?.role === 'system_admin' && (
                      <option value="system_admin">System Admin</option>
                    )}
                  </select>
                </FormField>
                {['kebele_admin', 'department_officer'].includes(form.role) && (
                  <FormField id="usr-kebele" label="Assigned Kebele">
                    <select
                      id="usr-kebele"
                      value={form.kebeleId}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, kebeleId: e.target.value }))
                      }
                      className={inputBaseClasses}
                    >
                      <option value="">-- Select Kebele --</option>
                      {kebeles.map((k) => (
                        <option key={k._id} value={k._id}>
                          {k.name}
                        </option>
                      ))}
                    </select>
                  </FormField>
                )}
                <FormField id="usr-pw" label="Initial Password" required>
                  <input
                    id="usr-pw"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Provisioning...' : 'Provision Account'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
