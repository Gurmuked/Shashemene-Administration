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

export function CityDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [kebeles, setKebeles] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    scope: 'city',
    kebeleId: '',
    description: '',
    categoryIds: [],
  });
  const [banner, setBanner] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deptRes, kebRes, catRes] = await Promise.all([
        apiClient.get('/city/departments'),
        apiClient.get('/city/kebeles'),
        apiClient.get('/categories'),
      ]);
      setDepartments(deptRes?.data?.departments || []);
      setKebeles(kebRes?.data?.kebeles || []);
      setCategories(catRes?.data?.categories || []);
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
    setBanner(null);
    setSubmitting(true);
    try {
      await apiClient.post('/city/departments', {
        name: form.name.trim(),
        scope: form.scope,
        kebeleId: form.scope === 'kebele' ? form.kebeleId || null : null,
        description: form.description.trim(),
        categoryIds: form.categoryIds,
      });
      setForm({ name: '', scope: 'city', kebeleId: '', description: '', categoryIds: [] });
      setBanner({ variant: 'success', text: 'Department created.' });
      await loadData();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (dept) => {
    await apiClient.patch(`/city/departments/${dept._id}`, {
      isActive: !dept.isActive,
    });
    await loadData();
  };

  if (loading) return <LoadingState message="Loading departments..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Department Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage citywide and Kebele-level departments and category routing mappings.
        </p>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {departments.map((dept) => (
            <Card key={dept._id}>
              <CardBody className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{dept.name}</h2>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-700">
                      {dept.scope}
                    </span>
                    {dept.kebeleId?.name && (
                      <span className="text-xs text-slate-500">{dept.kebeleId.name}</span>
                    )}
                  </div>
                  {dept.description && (
                    <p className="mt-1 text-xs text-slate-600">{dept.description}</p>
                  )}
                  {dept.categoryIds?.length > 0 && (
                    <p className="mt-1 text-xs text-slate-500">
                      Categories: {dept.categoryIds.map((c) => c.name).join(', ')}
                    </p>
                  )}
                </div>
                <Button
                  variant={dept.isActive ? 'outline' : 'secondary'}
                  size="sm"
                  onClick={() => toggleActive(dept)}
                >
                  {dept.isActive ? 'Active (Disable)' : 'Inactive (Enable)'}
                </Button>
              </CardBody>
            </Card>
          ))}
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Create Department" />
            <CardBody>
              <form onSubmit={handleCreate} className="space-y-3">
                <FormField id="cdept-name" label="Department Name" required>
                  <input
                    id="cdept-name"
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="cdept-scope" label="Scope">
                  <select
                    id="cdept-scope"
                    value={form.scope}
                    onChange={(e) => setForm((p) => ({ ...p, scope: e.target.value }))}
                    className={inputBaseClasses}
                  >
                    <option value="city">Citywide</option>
                    <option value="kebele">Kebele-scoped</option>
                  </select>
                </FormField>
                {form.scope === 'kebele' && (
                  <FormField id="cdept-kebele" label="Kebele">
                    <select
                      id="cdept-kebele"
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
                <FormField id="cdept-desc" label="Description">
                  <textarea
                    id="cdept-desc"
                    rows={2}
                    value={form.description}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, description: e.target.value }))
                    }
                    className={inputBaseClasses}
                  />
                </FormField>
                <div>
                  <span className="block text-sm font-medium text-slate-800">
                    Categories
                  </span>
                  <div className="mt-1 grid grid-cols-2 gap-1 text-xs">
                    {categories.map((cat) => (
                      <label key={cat._id} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={form.categoryIds.includes(cat._id)}
                          onChange={() =>
                            setForm((p) => ({
                              ...p,
                              categoryIds: p.categoryIds.includes(cat._id)
                                ? p.categoryIds.filter((id) => id !== cat._id)
                                : [...p.categoryIds, cat._id],
                            }))
                          }
                        />
                        {cat.name}
                      </label>
                    ))}
                  </div>
                </div>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Creating...' : 'Create Department'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
