import { Button, EmptyState } from '../../components/ui';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <EmptyState
        title="Page not found"
        description="The page you requested does not exist or may have been moved."
        action={<Button to="/">Back to Home</Button>}
      />
    </div>
  );
}
