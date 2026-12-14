import { useEffect, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  CardBody,
  CardHeader,
  FormField,
  inputBaseClasses,
} from '../../components/ui';
import { useAuth } from '../../context/AuthContext';
import { useLocale } from '../../context/LocaleContext';
import { apiClient } from '../../services/apiClient';

export function CitizenProfilePage() {
  const { user, updateProfile } = useAuth();
  const { languages, setLocale } = useLocale();
  const [kebeles, setKebeles] = useState([]);

  const [profileForm, setProfileForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    preferredLanguage: user?.preferredLanguage || 'en',
    kebeleId: user?.kebeleId?._id || '',
  });
  const [profileStatus, setProfileStatus] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordStatus, setPasswordStatus] = useState(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    apiClient
      .get('/kebeles')
      .then((res) => setKebeles(res?.data?.kebeles || []))
      .catch(() => {});
  }, []);

  const isCitizen = user?.role === 'citizen';

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileStatus(null);
    setSavingProfile(true);
    try {
      const payload = {
        fullName: profileForm.fullName.trim(),
        email: profileForm.email.trim() || undefined,
        phone: profileForm.phone.trim() || undefined,
        preferredLanguage: profileForm.preferredLanguage,
      };
      if (isCitizen && profileForm.kebeleId) {
        payload.kebeleId = profileForm.kebeleId;
      }
      const updated = await updateProfile(payload);
      setLocale(updated.preferredLanguage);
      setProfileStatus({
        variant: 'success',
        text: 'Profile updated successfully.',
      });
    } catch (err) {
      setProfileStatus({ variant: 'error', text: err.message });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setPasswordStatus(null);
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordStatus({
        variant: 'error',
        text: 'New passwords do not match.',
      });
      return;
    }
    setSavingPassword(true);
    try {
      await apiClient.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setPasswordStatus({
        variant: 'success',
        text: 'Password updated successfully.',
      });
    } catch (err) {
      setPasswordStatus({ variant: 'error', text: err.message });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile & Security</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your contact details, primary Kebele, language preference, and password.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Personal Information"
            subtitle="Changing email or phone resets contact verification status."
          />
          <CardBody>
            {profileStatus && (
              <Alert variant={profileStatus.variant} className="mb-4">
                {profileStatus.text}
              </Alert>
            )}
            <form onSubmit={handleProfileSave} className="space-y-4">
              <FormField id="prof-name" label="Full Name" required>
                <input
                  id="prof-name"
                  type="text"
                  value={profileForm.fullName}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, fullName: e.target.value }))
                  }
                  className={inputBaseClasses}
                />
              </FormField>

              <FormField id="prof-email" label="Email Address">
                <input
                  id="prof-email"
                  type="email"
                  value={profileForm.email}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, email: e.target.value }))
                  }
                  className={inputBaseClasses}
                />
              </FormField>

              <FormField id="prof-phone" label="Phone Number">
                <input
                  id="prof-phone"
                  type="tel"
                  value={profileForm.phone}
                  onChange={(e) =>
                    setProfileForm((p) => ({ ...p, phone: e.target.value }))
                  }
                  className={inputBaseClasses}
                />
              </FormField>

              <div className="grid gap-4 sm:grid-cols-2">
                {isCitizen ? (
                  <FormField id="prof-kebele" label="Primary Kebele">
                    <select
                      id="prof-kebele"
                      value={profileForm.kebeleId}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, kebeleId: e.target.value }))
                      }
                      className={inputBaseClasses}
                    >
                      {kebeles.map((k) => (
                        <option key={k._id} value={k._id}>
                          {k.name}
                        </option>
                      ))}
                    </select>
                  </FormField>
                ) : (
                  <FormField id="prof-kebele-ro" label="Assigned Kebele Scope">
                    <input
                      id="prof-kebele-ro"
                      type="text"
                      disabled
                      value={
                        user?.kebeleIds?.length
                          ? user.kebeleIds.map((k) => k.name).join(', ')
                          : user?.kebeleId?.name || 'Citywide / Unscoped'
                      }
                      className={inputBaseClasses}
                    />
                  </FormField>
                )}

                <FormField id="prof-lang" label="Preferred Language">
                  <select
                    id="prof-lang"
                    value={profileForm.preferredLanguage}
                    onChange={(e) =>
                      setProfileForm((p) => ({
                        ...p,
                        preferredLanguage: e.target.value,
                      }))
                    }
                    className={inputBaseClasses}
                  >
                    {languages.map((lang) => (
                      <option key={lang.code} value={lang.code}>
                        {lang.nativeLabel}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>

              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? 'Saving...' : 'Save Profile'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Change Password" />
          <CardBody>
            {passwordStatus && (
              <Alert variant={passwordStatus.variant} className="mb-4">
                {passwordStatus.text}
              </Alert>
            )}
            <form onSubmit={handlePasswordSave} className="space-y-4">
              <FormField id="pw-current" label="Current Password" required>
                <input
                  id="pw-current"
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({
                      ...p,
                      currentPassword: e.target.value,
                    }))
                  }
                  className={inputBaseClasses}
                />
              </FormField>
              <FormField
                id="pw-new"
                label="New Password"
                required
                hint="At least 8 characters with letters and numbers."
              >
                <input
                  id="pw-new"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                  }
                  className={inputBaseClasses}
                />
              </FormField>
              <FormField id="pw-confirm" label="Confirm New Password" required>
                <input
                  id="pw-confirm"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(e) =>
                    setPasswordForm((p) => ({
                      ...p,
                      confirmPassword: e.target.value,
                    }))
                  }
                  className={inputBaseClasses}
                />
              </FormField>

              <Button type="submit" variant="secondary" disabled={savingPassword}>
                {savingPassword ? 'Updating...' : 'Update Password'}
              </Button>
            </form>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
