export const COUNTRIES = ['Cambodia', 'Indonesia', 'Malaysia', 'Myanmar', 'Philippines', 'Singapore', 'Thailand', 'Vietnam'];

export const SMALL_EVENT_TYPES = ['University Tech Festival', 'Community Meetup', 'Driver Onboarding', 'Merchant Workshop', 'Food Festival', 'Other'];

export const BIG_EVENT_TYPES = ['City Launch', 'GrabFood Festival', 'Partnership Summit', 'Merchant Expo', 'Industry Conference', 'Other'];

export const SAMPLE_SMALL_EVENTS = [
  { id: 1, title: 'University Tech Festival', organizer: 'ABC University', attendees: 200, date: 'Dec 16, 2026', location: 'Phnom Penh', status: 'Pending', promoRequested: 500, promoType: 'Ride promotion', potential: 'high' },
  { id: 2, title: 'Merchant Workshop - BKK1', organizer: 'Phnom Penh Chamber', attendees: 45, date: 'Dec 20, 2026', location: 'Phnom Penh', status: 'Approved', promoRequested: 100, promoType: 'Food discount', potential: 'medium' },
  { id: 3, title: 'Community Ride Day', organizer: 'Local Group', attendees: 20, date: 'Dec 22, 2026', location: 'Siem Reap', status: 'Rejected', promoRequested: 50, promoType: 'Ride promotion', potential: 'low' },
];

export const SAMPLE_BIG_EVENTS = [
  { id: 1, title: 'National Youth Festival', organizer: 'Youth Ministry', attendees: 2000, date: 'Jan 15, 2027', location: 'Phnom Penh', status: 'Under Review', budget: 15000, targetAudience: 'University students', potential: 'high', aiScore: 89 },
  { id: 2, title: 'Regional Food Expo', organizer: 'Southeast Asia Foodies', attendees: 1500, date: 'Feb 5, 2027', location: 'Siem Reap', status: 'Clarification', budget: 8000, targetAudience: 'Food enthusiasts', potential: 'medium', aiScore: 72 },
  { id: 3, title: 'Tech Startup Summit', organizer: 'TechCambodia', attendees: 500, date: 'Mar 10, 2027', location: 'Phnom Penh', status: 'Under Review', budget: 5000, targetAudience: 'Entrepreneurs', potential: 'medium', aiScore: 65 },
  { id: 4, title: 'Local Market Day', organizer: 'Village Council', attendees: 300, date: 'Jan 20, 2027', location: 'Battambang', status: 'Rejected', budget: 1500, targetAudience: 'General public', potential: 'low', aiScore: 32 },
];
