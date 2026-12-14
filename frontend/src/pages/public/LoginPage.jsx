import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Alert, Button, Card, CardBody, FormField, inputBaseClasses } from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { getRoleHomePath } from '../../utils/roleRouting';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    if (!identifier.trim()) errors.identifier = 'Email or phone number is required.';
    if (!password) errors.password = 'Password is required.';

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    setErrorMessage('');
    try {
      const user = await login({
        identifier: identifier.trim(),
        password,
      });
      const fallback = getRoleHomePath(user.role);
      const rolePrefix = `/${fallback.split('/')[1]}/`;
      const requestedFrom = location.state?.from?.pathname;
      const target =
        requestedFrom && requestedFrom.startsWith(rolePrefix)
          ? requestedFrom
          : fallback;
      navigate(target, { replace: true });
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Sign In</h1>
            <p className="mt-1 text-sm text-slate-600">
              Access your Citizen, Kebele, Officer, or City Administration portal.
            </p>
          </div>

          {errorMessage && <Alert variant="error">{errorMessage}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField
              id="login-identifier"
              label="Email or Phone Number"
              required
              error={fieldErrors.identifier}
            >
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="citizen@example.com or +251..."
                className={inputBaseClasses}
              />
            </FormField>

            <FormField
              id="login-password"
              label="Password"
              required
              error={fieldErrors.password}
            >
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-blue-700 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            New resident?{' '}
            <Link to="/register" className="font-semibold text-blue-700 hover:underline">
              Register an account
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
