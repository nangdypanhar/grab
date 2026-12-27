import { RouterProvider } from 'react-router';
import { Providers } from './providers.jsx';
import { router } from './routes.jsx';
import './app.css';

/* The second click of a double click must not press a button that has just moved under the pointer */
const ignoreSecondClick = (event) => {
  if (event.detail > 1 && event.target.closest('.btn')) {
    event.preventDefault();
    event.stopPropagation();
  }
};

export function App() {
  return (
    <Providers>
      <div
        className="root"
        onMouseDownCapture={ignoreSecondClick}
        onClickCapture={ignoreSecondClick}
      >
        <RouterProvider router={router} />
      </div>
    </Providers>
  );
}
