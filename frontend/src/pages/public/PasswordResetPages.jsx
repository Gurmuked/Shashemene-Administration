import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Button, Card, CardBody, FormField, inputBaseClasses } from '../../components/ui';
import { apiClient } from '../../services/apiClient';

export function ForgotPasswordPage() {
  const [identifier, setIdentifier] = useState('');
  const [error, setError] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSentMessage('');
    if (!identifier.trim()) {
      setError('Enter your registered email or phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/forgot-password', {
        identifier: identifier.trim(),
      });
      setSentMessage(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Forgot Password</h1>
            <p className="mt-1 text-sm text-slate-600">
              Request password reset instructions for your SSCRCMS account.
            </p>
          </div>

          {error && <Alert variant="error">{error}</Alert>}
          {sentMessage && <Alert variant="success">{sentMessage}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <FormField id="forgot-id" label="Email or Phone Number" required>
              <input
                id="forgot-id"
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Sending...' : 'Send Reset Instructions'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            <Link to="/login" className="font-semibold text-blue-700 hover:underline">
              Back to Sign In
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}

export function ResetPasswordPage() {
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [status, setStatus] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    if (newPassword !== confirmPassword) {
      setStatus({ variant: 'error', text: 'Passwords do not match.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post('/auth/reset-password', {
        token: token.trim(),
        newPassword,
      });
      setStatus({ variant: 'success', text: res.message });
    } catch (err) {
      setStatus({ variant: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card>
        <CardBody className="space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Reset Password</h1>
            <p className="mt-1 text-sm text-slate-600">
              Enter your reset token and choose a new password.
            </p>
          </div>

          {status && <Alert variant={status.variant}>{status.text}</Alert>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <FormField id="reset-token" label="Reset Token" required>
              <input
                id="reset-token"
                type="text"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <FormField id="reset-pw" label="New Password" required>
              <input
                id="reset-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <FormField id="reset-pw-confirm" label="Confirm Password" required>
              <input
                id="reset-pw-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={inputBaseClasses}
              />
            </FormField>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? 'Resetting...' : 'Reset Password'}
            </Button>
          </form>

          <p className="text-center text-sm text-slate-600">
            <Link to="/login" className="font-semibold text-blue-700 hover:underline">
              Sign in with new password
            </Link>
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
