const { PRIORITIES } = require('../constants/domain');

const SAMPLE_KEBELES = Array.from({ length: 8 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return {
    name: `Kebele ${num}`,
    code: `KEBELE-${num}`,
    description: `Development sample administrative unit for Kebele ${num}. Replace/verify with official Shashemene records before production.`,
    isActive: true,
    isSampleFixture: true,
  };
});

const DEFAULT_CATEGORIES = [
  {
    name: 'Electricity',
    slug: 'electricity',
    description: 'Power supply interruptions, streetlight faults, and electrical hazards.',
    examples: 'Power interruption, streetlight fault, exposed/damaged public electrical infrastructure',
    defaultPriority: PRIORITIES.HIGH,
    routingGuidance: 'Route to municipal electrical unit or refer to relevant electricity utility.',
    isActive: true,
  },
  {
    name: 'Water',
    slug: 'water',
    description: 'Water supply interruptions, burst pipes, and public water points.',
    examples: 'Water supply interruption, leakage, damaged public water point',
    defaultPriority: PRIORITIES.HIGH,
    routingGuidance: 'Route to water utility / municipal water department.',
    isActive: true,
  },
  {
    name: 'Internet and Wi-Fi',
    slug: 'internet-wifi',
    description: 'Public Wi-Fi outages and local public connectivity concerns.',
    examples: 'Public Wi-Fi outage, local network service concern',
    defaultPriority: PRIORITIES.MEDIUM,
    routingGuidance: 'Coordinate with network operator or public Wi-Fi provider.',
    isActive: true,
  },
  {
    name: 'Sanitation',
    slug: 'sanitation',
    description: 'Waste collection, public cleanliness, and blocked drainage channels.',
    examples: 'Uncollected waste, dirty public areas, blocked drainage',
    defaultPriority: PRIORITIES.MEDIUM,
    routingGuidance: 'Route to Kebele sanitation / municipal cleaning services.',
    isActive: true,
  },
  {
    name: 'Roads',
    slug: 'roads',
    description: 'Potholes, damaged road surfaces, and blocked public road access.',
    examples: 'Potholes, damaged public roads, blocked access',
    defaultPriority: PRIORITIES.MEDIUM,
    routingGuidance: 'Route to roads and public infrastructure department.',
    isActive: true,
  },
  {
    name: 'Public Infrastructure',
    slug: 'public-infrastructure',
    description: 'Damaged public facilities, community spaces, and civic structures.',
    examples: 'Damaged public facilities, public-space maintenance',
    defaultPriority: PRIORITIES.MEDIUM,
    routingGuidance: 'Route to relevant municipal maintenance department.',
    isActive: true,
  },
  {
    name: 'Other',
    slug: 'other',
    description: 'Other local public-service concerns within Shashemene.',
    examples: 'Other public-service concerns',
    defaultPriority: PRIORITIES.LOW,
    routingGuidance: 'Reviewed and routed by Kebele Administration.',
    isActive: true,
  },
];

const DEFAULT_SYSTEM_SETTINGS = [
  {
    key: 'reopenWindowDays',
    value: 14,
    description: 'Number of days after resolution during which citizens may request reopening.',
  },
  {
    key: 'publicTrackingEnabled',
    value: true,
    description: 'Allows limited non-personal complaint status lookup by reference number.',
  },
  {
    key: 'publicMapEnabled',
    value: false,
    description: 'Controls whether aggregated complaint locations are shown publicly.',
  },
  {
    key: 'slaTargetsConfigured',
    value: false,
    description: 'Must remain false until City Administration approves official SLA targets.',
  },
];

module.exports = {
  SAMPLE_KEBELES,
  DEFAULT_CATEGORIES,
  DEFAULT_SYSTEM_SETTINGS,
};
