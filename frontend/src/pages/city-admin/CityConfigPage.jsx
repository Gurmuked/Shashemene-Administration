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

export function CityConfigPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [settings, setSettings] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(null);

  const [catForm, setCatForm] = useState({
    name: '',
    slug: '',
    defaultPriority: 'medium',
    routingGuidance: '',
  });
  const [annForm, setAnnForm] = useState({
    title: '',
    body: '',
    audienceType: 'public',
  });

  const loadConfig = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [catRes, setRes, annRes] = await Promise.all([
        apiClient.get('/categories?includeInactive=true'),
        apiClient.get('/settings'),
        apiClient.get('/announcements'),
      ]);
      setCategories(catRes?.data?.categories || []);
      setSettings(setRes?.data?.settings || []);
      setAnnouncements(annRes?.data?.announcements || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setBanner(null);
    try {
      await apiClient.post('/categories', {
        name: catForm.name.trim(),
        slug: catForm.slug.trim().toLowerCase(),
        defaultPriority: catForm.defaultPriority,
        routingGuidance: catForm.routingGuidance.trim(),
      });
      setCatForm({ name: '', slug: '', defaultPriority: 'medium', routingGuidance: '' });
      setBanner({ variant: 'success', text: 'Category created.' });
      await loadConfig();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    }
  };

  const toggleCategoryActive = async (cat) => {
    await apiClient.patch(`/categories/${cat._id}`, { isActive: !cat.isActive });
    await loadConfig();
  };

  const toggleBooleanSetting = async (setting) => {
    setBanner(null);
    try {
      await apiClient.patch(`/settings/${setting.key}`, {
        value: !setting.value,
      });
      setBanner({ variant: 'success', text: `Updated ${setting.key}.` });
      await loadConfig();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    }
  };

  const handlePublishAnnouncement = async (e) => {
    e.preventDefault();
    setBanner(null);
    try {
      await apiClient.post('/announcements', {
        title: annForm.title.trim(),
        body: annForm.body.trim(),
        audienceType: annForm.audienceType,
      });
      setAnnForm({ title: '', body: '', audienceType: 'public' });
      setBanner({ variant: 'success', text: 'Announcement published.' });
      await loadConfig();
    } catch (err) {
      setBanner({ variant: 'error', text: err.message });
    }
  };

  if (loading) return <LoadingState message="Loading platform configuration..." />;
  if (error) return <ErrorState message={error} onRetry={loadConfig} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Platform Configuration & Announcements
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage complaint categories, workflow settings, and citywide public notices.
        </p>
      </div>

      {banner && <Alert variant={banner.variant}>{banner.text}</Alert>}

      {/* System Settings */}
      <Card>
        <CardHeader title="Workflow & Privacy Settings" />
        <CardBody className="divide-y divide-slate-200 p-0">
          {settings.map((s) => (
            <div
              key={s._id}
              className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5"
            >
              <div>
                <p className="font-mono text-sm font-semibold text-slate-900">{s.key}</p>
                <p className="text-xs text-slate-600">{s.description}</p>
              </div>
              {typeof s.value === 'boolean' ? (
                <Button
                  variant={s.value ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => toggleBooleanSetting(s)}
                >
                  {s.value ? 'Enabled' : 'Disabled'}
                </Button>
              ) : (
                <span className="rounded-md bg-slate-100 px-3 py-1 font-mono text-sm font-semibold text-slate-900">
                  {String(s.value)}
                </span>
              )}
            </div>
          ))}
        </CardBody>
      </Card>

      {/* Categories */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <Card>
            <CardHeader title="Complaint Categories" />
            <CardBody className="divide-y divide-slate-200 p-0">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {cat.name}{' '}
                      <span className="font-mono text-xs text-slate-500">
                        ({cat.slug})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">{cat.routingGuidance}</p>
                  </div>
                  <Button
                    variant={cat.isActive ? 'outline' : 'secondary'}
                    size="sm"
                    onClick={() => toggleCategoryActive(cat)}
                  >
                    {cat.isActive ? 'Active' : 'Inactive'}
                  </Button>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-5">
          <Card>
            <CardHeader title="Add Category" />
            <CardBody>
              <form onSubmit={handleCreateCategory} className="space-y-3">
                <FormField id="cat-name" label="Category Name" required>
                  <input
                    id="cat-name"
                    type="text"
                    value={catForm.name}
                    onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="cat-slug" label="Slug (lowercase)" required>
                  <input
                    id="cat-slug"
                    type="text"
                    value={catForm.slug}
                    onChange={(e) => setCatForm((p) => ({ ...p, slug: e.target.value }))}
                    placeholder="e.g. street-drainage"
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="cat-prio" label="Default Priority">
                  <select
                    id="cat-prio"
                    value={catForm.defaultPriority}
                    onChange={(e) =>
                      setCatForm((p) => ({ ...p, defaultPriority: e.target.value }))
                    }
                    className={inputBaseClasses}
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="critical">Critical</option>
                  </select>
                </FormField>
                <FormField id="cat-guide" label="Routing Guidance">
                  <input
                    id="cat-guide"
                    type="text"
                    value={catForm.routingGuidance}
                    onChange={(e) =>
                      setCatForm((p) => ({ ...p, routingGuidance: e.target.value }))
                    }
                    className={inputBaseClasses}
                  />
                </FormField>
                <Button type="submit" className="w-full">
                  Create Category
                </Button>
              </form>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Announcements (City Admin) */}
      {user?.role === 'city_admin' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <Card>
              <CardHeader title="Published Announcements" />
              <CardBody className="divide-y divide-slate-200 p-0">
                {announcements.length === 0 ? (
                  <p className="p-5 text-sm text-slate-500">No announcements yet.</p>
                ) : (
                  announcements.map((a) => (
                    <div key={a._id} className="px-5 py-3">
                      <p className="text-sm font-semibold text-slate-900">{a.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{a.body}</p>
                      <p className="mt-1 text-[11px] uppercase text-slate-400">
                        Audience: {a.audienceType} • {a.isActive ? 'Active' : 'Inactive'}
                      </p>
                    </div>
                  ))
                )}
              </CardBody>
            </Card>
          </div>
          <div className="lg:col-span-5">
            <Card>
              <CardHeader title="Publish Announcement" />
              <CardBody>
                <form onSubmit={handlePublishAnnouncement} className="space-y-3">
                  <FormField id="ann-title" label="Title" required>
                    <input
                      id="ann-title"
                      type="text"
                      value={annForm.title}
                      onChange={(e) =>
                        setAnnForm((p) => ({ ...p, title: e.target.value }))
                      }
                      className={inputBaseClasses}
                    />
                  </FormField>
                  <FormField id="ann-aud" label="Audience">
                    <select
                      id="ann-aud"
                      value={annForm.audienceType}
                      onChange={(e) =>
                        setAnnForm((p) => ({ ...p, audienceType: e.target.value }))
                      }
                      className={inputBaseClasses}
                    >
                      <option value="public">Public Website</option>
                      <option value="citizens">Registered Citizens</option>
                      <option value="kebele_staff">Kebele Staff</option>
                      <option value="all_staff">All Staff</option>
                    </select>
                  </FormField>
                  <FormField id="ann-body" label="Message" required>
                    <textarea
                      id="ann-body"
                      rows={3}
                      value={annForm.body}
                      onChange={(e) =>
                        setAnnForm((p) => ({ ...p, body: e.target.value }))
                      }
                      className={inputBaseClasses}
                    />
                  </FormField>
                  <Button type="submit" className="w-full">
                    Publish Notice
                  </Button>
                </form>
              </CardBody>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}
