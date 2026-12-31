import { useEffect, useRef, useState } from 'react';
import {
  ActionError,
  Button,
  Card,
  Checkbox,
  Field,
  Form,
  Icon,
  Lines,
  Textarea,
  useCheck,
} from '@/shared/ui/index.js';
import { day, many } from '@/shared/lib/index.js';
import { MISSING_FACTS, SUGGESTED } from '../model.js';
import '../discussion.css';

function FactQuestion({ index, name, why, value }) {
  const id = `ask${index}`;
  const { check, message } = useCheck(id, 'Write a question');
  return (
    <div className="ask">
      <div>
        <label htmlFor={id}>{name}</label>
        <p className="muted">{why}</p>
      </div>
      <div className="field">
        <Textarea
          id={id}
          name="ask"
          rows={2}
          required
          defaultValue={value}
          {...check}
        />
        {message}
      </div>
    </div>
  );
}

/* Reviewer, on the analysis: the missing facts as questions. sent: the questions that the organizer has now */
export function MissingFacts({ id, sent, sentWithFile, onAsk, error }) {
  if (sent) {
    return (
      <Card>
        <h2>Missing facts</h2>
        <p className="muted">These questions were sent to the organizer</p>
        <ol className="asked sent-questions">
          {sent.map((text, i) => (
            <li key={i}>
              <Lines text={text} />
            </li>
          ))}
        </ol>
        {sentWithFile && (
          <p className="muted">You also asked for an updated PDF</p>
        )}
      </Card>
    );
  }
  return (
    <Card
      as={Form}

      id={id}
      onSubmit={(data) =>
        onAsk({ questions: data.getAll('ask'), wantsFile: data.has('file') })
      }
    >
      <h2>Missing facts</h2>
      <p className="muted">
        The questions are ready to send. You can change them first
      </p>
      <fieldset>
        <legend className="sr">Questions for the organizer</legend>
        {MISSING_FACTS.map(([name, why, text], i) => (
          <FactQuestion
            key={name}
            index={i}
            name={name}
            why={why}
            value={text}
          />
        ))}
        <Checkbox name="file" defaultChecked>
          Also ask for an updated PDF
        </Checkbox>
      </fieldset>
      <ActionError error={error} />
    </Card>
  );
}

/* The last questions that were answered, each with its answer */
export function AnswersCard({ name, questions, answers }) {
  return (
    <Card>
      <h2>Answers from {name}</h2>
      <dl className="answers">
        {questions.map((question, i) => (
          <div key={i}>
            <dt>{question}</dt>
            <dd>
              <Lines text={answers[i] ?? ''} />
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

/* Reviewer, in the discussion: a list of questions, each with its own answer box. active: the form is in view */
export function QuestionForm({
  hasScore,
  withFile,
  onAsk,
  busy,
  error,
  active,
}) {
  const [boxes, setBoxes] = useState(['']);
  const [used, setUsed] = useState([]);
  const focus = useRef(0);
  useEffect(() => {
    if (!active || focus.current === null) return;
    document.getElementById(`q${focus.current}`)?.focus();
    focus.current = null;
  }, [active, boxes]);
  const put = (index, text) =>
    setBoxes(Object.assign([...boxes], { [index]: text }));
  const suggest = (text) => {
    const empty = boxes.findIndex((box) => !box.trim());
    focus.current = empty < 0 ? boxes.length : empty;
    put(focus.current, text);
    setUsed([...used, text]);
  };
  const suggestions = (
    hasScore ? SUGGESTED : MISSING_FACTS.map((fact) => fact[2])
  ).filter((text) => !used.includes(text));
  return (
    <Form
      onSubmit={(data) =>
        !busy && onAsk({ questions: boxes, wantsFile: data.has('file') })
      }
    >
      <p className="muted">
        The organizer gets one answer box for each question
      </p>
      {boxes.map((text, i) => (
        <Field
          key={i}
          id={`q${i}`}
          label={`Question ${i + 1}`}
          rows={2}
          value={text}
          onChange={(event) => put(i, event.target.value)}
          error="Write a question"
        />
      ))}
      {suggestions.length > 0 && (
        <p className="label">
          {hasScore ? 'Suggested by the AI' : 'Suggested questions'}
        </p>
      )}
      <div className="specs">
        {suggestions.map((text) => (
          <button
            key={text}
            className="chip"
            type="button"
            onClick={() => suggest(text)}
          >
            <Icon name="plus" />
            <span>{text}</span>
          </button>
        ))}
      </div>
      {withFile && <Checkbox name="file">Also ask for an updated PDF</Checkbox>}
      <ActionError error={error} />
      <div className="actions">
        <Button
          onClick={() => {
            focus.current = boxes.length;
            setBoxes([...boxes, '']);
          }}
        >
          Add a question
        </Button>
        {boxes.length > 1 && (
          <Button kind="quiet" onClick={() => setBoxes(boxes.slice(0, -1))}>
            Remove the last one
          </Button>
        )}
        <Button kind="main" type="submit" loading={busy}>
          {busy ? 'Sending…' : 'Send questions'}
        </Button>
      </div>
    </Form>
  );
}

/* Organizer: one box for each question. draft: what was saved for these questions. onSave(answers) keeps them.
   onAnswer resolves when the answers are stored */
export function AnswerForm({
  questions,
  draft,
  wantsFile,
  attach,
  hasFile,
  onSave,
  onAnswer,
  busy,
  error,
}) {
  const [start] = useState(draft);
  const read = (form) => questions.map((_, i) => form.elements[`a${i}`].value);
  const send = (data, form) =>
    !busy && onAnswer({ answers: read(form), sampleFile: data.get('sample') });
  return (
    <Card
      as={Form}
      className="wide"
      onSubmit={send}
      onInput={(event) =>
        event.target.type !== 'file' && onSave(read(event.currentTarget))
      }
    >
      <h2 className="big-name" tabIndex={-1} data-result>
        Grab has {many(questions.length, 'question')} for you
      </h2>
      <p className="muted">
        {start
          ? `Draft saved on ${day(start.savedAt)}. Grab sees nothing until you send it`
          : 'The review continues when you have answered'}
      </p>
      {questions.map((question, i) => (
        <Field
          key={i}
          id={`a${i}`}
          label={question}
          rows={2}
          defaultValue={start?.answers[i]}
          error="Write an answer"
        />
      ))}
      {wantsFile && (
        <div className="field">
          <span className="label">Updated PDF (optional)</span>
          <p className="muted">One PDF, up to 10 MB</p>
          <div className="specs">
            {start?.sampleFile && !hasFile && (
              <Checkbox name="sample" value={start.sampleFile} defaultChecked>
                {start.sampleFile}, a sample
              </Checkbox>
            )}
            {attach}
          </div>
        </div>
      )}
      <ActionError error={error} />
      <div className="actions">
        <Button kind="main" type="submit" loading={busy}>
          {busy ? 'Sending…' : 'Send answers'}
        </Button>
      </div>
    </Card>
  );
}
