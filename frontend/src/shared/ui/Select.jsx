import { useState } from 'react';
import {
  Select as Root,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './shadcn/select.jsx';

/* The one dropdown of the app. options: [value, name]. Inside, an option goes by its place in the list,
   because the value of a filter that is off is empty and shadcn/ui does not take that */
export function Select({ id, label, options, value, onChange }) {
  const [open, setOpen] = useState(false);
  const chosen = Math.max(
    0,
    options.findIndex(([key]) => key === value),
  );
  return (
    <Root
      open={open}
      onOpenChange={setOpen}
      value={String(chosen)}
      onValueChange={(at) => onChange(options[at][0])}
    >
      <SelectTrigger id={id} aria-label={label} className="select">
        <SelectValue>{options[chosen][1]}</SelectValue>
      </SelectTrigger>
      <SelectContent
        position="popper"
        align="start"
        collisionPadding={6}
        aria-label={`${label}, options`}
        onKeyDown={(event) => event.key === 'Tab' && setOpen(false)}
      >
        {options.map(([key, name], i) => (
          <SelectItem key={key} value={String(i)}>
            {name}
          </SelectItem>
        ))}
      </SelectContent>
    </Root>
  );
}
