import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import { LocaleProvider } from './context/LocaleContext';
import { ReportProblemPage } from './pages/citizen/ReportProblemPage';
import { TrackPublicPage } from './pages/public/TrackPublicPage';
import { KebeleDashboardPage } from './pages/kebele/KebeleDashboardPage';
import { CityDashboardPage } from './pages/city-admin/CityDashboardPage';

function makeJsonResponse(body, ok = true, status = 200) {
  return {
    ok,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => body,
  };
}

describe('SSCRCMS Frontend (Phase 1 & Phase 3)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders Shashemene civic header, non-emergency banner, and API status', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url) => {
        const u = String(url);
        if (u.includes('/auth/me')) {
          return Promise.resolve(
            makeJsonResponse({ success: false, error: { code: 'UNAUTHORIZED' } }, false, 401)
          );
        }
        if (u.includes('/public/summary')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: {
                totalComplaints: 14,
                resolvedComplaints: 6,
                activeKebeles: 8,
                activeCategories: 7,
              },
            })
          );
        }
        return Promise.resolve(
          makeJsonResponse({ success: true, data: { database: 'connected' } })
        );
      })
    );

    render(<App />);

    expect(screen.getByText(/Non-Emergency Platform/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', {
        name: /Report local service issues directly to your Kebele/i,
      })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API Online \(DB: connected\)/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/14 reported cases, 6 resolved/i)).toBeInTheDocument();

    // Switch language to Afaan Oromo and verify translated nav/heading updates
    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText(/Select Language/i), 'om');
    expect(screen.getByText(/Ramaddiiwwan Tajaajila Uummataa/i)).toBeInTheDocument();
  });

  it('preserves ReportProblemPage form inputs when submission fails (SRS §11.6)', async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      'fetch',
      vi.fn((url, options) => {
        const u = String(url);
        if (u.includes('/auth/me')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: { user: { _id: 'u1', fullName: 'Test Citizen', role: 'citizen' } },
            })
          );
        }
        if (u.includes('/categories')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: {
                categories: [
                  { _id: 'cat1', name: 'Roads', defaultPriority: 'medium' },
                ],
              },
            })
          );
        }
        if (u.includes('/kebeles')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: { kebeles: [{ _id: 'keb1', name: 'Kebele 01' }] },
            })
          );
        }
        if (u.includes('/complaints') && options?.method === 'POST') {
          return Promise.resolve(
            makeJsonResponse(
              {
                success: false,
                error: {
                  code: 'INVALID_FILE_SIGNATURE',
                  message: 'Uploaded file signature does not match an allowed image format.',
                },
              },
              false,
              400
            )
          );
        }
        return Promise.resolve(makeJsonResponse({ success: true, data: {} }));
      })
    );

    render(
      <MemoryRouter>
        <LocaleProvider>
          <AuthProvider>
            <ReportProblemPage />
          </AuthProvider>
        </LocaleProvider>
      </MemoryRouter>
    );

    const titleInput = await screen.findByLabelText(/Complaint Title/i);
    await user.type(titleInput, 'Broken drainage culvert near market');
    await user.type(
      screen.getByLabelText(/Detailed Description/i),
      'Water is overflowing onto the main sidewalk every morning.'
    );
    await user.type(
      screen.getByLabelText(/Neighborhood \/ Written Address/i),
      'Kebele 01 Main Road'
    );
    await user.click(screen.getByRole('checkbox'));
    await user.click(screen.getByRole('button', { name: /Submit Complaint/i }));

    await waitFor(() => {
      expect(
        screen.getByText(/Submission failed — your form inputs were preserved/i)
      ).toBeInTheDocument();
    });

    // Inputs must still be intact after error
    expect(titleInput).toHaveValue('Broken drainage culvert near market');
  });

  it('displays non-personal tracking timeline on TrackPublicPage', async () => {
    const user = userEvent.setup();

    vi.stubGlobal(
      'fetch',
      vi.fn(() =>
        Promise.resolve(
          makeJsonResponse({
            success: true,
            data: {
              tracking: {
                complaintNumber: 'SHS-2026-DEV001',
                status: 'under_review',
                priority: 'high',
                category: { name: 'Electricity' },
                kebele: { name: 'Kebele 01' },
                updatedAt: '2026-12-14T10:00:00.000Z',
                timeline: [
                  {
                    newStatus: 'under_review',
                    comment: 'Kebele 01 administrator started review.',
                    createdAt: '2026-12-14T10:00:00.000Z',
                  },
                ],
              },
            },
          })
        )
      )
    );

    render(
      <MemoryRouter>
        <TrackPublicPage />
      </MemoryRouter>
    );

    await user.type(
      screen.getByLabelText(/Complaint Reference Number/i),
      'shs-2026-dev001'
    );
    await user.click(screen.getByRole('button', { name: /Check Status/i }));

    await waitFor(() => {
      expect(screen.getByText('SHS-2026-DEV001')).toBeInTheDocument();
    });
    expect(screen.getByText('Kebele 01')).toBeInTheDocument();
    expect(
      screen.getByText('Kebele 01 administrator started review.')
    ).toBeInTheDocument();
  });

  it('renders KebeleDashboardPage live database counts and SLA notice', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url) => {
        const u = String(url);
        if (u.includes('/auth/me')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: {
                user: {
                  _id: 'ka1',
                  fullName: 'Kebele 01 Admin',
                  role: 'kebele_admin',
                  kebeleId: { _id: 'k1', name: 'Kebele 01' },
                },
              },
            })
          );
        }
        if (u.includes('/kebele/dashboard')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: {
                totalComplaints: 5,
                summary: {
                  awaitingReview: 2,
                  assignedAndInProgress: 2,
                  escalatedCount: 0,
                  resolvedAndClosed: 1,
                  slaConfigured: false,
                },
                categoryBreakdown: [{ name: 'Roads', count: 3 }],
                countsByStatus: { submitted: 2, in_progress: 2, resolved: 1 },
                recentComplaints: [],
              },
            })
          );
        }
        return Promise.resolve(makeJsonResponse({ success: true, data: {} }));
      })
    );

    render(
      <MemoryRouter>
        <LocaleProvider>
          <AuthProvider>
            <KebeleDashboardPage />
          </AuthProvider>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText(/Kebele Dashboard/i)).toBeInTheDocument();
    });
    expect(screen.getByText('Roads')).toBeInTheDocument();
    expect(
      screen.getByText(/Overdue counters remain inactive until City Administration approves/i)
    ).toBeInTheDocument();
  });

  it('renders CityDashboardPage with Kebele comparison table', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((url) => {
        const u = String(url);
        if (u.includes('/auth/me')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: { user: { _id: 'ca1', fullName: 'City Admin', role: 'city_admin' } },
            })
          );
        }
        if (u.includes('/city/dashboard')) {
          return Promise.resolve(
            makeJsonResponse({
              success: true,
              data: {
                totalComplaints: 12,
                summary: {
                  awaitingReview: 4,
                  assignedAndInProgress: 5,
                  escalatedCount: 1,
                  resolutionRatePercent: 25,
                },
                kebeleComparison: [
                  { kebeleId: 'k1', name: 'Kebele 01', total: 7, open: 4, escalated: 1, resolved: 2 },
                  { kebeleId: 'k2', name: 'Kebele 02', total: 5, open: 4, escalated: 0, resolved: 1 },
                ],
                categoryBreakdown: [{ name: 'Water', count: 6 }],
                recentComplaints: [],
              },
            })
          );
        }
        return Promise.resolve(makeJsonResponse({ success: true, data: {} }));
      })
    );

    render(
      <MemoryRouter>
        <LocaleProvider>
          <AuthProvider>
            <CityDashboardPage />
          </AuthProvider>
        </LocaleProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(
        screen.getByText(/Shashemene City Administration Dashboard/i)
      ).toBeInTheDocument();
    });
    expect(screen.getByText('Kebele 01')).toBeInTheDocument();
    expect(screen.getByText('Kebele 02')).toBeInTheDocument();
    expect(screen.getByText('25%')).toBeInTheDocument();
  });
});
