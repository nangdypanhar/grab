import { Link } from 'react-router';
import { cn } from 'cn';
import { Button as Base } from './shadcn/button.jsx';
import { Icon } from './Icon.jsx';

/* white and onDark stand on the green stub of a ticket */
const VARIANTS = {
  main: 'default',
  line: 'outline',
  white: 'white',
  ghost: 'onDark',
  quiet: 'quiet',
  danger: 'destructive',
};

/* btn and btn-main have no style of their own: the layouts of the features find a button by them */
const look = (kind, className) => ({
  variant: VARIANTS[kind],
  size: 'lg',
  className: cn('btn', `btn-${kind}`, className),
});

export function Button({
  kind = 'line',
  icon,
  after,
  className,
  type = 'button',
  loading,
  children,
  ...rest
}) {
  return (
    <Base
      {...look(kind, className)}
      type={type}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? (
        <Icon name="loader" className="btn-spinner" />
      ) : (
        icon && <Icon name={icon} />
      )}
      {children}
      {!loading && after && <Icon name={after} />}
    </Base>
  );
}

export function ButtonLink({
  kind = 'line',
  icon,
  after,
  className,
  children,
  ...rest
}) {
  return (
    <Base {...look(kind, className)} asChild>
      <Link {...rest}>
        {icon && <Icon name={icon} />}
        {children}
        {after && <Icon name={after} />}
      </Link>
    </Base>
  );
}

/* A button with an icon only. It needs hidden text, and data-tip to show its name.
   asChild: the child is the button, such as the label of a file field */
export function IconButton({
  variant = 'outline',
  className,
  asChild,
  type = 'button',
  ...rest
}) {
  return (
    <Base
      variant={variant}
      size="icon-lg"
      asChild={asChild}
      type={asChild ? undefined : type}
      className={cn(
        'icon-btn relative hover:border-(--green-300) hover:bg-accent hover:text-foreground',
        className,
      )}
      {...rest}
    />
  );
}
