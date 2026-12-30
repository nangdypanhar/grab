import { cn } from 'cn';
import { Card as Base } from './shadcn/card.jsx';

/* as: the element or component it is, such as Form. It names a part of the page, so it is a section by default */
export function Card({ as = 'section', className, ...rest }) {
  return (
    <Base
      as={as}
      className={cn(
        'card relative min-w-0 gap-0 border-transparent p-5 shadow-(--shadow-surface)',
        className,
      )}
      {...rest}
    />
  );
}
