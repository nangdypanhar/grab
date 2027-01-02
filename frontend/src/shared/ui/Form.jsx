import { useState } from 'react';
import { Input } from './shadcn/input.jsx';
import { Label } from './shadcn/label.jsx';
import { Textarea } from './shadcn/textarea.jsx';
import { FormErrors, useCheck } from './useCheck.jsx';

const isValid = (field) =>
  field.matches('fieldset')
    ? !!field.querySelector('input:checked')
    : (!field.required || !!field.value.trim()) && field.checkValidity();

/* A field with a problem shows its own message. The first one gets the focus, and the message goes when the field is right */
export function Form({ onSubmit, children, ...rest }) {
  const [errors, setErrors] = useState([]);
  const submit = (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const wrong = [...form.querySelectorAll('[data-check]')].filter(
      (field) => field.offsetParent && !isValid(field),
    );
    setErrors(wrong.map((field) => field.dataset.check));
    if (wrong.length) {
      (wrong[0].matches('fieldset')
        ? wrong[0].querySelector('input')
        : wrong[0]
      ).focus();
      return;
    }
    onSubmit(new FormData(form), form);
  };
  const recheck = (event) => {
    const field = event.target.closest('[data-check]');
    if (field && errors.includes(field.dataset.check) && isValid(field))
      setErrors(errors.filter((id) => id !== field.dataset.check));
  };
  return (
    <FormErrors value={errors}>
      <form noValidate onSubmit={submit} onInputCapture={recheck} {...rest}>
        {children}
      </form>
    </FormErrors>
  );
}

export function Field({
  id,
  label,
  error,
  hint,
  rows,
  required = true,
  type = 'text',
  ...rest
}) {
  const { check, message } = useCheck(id, error, hint && `${id}-hint`);
  const shared = { id, name: id, required, ...check, ...rest };
  return (
    <div className="field">
      <Label htmlFor={id}>{label}</Label>
      {rows ? (
        <Textarea rows={rows} {...shared} />
      ) : (
        <Input type={type} {...shared} />
      )}
      {hint && (
        <p className="muted" id={`${id}-hint`}>
          {hint}
        </p>
      )}
      {message}
    </div>
  );
}

/* A group of checkboxes that needs at least one choice */
export function ChoiceGroup({ id, legend, hiddenLegend, error, children }) {
  const { check, message } = useCheck(id, error);
  return (
    <>
      <fieldset data-check={id} aria-describedby={check['aria-describedby']}>
        <legend className={hiddenLegend ? 'sr' : undefined}>{legend}</legend>
        {children}
      </fieldset>
      {message}
    </>
  );
}

/* The browser's own checkbox with the look of shadcn/ui (ui.css). The forms and the offer builder read real inputs */
export function Checkbox({ children, ...rest }) {
  return (
    <label className="check">
      <input type="checkbox" {...rest} />
      <span>{children}</span>
    </label>
  );
}
