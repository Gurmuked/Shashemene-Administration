import {
  Zap,
  Droplets,
  Wifi,
  Trash2,
  Route,
  Building2,
  HelpCircle,
} from 'lucide-react';

export const SERVICE_CATEGORIES = [
  {
    slug: 'electricity',
    name: 'Electricity',
    examples: 'Power interruption, streetlight fault, exposed or damaged public electrical infrastructure',
    responsibleService: 'Relevant electricity utility or authorized municipal unit',
    icon: Zap,
  },
  {
    slug: 'water',
    name: 'Water',
    examples: 'Water supply interruption, pipe leakage, damaged public water point',
    responsibleService: 'Water utility / water department',
    icon: Droplets,
  },
  {
    slug: 'internet-wifi',
    name: 'Internet and Wi-Fi',
    examples: 'Public Wi-Fi outage, local network service concern',
    responsibleService: 'Network operator or public Wi-Fi provider',
    icon: Wifi,
  },
  {
    slug: 'sanitation',
    name: 'Sanitation',
    examples: 'Uncollected waste, dirty public areas, blocked drainage',
    responsibleService: 'Sanitation / municipal services',
    icon: Trash2,
  },
  {
    slug: 'roads',
    name: 'Roads',
    examples: 'Potholes, damaged public roads, blocked access',
    responsibleService: 'Roads / infrastructure department',
    icon: Route,
  },
  {
    slug: 'public-infrastructure',
    name: 'Public Infrastructure',
    examples: 'Damaged public facilities, public-space maintenance',
    responsibleService: 'Relevant municipal department',
    icon: Building2,
  },
  {
    slug: 'other',
    name: 'Other',
    examples: 'Other public-service concerns within Shashemene',
    responsibleService: 'Reviewed and routed by Kebele Administration',
    icon: HelpCircle,
  },
];

export const LIFECYCLE_STEPS = [
  {
    step: '1',
    title: 'Submit Complaint',
    description:
      'Sign in, choose your Kebele (e.g., Kebele 01–08) and category, describe the issue, and attach optional photos or map coordinates. You receive a unique reference number (e.g., SHS-2026-XXXXXX).',
  },
  {
    step: '2',
    title: 'Kebele Review & Routing',
    description:
      'Your assigned Kebele Administrator reviews the submission—accepting it, requesting clarifying details, rejecting invalid/duplicate cases with a documented reason, or escalating outside-scope cases to City Administration.',
  },
  {
    step: '3',
    title: 'Department Assignment & Field Work',
    description:
      'Assigned department officers investigate, post progress notes, attach resolution evidence, and submit a resolution recommendation for authorized review.',
  },
  {
    step: '4',
    title: 'Resolution, Citizen Feedback & Closure',
    description:
      'Once marked Resolved, you are notified and invited to rate the outcome or request reopening within the configured review window before final closure.',
  },
];
