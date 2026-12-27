import { createBrowserRouter, Navigate } from 'react-router';
import { isMock } from '@/shared/api/index.js';
import { RoleLayout } from './layouts/RoleLayout.jsx';
import { CaseLayout } from './layouts/CaseLayout.jsx';
import { NotFound, RouteError } from './screens/Problems.jsx';
import { SignInScreen } from './screens/SignInScreen.jsx';
import { DemoStart } from './demo/DemoStart.jsx';
import {
  AccountScreen,
  HelpScreen,
  HowItWorksScreen,
  PeopleScreen,
} from './screens/GeneralScreens.jsx';
import {
  OrganizerCaseScreen,
  OrganizerDiscussionScreen,
  OrganizerHomeScreen,
  OrganizerOfferScreen,
  ProposalSentScreen,
} from './screens/OrganizerScreens.jsx';
import { NewProposalScreen } from './screens/NewProposalScreen.jsx';
import {
  DeclineScreen,
  QueueScreen,
  ReviewerDiscussionScreen,
  ReviewerHomeScreen,
  ReviewerOfferScreen,
  SummaryScreen,
} from './screens/ReviewerScreens.jsx';
import { AnalysisScreen } from './screens/AnalysisScreen.jsx';

/* handle.compact: the sidebar shows icons only. handle.review: the page uses the full height */
const page = (path, Component, handle) =>
  path === ''
    ? { index: true, Component, handle }
    : { path, Component, handle };

export const router = createBrowserRouter([
  {
    path: '/',
    element: isMock ? <DemoStart /> : <Navigate to="/sign-in" replace />,
    errorElement: <RouteError />,
  },
  { path: '/sign-in', Component: SignInScreen, errorElement: <RouteError /> },
  {
    path: '/organizer',
    element: <RoleLayout role="organizer" />,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Navigate to="proposals" replace /> },
      page('proposals', OrganizerHomeScreen),
      page('proposals/new', NewProposalScreen),
      {
        path: 'proposals/:id',
        element: <CaseLayout />,
        children: [
          page('', OrganizerCaseScreen),
          page('sent', ProposalSentScreen),
          page('offer', OrganizerOfferScreen),
          page('discussion', OrganizerDiscussionScreen),
        ],
      },
      page('account', AccountScreen),
      page('how-it-works', HowItWorksScreen),
      page('*', NotFound),
    ],
  },
  {
    path: '/reviewer',
    element: <RoleLayout role="reviewer" />,
    errorElement: <RouteError />,
    children: [
      page('', ReviewerHomeScreen),
      page('proposals', QueueScreen),
      {
        path: 'proposals/:id',
        element: <CaseLayout />,
        children: [
          page('', SummaryScreen),
          page('decline', DeclineScreen),
          page('analysis', AnalysisScreen, { compact: true, review: true }),
          page('offer', ReviewerOfferScreen, { compact: true }),
          page('discussion', ReviewerDiscussionScreen),
        ],
      },
      page('account', AccountScreen),
      page('people', PeopleScreen),
      page('help', HelpScreen),
      page('*', NotFound),
    ],
  },
  { path: '*', Component: NotFound },
]);
