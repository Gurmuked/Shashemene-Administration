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

export function KebeleDepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [statusMsg, setStatusMsg] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [deptRes, catRes] = await Promise.all([
        apiClient.get('/kebele/departments'),
        apiClient.get('/categories'),
      ]);
      setDepartments(deptRes?.data?.departments || []);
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

  const toggleCategory = (catId) => {
    setSelectedCategories((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);
    try {
      await apiClient.post('/kebele/departments', {
        name: name.trim(),
        description: description.trim(),
        categoryIds: selectedCategories,
      });
      setName('');
      setDescription('');
      setSelectedCategories([]);
      setStatusMsg({ variant: 'success', text: 'Kebele department created.' });
      await loadData();
    } catch (err) {
      setStatusMsg({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (dept) => {
    if (dept.scope !== 'kebele') return;
    setStatusMsg(null);
    try {
      await apiClient.patch(`/kebele/departments/${dept._id}`, {
        isActive: !dept.isActive,
      });
      await loadData();
    } catch (err) {
      setStatusMsg({ variant: 'error', text: err.message });
    }
  };

  if (loading) return <LoadingState message="Loading departments..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Departments</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure local Kebele departments and inspect available city units.
        </p>
      </div>

      {statusMsg && <Alert variant={statusMsg.variant}>{statusMsg.text}</Alert>}

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          {departments.length === 0 ? (
            <EmptyState title="No departments found" />
          ) : (
            departments.map((dept) => (
              <Card key={dept._id}>
                <CardBody className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-slate-900">
                        {dept.name}
                      </h2>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium uppercase text-slate-700">
                        {dept.scope}
                      </span>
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
                  {dept.scope === 'kebele' && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleToggleActive(dept)}
                    >
                      {dept.isActive ? 'Deactivate' : 'Activate'}
                    </Button>
                  )}
                </CardBody>
              </Card>
            ))
          )}
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Add Kebele Department" />
            <CardBody>
              <form onSubmit={handleCreate} className="space-y-3">
                <FormField id="dept-name" label="Department Name" required>
                  <input
                    id="dept-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="dept-desc" label="Description">
                  <textarea
                    id="dept-desc"
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className={inputBaseClasses}
                  />
                </FormField>
                <div>
                  <span className="block text-sm font-medium text-slate-800">
                    Handled Categories
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-1.5 text-xs">
                    {categories.map((cat) => (
                      <label key={cat._id} className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(cat._id)}
                          onChange={() => toggleCategory(cat._id)}
                        />
                        {cat.name}
                      </label>
                    ))}
                  </div>
                </div>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Saving...' : 'Create Department'}
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
