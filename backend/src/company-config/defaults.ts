import type { CompanyConfig } from './config.schema.js';

/* Demonstration values from the frontend. Grab has not confirmed them as policy */
export const GRAB_CONFIG: CompanyConfig = {
  criteria: [
    { id: 'audience', name: 'Audience fit', weight: 30 },
    { id: 'mobility', name: 'Mobility demand', weight: 25 },
    { id: 'measurable', name: 'Measurable value', weight: 20 },
    { id: 'visibility', name: 'Brand visibility', weight: 25 },
  ],
  products: [
    {
      key: 'cash',
      name: 'Cash',
      defaultValue: 1000,
      defaultTerms: 'Paid after the event, when your part is done',
    },
    {
      key: 'ride',
      name: 'GrabRide',
      defaultValue: 1000,
      defaultTerms:
        '500 rides at 50% off\nMax KHR 8,000 per ride\n1 ride per person',
    },
    {
      key: 'food',
      name: 'GrabFood',
      defaultValue: 600,
      defaultTerms:
        '400 orders at 30% off\nMax KHR 6,000 per order\n3 days around the event',
    },
    {
      key: 'express',
      name: 'GrabExpress',
      defaultValue: 300,
      defaultTerms: '150 deliveries at 50% off\nMax KHR 8,000 per delivery',
    },
    {
      key: 'app',
      name: 'In-App Visibility',
      defaultValue: 1000,
      defaultTerms: 'Banner in the Grab app, 2 days',
    },
  ],
  duties: [
    {
      key: 'logo',
      text: 'Put the Grab logo on all event materials and backdrops',
    },
    {
      key: 'social',
      text: 'Mention Grab in social posts before, during and after the event',
    },
    {
      key: 'booth',
      text: 'Give Grab a booth or promotional area at the venue',
    },
    { key: 'mc', text: 'Have the MC mention and thank Grab during the event' },
    { key: 'only', text: 'Name Grab as your only transport partner' },
    { key: 'codes', text: 'Give the Grab promo codes to all guests' },
    { key: 'report', text: 'Send a short report after the event' },
  ],
  policy: {
    currency: 'USD',
    maxValue: 1_000_000,
    cash: {
      sendsEnabled: false,
      tiers: [
        { minScore: 0, maxScore: 54, limit: 0 },
        { minScore: 55, maxScore: 74, limit: 3000 },
        { minScore: 75, maxScore: 100, limit: 5000 },
      ],
    },
  },
};

/** The fictional second company: other weights and fewer products. */
export const RIVERLIGHT_CONFIG: CompanyConfig = {
  ...GRAB_CONFIG,
  criteria: [
    { id: 'audience', name: 'Audience fit', weight: 40 },
    { id: 'mobility', name: 'Mobility demand', weight: 20 },
    { id: 'measurable', name: 'Measurable value', weight: 25 },
    { id: 'visibility', name: 'Brand visibility', weight: 15 },
  ],
  products: GRAB_CONFIG.products.filter(({ key }) =>
    ['cash', 'ride', 'app'].includes(key),
  ),
};
