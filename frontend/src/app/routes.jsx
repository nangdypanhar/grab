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
import {
  InvitationScreen,
  ResetPasswordScreen,
} from './screens/LinkScreens.jsx';

/* handle.compact: the sidebar shows icons only. handle.review: the page uses the full height */
const page = (path, Component, handle) =>
  path === ''
    ? { index: true, Component, handle }
    : { path, Component, handle };

/* A screen that only the demo has. Live, its address leads back to where it belongs */
const demoPage = (path, Component, back, handle) =>
  isMock
    ? page(path, Component, handle)
    : {
        path,
        element: <Navigate to={back} relative="path" replace />,
      };

export const router = createBrowserRouter([
  {
    path: '/',
    element: isMock ? <DemoStart /> : <Navigate to="/sign-in" replace />,
    errorElement: <RouteError />,
  },
  { path: '/sign-in', Component: SignInScreen, errorElement: <RouteError /> },
  /* The links in the mails of the backend */
  ...(isMock
    ? []
    : [
        { path: '/reset-password', Component: ResetPasswordScreen },
        { path: '/invitation', Component: InvitationScreen },
      ]),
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
          demoPage('discussion', OrganizerDiscussionScreen, '..'),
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
          demoPage('analysis', AnalysisScreen, '..', {
            compact: true,
            review: true,
          }),
          page('offer', ReviewerOfferScreen, { compact: true }),
          demoPage('discussion', ReviewerDiscussionScreen, '..'),
        ],
      },
      page('account', AccountScreen),
      page('people', PeopleScreen),
      demoPage('help', HelpScreen, '..'),
      page('*', NotFound),
    ],
  },
  { path: '*', Component: NotFound },
]);
