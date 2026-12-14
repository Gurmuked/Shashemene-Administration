import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  ErrorState,
  FormField,
  LoadingState,
  inputBaseClasses,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function KebeleOfficersPage() {
  const [officers, setOfficers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    departmentId: '',
    password: '',
  });
  const [statusMsg, setStatusMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [offRes, deptRes] = await Promise.all([
        apiClient.get('/kebele/officers'),
        apiClient.get('/kebele/departments'),
      ]);
      setOfficers(offRes?.data?.officers || []);
      setDepartments(deptRes?.data?.departments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);
    try {
      await apiClient.post('/kebele/officers', {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim() || undefined,
        departmentId: form.departmentId || undefined,
        password: form.password,
      });
      setForm({ fullName: '', email: '', phone: '', departmentId: '', password: '' });
      setStatusMsg({ variant: 'success', text: 'Department officer created.' });
      await loadData();
    } catch (err) {
      setStatusMsg({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (officer) => {
    setStatusMsg(null);
    try {
      await apiClient.patch(`/kebele/officers/${officer._id}`, {
        isActive: !officer.isActive,
      });
      setStatusMsg({
        variant: 'success',
        text: `${officer.fullName} ${officer.isActive ? 'deactivated' : 'activated'}.`,
      });
      await loadData();
    } catch (err) {
      setStatusMsg({ variant: 'error', text: err.message });
    }
  };

  if (loading) return <LoadingState message="Loading Kebele officers..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Department Officers</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage officers assigned within your Kebele scope.
        </p>
      </div>

      {statusMsg && <Alert variant={statusMsg.variant}>{statusMsg.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          {officers.length === 0 ? (
            <EmptyState
              title="No officers in this Kebele"
              description="Provision a department officer using the form."
            />
          ) : (
            <Card>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                    <tr>
                      <th className="px-4 py-3">Officer</th>
                      <th className="px-4 py-3">Department</th>
                      <th className="px-4 py-3">Active Cases</th>
                      <th className="px-4 py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 bg-white">
                    {officers.map((o) => (
                      <tr key={o._id}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-900">{o.fullName}</p>
                          <p className="text-xs text-slate-500">{o.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          {o.departmentId?.name || 'Unassigned'}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-800">
                          {o.activeCaseCount ?? 0}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            variant={o.isActive ? 'outline' : 'secondary'}
                            size="sm"
                            onClick={() => toggleActive(o)}
                          >
                            {o.isActive ? 'Active (Disable)' : 'Inactive (Enable)'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Provision Kebele Officer" />
            <CardBody>
              <form onSubmit={handleCreate} className="space-y-3">
                <FormField id="off-name" label="Full Name" required>
                  <input
                    id="off-name"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="off-email" label="Email" required>
                  <input
                    id="off-email"
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="off-phone" label="Phone">
                  <input
                    id="off-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="off-dept" label="Department">
                  <select
                    id="off-dept"
                    value={form.departmentId}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, departmentId: e.target.value }))
                    }
                    className={inputBaseClasses}
                  >
                    <option value="">-- Optional Department --</option>
                    {departments
                      .filter((d) => d.isActive)
                      .map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.name}
                        </option>
                      ))}
                  </select>
                </FormField>
                <FormField id="off-pw" label="Initial Password" required>
                  <input
                    id="off-pw"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Creating...' : 'Create Officer Account'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
