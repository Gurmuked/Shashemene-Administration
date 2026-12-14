import { EmptyState } from '../../components/ui';
import { Button } from '../../components/ui';

export function PublicAnnouncementsPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Public Announcements</h1>
        <p className="mt-1 text-sm text-slate-600">
          Verified notices published by Kebele administrations and Shashemene City
          Administration.
        </p>
      </div>

      <EmptyState
        title="No published announcements yet"
        description="Public announcements will be retrieved dynamically from MongoDB once the announcements collection and City/Kebele publishing workflow are connected in Phase 5."
        action={
          <Button to="/" variant="outline">
            Return Home
          </Button>
        }
      />
    </div>
  );
}
