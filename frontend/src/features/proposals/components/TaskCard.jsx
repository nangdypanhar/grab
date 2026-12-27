import { ActionError, Checkbox, Track } from '@/shared/ui/index.js';
import { day } from '@/shared/lib/index.js';
import { useCaseCommand } from '../hooks/useProposals.js';

/* After an offer was accepted, each side ticks its own tasks. A sample checklist: the agreement and the payment happen outside the portal */
export function TaskCard({ proposal, session }) {
  const command = useCaseCommand(session, proposal.id);
  const { tasks } = proposal;
  const done = tasks.filter((task) => task.done).length;
  return (
    <section className="card">
      <div className="card-head">
        <h2>Tasks</h2>
        <span className="muted">
          {done} of {tasks.length} done
        </span>
      </div>
      <Track value={done} max={tasks.length} />
      <ul className="tasks">
        {tasks.map((task) => {
          const mine = task.who === session.role;
          return (
            <li key={task.n} className={task.done ? 'is-done' : undefined}>
              {mine ? (
                <Checkbox
                  name="task"
                  checked={task.done}
                  onChange={(event) =>
                    command.mutate({
                      type: 'task',
                      data: { n: task.n, done: event.target.checked },
                    })
                  }
                >
                  {task.text}
                </Checkbox>
              ) : (
                <p className="check">
                  <span className={`dot${task.done ? ' done' : ''}`} />
                  <span>
                    {task.text}
                    <span className="sr">, {task.done ? 'done' : 'open'}</span>
                  </span>
                </p>
              )}
              <span className="muted">
                {mine ? 'You' : task.who === 'reviewer' ? 'Grab' : 'Organizer'}
                {task.due && `, by ${day(task.due)}`}
              </span>
            </li>
          );
        })}
      </ul>
      <ActionError error={command.error} />
    </section>
  );
}
