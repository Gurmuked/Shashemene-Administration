import { useEffect, useState } from 'react';
import { CheckCircle2, MapPin, Upload, X } from 'lucide-react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  FormField,
  LoadingState,
  inputBaseClasses,
} from '../../components/ui';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';
import { LocationMapPicker } from '../../components/maps/LeafletMap';

const PRIORITIES = [
  { value: 'low', label: 'Low — non-urgent issue with limited impact' },
  { value: 'medium', label: 'Medium — neighborhood or recurring service issue' },
  { value: 'high', label: 'High — significant disruption affecting multiple residents' },
  { value: 'critical', label: 'Critical — potential safety hazard (non-emergency)' },
];

export function ReportProblemPage() {
  const { user } = useAuth();
  const [categories, setCategories] = useState([]);
  const [kebeles, setKebeles] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);

  const [form, setForm] = useState({
    categoryId: '',
    kebeleId: user?.kebeleId?._id || '',
    title: '',
    description: '',
    address: '',
    priority: 'medium',
    latitude: '',
    longitude: '',
    consentAccepted: false,
  });
  const [files, setFiles] = useState([]);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [geoStatus, setGeoStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([apiClient.get('/categories'), apiClient.get('/kebeles')])
      .then(([catRes, kebRes]) => {
        if (!active) return;
        const cats = catRes?.data?.categories || [];
        const kebs = kebRes?.data?.kebeles || [];
        setCategories(cats);
        setKebeles(kebs);
        setForm((prev) => ({
          ...prev,
          categoryId: prev.categoryId || cats[0]?._id || '',
          kebeleId:
            prev.kebeleId || user?.kebeleId?._id || kebs[0]?._id || '',
          priority: prev.priority || cats[0]?.defaultPriority || 'medium',
        }));
      })
      .catch(() => {
        if (active) {
          setSubmitError(
            'Could not load categories or Kebeles from the server. Please reload.'
          );
        }
      })
      .finally(() => {
        if (active) setCatalogLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.kebeleId?._id]);

  const selectedCategory = categories.find((c) => c._id === form.categoryId);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleFileChange = (e) => {
    const incoming = Array.from(e.target.files || []);
    const combined = [...files, ...incoming].slice(0, 5);
    setFiles(combined);
    e.target.value = '';
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Browser geolocation is not supported on this device.');
      return;
    }
    setGeoStatus('Detecting coordinates...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        updateField('latitude', pos.coords.latitude.toFixed(6));
        updateField('longitude', pos.coords.longitude.toFixed(6));
        setGeoStatus('GPS coordinates captured.');
      },
      () => {
        setGeoStatus(
          'Unable to obtain GPS coordinates. You may enter your written address or coordinates manually.'
        );
      },
      { timeout: 8000 }
    );
  };

  const validateForm = () => {
    const errors = {};
    if (!form.categoryId) errors.categoryId = 'Select a category.';
    if (!form.kebeleId) errors.kebeleId = 'Select a Kebele.';
    if (form.title.trim().length < 5) {
      errors.title = 'Title must be at least 5 characters.';
    }
    if (form.description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters.';
    }
    if (form.address.trim().length < 3) {
      errors.address = 'Provide a neighborhood, street, or landmark.';
    }
    const hasLat = form.latitude.trim() !== '';
    const hasLng = form.longitude.trim() !== '';
    if (hasLat !== hasLng) {
      errors.coordinates = 'Provide both latitude and longitude, or leave both empty.';
    } else if (hasLat && hasLng) {
      const lat = Number(form.latitude);
      const lng = Number(form.longitude);
      if (
        !Number.isFinite(lat) ||
        lat < -90 ||
        lat > 90 ||
        !Number.isFinite(lng) ||
        lng < -180 ||
        lng > 180
      ) {
        errors.coordinates = 'Enter valid latitude (-90..90) and longitude (-180..180).';
      }
    }
    if (!form.consentAccepted) {
      errors.consentAccepted = 'Please confirm the reporting and privacy notice.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (!validateForm()) return;

    const payload = new FormData();
    payload.append('categoryId', form.categoryId);
    payload.append('kebeleId', form.kebeleId);
    payload.append('title', form.title.trim());
    payload.append('description', form.description.trim());
    payload.append('address', form.address.trim());
    payload.append('priority', form.priority);

    if (form.latitude.trim() && form.longitude.trim()) {
      payload.append(
        'location',
        JSON.stringify({
          type: 'Point',
          coordinates: [Number(form.longitude), Number(form.latitude)],
        })
      );
    }

    for (const file of files) {
      payload.append('attachments', file);
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/complaints', payload);
      setSubmittedResult(res.data);
    } catch (err) {
      // Preserve ALL entered form fields & selected files so citizen never loses data (SRS §11.6)
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (catalogLoading) return <LoadingState message="Preparing complaint form..." />;

  if (submittedResult) {
    return (
      <Card>
        <CardBody className="space-y-4 py-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-green-100 text-green-700">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            Complaint Submitted Successfully
          </h1>
          <p className="text-sm text-slate-600">
            Save your unique tracking reference number below to follow progress:
          </p>
          <p className="inline-block rounded-lg border border-blue-200 bg-blue-50 px-5 py-2.5 font-mono text-xl font-bold text-blue-900">
            {submittedResult.complaintNumber}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Button to={`/citizen/complaints/${submittedResult.complaint._id}`}>
              View Complaint Detail
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setSubmittedResult(null);
                setFiles([]);
                setForm((prev) => ({
                  ...prev,
                  title: '',
                  description: '',
                  address: '',
                  latitude: '',
                  longitude: '',
                  consentAccepted: false,
                }));
              }}
            >
              Submit Another Report
            </Button>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Report a Problem</h1>
        <p className="mt-1 text-sm text-slate-600">
          Submit a local public-service issue to your Kebele queue.
        </p>
      </div>

      {submitError && (
        <Alert variant="error" title="Submission failed — your form inputs were preserved">
          {submitError}
        </Alert>
      )}

      <Card>
        <CardHeader title="Complaint Details" />
        <CardBody>
          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="report-category"
                label="Service Category"
                required
                hint={selectedCategory?.routingGuidance}
                error={fieldErrors.categoryId}
              >
                <select
                  id="report-category"
                  value={form.categoryId}
                  onChange={(e) => updateField('categoryId', e.target.value)}
                  className={inputBaseClasses}
                >
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat._id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField
                id="report-kebele"
                label="Kebele"
                required
                error={fieldErrors.kebeleId}
              >
                <select
                  id="report-kebele"
                  value={form.kebeleId}
                  onChange={(e) => updateField('kebeleId', e.target.value)}
                  className={inputBaseClasses}
                >
                  {kebeles.map((k) => (
                    <option key={k._id} value={k._id}>
                      {k.name}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            <FormField
              id="report-title"
              label="Complaint Title"
              required
              error={fieldErrors.title}
            >
              <input
                id="report-title"
                type="text"
                value={form.title}
                onChange={(e) => updateField('title', e.target.value)}
                placeholder="Brief summary of the issue"
                className={inputBaseClasses}
              />
            </FormField>

            <FormField
              id="report-description"
              label="Detailed Description"
              required
              error={fieldErrors.description}
            >
              <textarea
                id="report-description"
                rows={4}
                value={form.description}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Describe what happened, how long it has persisted, and who is affected."
                className={inputBaseClasses}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="report-address"
                label="Neighborhood / Written Address"
                required
                error={fieldErrors.address}
              >
                <input
                  id="report-address"
                  type="text"
                  value={form.address}
                  onChange={(e) => updateField('address', e.target.value)}
                  placeholder="Street, block, or nearby landmark"
                  className={inputBaseClasses}
                />
              </FormField>

              <FormField id="report-priority" label="Urgency / Priority">
                <select
                  id="report-priority"
                  value={form.priority}
                  onChange={(e) => updateField('priority', e.target.value)}
                  className={inputBaseClasses}
                >
                  {PRIORITIES.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </FormField>
            </div>

            {/* Optional GeoJSON coordinates (enhanced with Leaflet pin in Phase 6) */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-medium text-slate-800">
                    Optional GPS Coordinates (Longitude / Latitude)
                  </p>
                  <p className="text-xs text-slate-500">
                    Helps field staff pinpoint the exact site (stored as GeoJSON Point).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleUseCurrentLocation}
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  Use My Current Location
                </Button>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <FormField id="report-lat" label="Latitude">
                  <input
                    id="report-lat"
                    type="text"
                    value={form.latitude}
                    onChange={(e) => updateField('latitude', e.target.value)}
                    placeholder="e.g. 7.2010"
                    className={inputBaseClasses}
                  />
                </FormField>
                <FormField id="report-lng" label="Longitude">
                  <input
                    id="report-lng"
                    type="text"
                    value={form.longitude}
                    onChange={(e) => updateField('longitude', e.target.value)}
                    placeholder="e.g. 38.5980"
                    className={inputBaseClasses}
                  />
                </FormField>
              </div>
              <LocationMapPicker
                latitude={form.latitude}
                longitude={form.longitude}
                onSelect={(lat, lng) => {
                  updateField('latitude', lat);
                  updateField('longitude', lng);
                  setGeoStatus('Map pin coordinates updated.');
                }}
                onClear={() => {
                  updateField('latitude', '');
                  updateField('longitude', '');
                  setGeoStatus('');
                }}
              />
              {geoStatus && <p className="text-xs text-slate-600">{geoStatus}</p>}
              {fieldErrors.coordinates && (
                <p className="text-xs font-medium text-red-600">
                  {fieldErrors.coordinates}
                </p>
              )}
            </div>

            {/* Optional Image Uploads */}
            <div className="space-y-2">
              <label
                htmlFor="report-files"
                className="block text-sm font-medium text-slate-800"
              >
                Supporting Images (Optional — JPEG, PNG, WEBP; max 5 files, 5MB each)
              </label>
              <label
                htmlFor="report-files"
                className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                Choose image files
                <input
                  id="report-files"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
              {files.length > 0 && (
                <ul className="space-y-1.5">
                  {files.map((file, idx) => (
                    <li
                      key={`${file.name}-${idx}`}
                      className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs"
                    >
                      <span className="truncate">
                        {file.name} ({Math.round(file.size / 1024)} KB)
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        className="text-slate-500 hover:text-red-600"
                        aria-label={`Remove ${file.name}`}
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Privacy / Non-emergency consent */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
              <label className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={form.consentAccepted}
                  onChange={(e) => updateField('consentAccepted', e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <span>
                  I understand my contact details and location are used only to process
                  this complaint and are not published on public tracking views, and that
                  this form is not for life-threatening emergencies.
                </span>
              </label>
              {fieldErrors.consentAccepted && (
                <p className="mt-1.5 font-medium text-red-600">
                  {fieldErrors.consentAccepted}
                </p>
              )}
            </div>

            <Button type="submit" disabled={submitting}>
              {submitting ? 'Submitting complaint...' : 'Submit Complaint'}
            </Button>
          </form>
        </CardBody>
      </Card>
    </div>
  );
}
