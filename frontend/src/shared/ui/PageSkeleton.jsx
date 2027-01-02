import { Card } from './Card.jsx';
import { Skeleton } from './shadcn/skeleton.jsx';

const times = (count, render) =>
  Array.from({ length: count }, (_, i) => render(i));

const Head = () => (
  <div className="head">
    <div className="grid gap-2">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-4 w-32" />
    </div>
    <Skeleton className="h-11 w-36 max-sm:hidden" />
  </div>
);

const Filters = () => (
  <div className="flex flex-wrap gap-2">
    {times(5, (i) => (
      <Skeleton key={i} className="h-11 w-28" />
    ))}
  </div>
);

/* The same height and lines as a row of a table */
const Rows = ({ count }) =>
  times(count, (i) => (
    <div
      className="flex min-h-19 items-center gap-4 border-t border-border py-1.5"
      key={i}
    >
      <Skeleton className="h-16 w-18 shrink-0" />
      <div className="grid flex-1 gap-2">
        <Skeleton className="h-4 w-full max-w-52" />
        <Skeleton className="h-3.5 w-3/4 max-w-36" />
      </div>
      <Skeleton className="h-6 w-28 rounded-full max-sm:hidden" />
      <Skeleton className="h-4 w-32 max-lg:hidden" />
    </div>
  ));

const Lines = ({ count }) => (
  <div className="mt-5 grid gap-5">
    {times(count, (i) => (
      <div className="flex items-center gap-4" key={i}>
        <Skeleton className="size-11 shrink-0 rounded-full" />
        <Skeleton className="h-4 w-full max-w-64" />
      </div>
    ))}
  </div>
);

const Home = () => (
  <>
    <Head />
    <div className="grid gap-(--gap) sm:grid-cols-3">
      {times(3, (i) => (
        <Card key={i} className={i ? 'max-sm:hidden' : undefined}>
          <Skeleton className="h-4 w-28" />
          <Skeleton className="mt-4 h-11 w-20" />
          <Skeleton className="mt-6 h-4 w-40 max-w-full" />
        </Card>
      ))}
    </div>
    <Card>
      <Skeleton className="mb-5 h-5 w-32" />
      <Filters />
      <Skeleton className="mt-4 mb-6 h-11 w-full" />
      <Rows count={4} />
    </Card>
  </>
);

const List = () => (
  <>
    <Head />
    <Filters />
    <Card>
      <Skeleton className="mb-4 h-3.5 w-24" />
      <Rows count={6} />
    </Card>
  </>
);

const Case = () => (
  <>
    <Head />
    <Card className="flex-row gap-8 p-7">
      <div className="flex-1">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="mt-6 h-11 w-48 max-w-full" />
        <Skeleton className="mt-6 h-4 w-full max-w-md" />
      </div>
      <Skeleton className="w-60 max-md:hidden" />
    </Card>
    <div className="grid gap-(--gap) md:grid-cols-2">
      {times(2, (i) => (
        <Card key={i}>
          <Skeleton className="h-5 w-36" />
          <Lines count={4} />
        </Card>
      ))}
    </div>
  </>
);

/* What a part of a page shows while it loads */
const Part = () => (
  <Card>
    <Skeleton className="h-5 w-40" />
    <Skeleton className="mt-6 h-4 w-full" />
    <Skeleton className="mt-4 h-4 w-4/5" />
    <Skeleton className="mt-4 h-4 w-3/5" />
  </Card>
);

const SHAPES = { home: Home, list: List, case: Case };

/* The page that is coming, in its own spacing, so nothing jumps when it arrives */
export function PageSkeleton({ shape }) {
  const Shape = SHAPES[shape] ?? Part;
  return <Shape />;
}
