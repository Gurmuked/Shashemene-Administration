import { Alert, Card, CardBody } from '../../components/ui';

const FAQS = [
  {
    q: 'Do I need an account to submit a complaint?',
    a: 'Yes. Citizen registration ensures your complaint is linked securely to your account so only you and authorized Kebele/City staff can view private details, send updates, or submit feedback.',
  },
  {
    q: 'Which Kebele should I select?',
    a: 'Select the Kebele where the public-service issue is located (currently seeded in development as Kebele 01 through Kebele 08). If a case belongs to another unit or requires citywide action, administrators can refer or escalate it.',
  },
  {
    q: 'Is my phone number or email visible publicly?',
    a: 'No. Citizen contact details and private attachments are never displayed on public tracking lookups or public dashboards.',
  },
];

export function HelpContactPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Help, FAQs & Privacy</h1>
        <p className="mt-1 text-sm text-slate-600">
          Guidance for citizens using the Shashemene Smart Citizen Reporting System.
        </p>
      </div>

      <Alert variant="warning" title="Non-Emergency Reporting Only">
        Do not submit life-threatening emergencies, active fires, medical crises, or
        crimes in progress here. Verified emergency hotline numbers will be published
        once confirmed by Shashemene City Administration.
      </Alert>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-slate-900">
          Frequently Asked Questions
        </h2>
        {FAQS.map((item) => (
          <Card key={item.q}>
            <CardBody className="space-y-1.5">
              <h3 className="text-base font-semibold text-slate-900">{item.q}</h3>
              <p className="text-sm leading-relaxed text-slate-600">{item.a}</p>
            </CardBody>
          </Card>
        ))}
      </div>

      <Card>
        <CardBody className="space-y-2">
          <h2 className="text-lg font-semibold text-slate-900">
            Official Support Channels
          </h2>
          <p className="text-sm text-slate-600">
            Official Shashemene City Administration support phone numbers, office hours,
            and public email addresses will be added after stakeholder verification (per
            SRS §5.4 and §16.1).
          </p>
        </CardBody>
      </Card>
    </div>
  );
}
