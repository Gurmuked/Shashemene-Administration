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

export function CityKebelesPage() {
  const [kebeles, setKebeles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadKebeles = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiClient.get('/city/kebeles');
      setKebeles(res?.data?.kebeles || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKebeles();
  }, [loadKebeles]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setBanner(null);
    setSubmitting(true);
    try {
      await apiClient.post('/city/kebeles', {
        name: form.name.trim(),
        code: form.code.trim(),
        description: form.description.trim(),
      });
      setForm({ name: '', code: '', description: '' });
      setBanner({ variant: 'success', text: 'Kebele record created.' });
      await loadKebeles();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (kebele) => {
    setBanner(null);
    try {
      await apiClient.patch(`/city/kebeles/${kebele._id}`, {
        isActive: !kebele.isActive,
      });
      await loadKebeles();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    }
  };

  if (loading) return <LoadingState message="Loading Kebele records..." />;
  if (error) return <ErrorState message={error} onRetry={loadKebeles} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kebele Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Maintain verified Shashemene Kebele administrative units (soft deactivation preserves complaint history).
        </p>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Name</th>
                    <th className="px-4 py-3">Origin</th>
                    <th className="px-4 py-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 bg-white">
                  {kebeles.map((k) => (
                    <tr key={k._id}>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-800">
                        {k.code}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900">{k.name}</p>
                        {k.description && (
                          <p className="text-xs text-slate-500">{k.description}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {k.isSampleFixture ? 'Sample Dev Fixture' : 'Verified Record'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Button
                          variant={k.isActive ? 'outline' : 'secondary'}
                          size="sm"
                          onClick={() => toggleActive(k)}
                        >
                          {k.isActive ? 'Active (Deactivate)' : 'Inactive (Enable)'}
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Add Kebele Unit" />
            <CardBody>
              <form onSubmit={handleCreate} className="space-y-3">
                <FormField id="keb-name" label="Kebele Name" required>
                  <input
                    id="keb-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g. Kebele 09"
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="keb-code" label="Unique Code" required>
                  <input
                    id="keb-code"
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
                    placeholder="e.g. KEBELE-09"
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="keb-desc" label="Description">
                  <textarea
                    id="keb-desc"
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className={inputBaseClasses}
                  />
                </FormField>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Creating...' : 'Create Kebele'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
