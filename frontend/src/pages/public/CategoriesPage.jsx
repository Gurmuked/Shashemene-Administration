import { Card, CardBody, Alert } from '../../components/ui';
import { SERVICE_CATEGORIES } from '../../data/publicCatalog';

export function CategoriesPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Complaint Categories</h1>
        <p className="mt-1 text-sm text-slate-600">
          Baseline service categories configured for Shashemene complaints (SRS §5.1).
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {SERVICE_CATEGORIES.map((category) => {
          const Icon = category.icon;
          return (
            <Card key={category.slug}>
              <CardBody className="flex gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-base font-semibold text-slate-900">
                    {category.name}
                  </h2>
                  <p className="text-sm text-slate-600">{category.examples}</p>
                  <p className="text-xs font-medium text-slate-500">
                    Routing: {category.responsibleService}
                  </p>
                </div>
              </CardBody>
            </Card>
          );
        })}
      </div>

      <Alert variant="info" title="External Utility Referrals">
        Some infrastructure services (such as national electricity grids or telecom
        networks) are operated by external utilities. Cases outside direct Kebele
        authority are referred or escalated to City Administration while remaining
        traceable in your complaint history.
      </Alert>
    </div>
  );
}
