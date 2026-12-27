import { Fragment } from 'react';
import { Lines } from '@/shared/ui/index.js';
import { passages } from '../model.js';

const Marked = ({ text, active }) =>
  passages(text).map(([part, key], i) =>
    key ? (
      <mark
        key={i}
        data-passage={key}
        tabIndex={-1}
        className={key === active ? 'on' : undefined}
      >
        <Lines text={part} />
      </mark>
    ) : (
      <Fragment key={i}>
        <Lines text={part} />
      </Fragment>
    ),
  );

function Block({ block, active }) {
  if (Array.isArray(block))
    return (
      <ul>
        {block.map((text) => (
          <li key={text}>
            <Marked text={text} active={active} />
          </li>
        ))}
      </ul>
    );
  if (block.startsWith('# '))
    return (
      <p className="page-big">
        <Marked text={block.slice(2)} active={active} />
      </p>
    );
  if (block.startsWith('## '))
    return (
      <h3>
        <Marked text={block.slice(3)} active={active} />
      </h3>
    );
  return (
    <p>
      <Marked text={block} active={active} />
    </p>
  );
}

/* One page of a sample PDF. active: the key of the passage that is quoted */
export const SamplePage = ({ blocks, active = null }) => (
  <article className="page">
    {blocks.map((block, i) => (
      <Block key={i} block={block} active={active} />
    ))}
  </article>
);
