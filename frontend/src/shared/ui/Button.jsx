import { Link } from 'react-router';
import { Icon } from './Icon.jsx';

const look = (kind, className) =>
  `btn btn-${kind}${className ? ` ${className}` : ''}`;

export function Button({
  kind = 'line',
  icon,
  after,
  className,
  type = 'button',
  children,
  ...rest
}) {
  return (
    <button className={look(kind, className)} type={type} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
      {after && <Icon name={after} />}
    </button>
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
    <Link className={look(kind, className)} {...rest}>
      {icon && <Icon name={icon} />}
      {children}
      {after && <Icon name={after} />}
    </Link>
  );
}
