import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, CardBody, FormField, inputBaseClasses } from '../../components/ui';
import { apiClient } from '../../services/apiClient';
import { useAuth } from '../../context/AuthContext';

const DEV_SAMPLE_KEBELES = Array.from({ length: 8 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return { code: `KEBELE-${num}`, name: `Kebele ${num}` };
});

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [kebeles, setKebeles] = useState(DEV_SAMPLE_KEBELES);
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    kebeleCode: 'KEBELE-01',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [statusMessage, setStatusMessage] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient
      .get('/kebeles')
      .then((res) => {
        if (!active) return;
        const list = res?.data?.kebeles;
        if (Array.isArray(list) && list.length > 0) {
          setKebeles(list);
          setForm((prev) => ({
            ...prev,
            kebeleCode: list.some((k) => k.code === prev.kebeleCode)
              ? prev.kebeleCode
              : list[0].code,
          }));
        }
      })
      .catch(() => {
        // Keep local sample list if API is offline
      });
    return () => {
      active = false;
    };
  }, []);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (form.fullName.trim().length < 2) errors.fullName = 'Enter your full name.';
    if (!form.email.includes('@')) errors.email = 'Enter a valid email address.';
    if (form.phone.trim().length < 9) errors.phone = 'Enter a valid phone number.';
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setStatusMessage(null);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        kebeleCode: form.kebeleCode,
        password: form.password,
      });
      navigate('/citizen/dashboard', { replace: true });
    } catch (err) {
      setStatusMessage({
        variant: 'error',
        text: err.message,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 sm:px-6">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Citizen Registration</h1>
            <p className="mt-1 text-sm text-slate-600">
              Create your resident account to submit complaints and receive live status
              updates.
            </p>
          </div>

          {statusMessage && (
            <Alert variant={statusMessage.variant}>{statusMessage.text}</Alert>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField
              id="reg-fullname"
              label="Full Name"
              required
              error={fieldErrors.fullName}
            >
              <input
                id="reg-fullname"
                type="text"
                value={form.fullName}
                onChange={(e) => updateField('fullName', e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="reg-email" label="Email" required error={fieldErrors.email}>
                <input
                  id="reg-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => updateField('email', e.target.value)}
                  className={inputBaseClasses}
                />
              </FormField>

              <FormField id="reg-phone" label="Phone Number" required error={fieldErrors.phone}>
                <input
                  id="reg-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+2519..."
                  className={inputBaseClasses}
                />
              </FormField>
            </div>

            <FormField
              id="reg-kebele"
              label="Primary Kebele"
              required
              hint="Select your Kebele (Kebele 01–08)."
            >
              <select
                id="reg-kebele"
                value={form.kebeleCode}
                onChange={(e) => updateField('kebeleCode', e.target.value)}
                className={inputBaseClasses}
              >
                {kebeles.map((k) => (
                  <option key={k.code} value={k.code}>
                    {k.name}
                  </option>
                ))}
              </select>
            </FormField>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="reg-password"
                label="Password"
                required
                error={fieldErrors.password}
              >
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  value={form.password}
                  onChange={(e) => updateField('password', e.target.value)}
                  className={inputBaseClasses}
                />
              </FormField>

              <FormField
                id="reg-confirm"
                label="Confirm Password"
                required
                error={fieldErrors.confirmPassword}
              >
                <input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={form.confirmPassword}
                  onChange={(e) => updateField('confirmPassword', e.target.value)}
                  className={inputBaseClasses}
                />
              </FormField>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Creating account...' : 'Create Citizen Account'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-blue-700 hover:underline">
              Sign in here
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
