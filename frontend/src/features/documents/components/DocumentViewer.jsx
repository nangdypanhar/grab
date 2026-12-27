import { Fragment, useEffect, useRef, useState } from 'react';
import { Button, ErrorText, Lines } from '@/shared/ui/index.js';
import { messageOf } from '@/shared/api/index.js';
import { day } from '@/shared/lib/index.js';
import { passages } from '../model.js';
import { useDownload, useFile, useSampleText } from '../hooks/useDocuments.js';
import '../documents.css';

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

function PdfFrame({ session, document, page }) {
  const { data: blob, error } = useFile(session, document.id);
  const download = useDownload(session);
  const frame = useRef(null);
  const canShow = navigator.pdfViewerEnabled !== false;
  useEffect(() => {
    if (!blob || !frame.current) return undefined;
    const url = URL.createObjectURL(blob);
    frame.current.src = `${url}#page=${page}`;
    return () => URL.revokeObjectURL(url);
  }, [blob, page]);
  if (error)
    return (
      <div className="pdf-note">
        <ErrorText>{messageOf(error)}</ErrorText>
      </div>
    );
  if (!blob)
    return (
      <p className="pdf-note muted" role="status">
        Loading the PDF
      </p>
    );
  /* Most phones cannot show a PDF inside a page */
  if (!canShow) {
    return (
      <div className="pdf-note">
        <p>This browser cannot show a PDF inside the page</p>
        <Button kind="main" icon="download" onClick={() => download(document)}>
          Download the PDF
        </Button>
      </div>
    );
  }
  return (
    <iframe
      ref={frame}
      key={page}
      className="pdf-frame"
      title={`${document.name}, page ${page}`}
    />
  );
}

/* Brings the quoted passage into view: inside the list of pages on wide screens, in the window on small ones */
function reveal(pages, passage) {
  const mark = pages.querySelector(`[data-passage="${passage}"]`);
  if (!mark) return;
  if (pages.scrollHeight > pages.clientHeight + 1) {
    const top = (node) =>
      pages.scrollTop +
      node.getBoundingClientRect().top -
      pages.getBoundingClientRect().top;
    pages.scrollTo({
      top: Math.max(
        top(mark.closest('.page')) - 16,
        top(mark) - pages.clientHeight * 0.6,
      ),
    });
  } else mark.scrollIntoView({ block: 'center' });
  mark.focus({ preventScroll: true });
}

function usePageNow(ref, count) {
  const [now, setNow] = useState(1);
  useEffect(() => {
    const update = () => {
      const all = [...(ref.current?.querySelectorAll('.page') ?? [])];
      if (all[0]?.offsetParent)
        setNow(
          Math.max(
            1,
            all.findLastIndex(
              (page) => page.getBoundingClientRect().top < innerHeight / 2,
            ) + 1,
          ),
        );
    };
    update();
    document.addEventListener('scroll', update, true);
    return () => document.removeEventListener('scroll', update, true);
  }, [ref, count]);
  return now;
}

/* versions: oldest first. answers: what the organizer wrote, shown after the newest version.
   target: { key, version, page } of the quote that was chosen, a new object for every click */
export function DocumentViewer({ session, versions, answers = [], target }) {
  /* What the reader picked counts until the next quote is chosen */
  const [choice, setChoice] = useState({ target, version: null });
  const pagesRef = useRef(null);
  const newest = versions.at(-1);
  const wanted =
    choice.target === target
      ? (choice.version ?? target?.version)
      : target?.version;
  const shown = versions.find(({ version }) => version === wanted) ?? newest;
  const sample = useSampleText(shown.id, !!shown.sample);
  const answerPage =
    shown === newest && answers.length > 0
      ? [
          [
            '## Answers from the organizer',
            ...answers.map(
              (text, i) => `{a${i + 1}|${text.replace(/[{}|]/g, ' ')}}`,
            ),
          ],
        ]
      : [];
  const pages = [...(shown.sample ? (sample.data ?? []) : []), ...answerPage];
  const pageNow = usePageNow(pagesRef, pages.length);
  const onThisVersion = target?.version === shown.version;

  const ready = pages.length > 0;
  useEffect(() => {
    if (target && onThisVersion && ready) reveal(pagesRef.current, target.key);
  }, [target, onThisVersion, ready]);

  return (
    <section className="card doc" aria-labelledby="t-doc">
      <div className="card-head">
        <div>
          <h2 id="t-doc">{shown.name}</h2>
          <p className="muted">
            Version {shown.version}, {day(shown.at)}.{' '}
            {shown.sample ? (
              <span>
                Page {pageNow} of {pages.length}
              </span>
            ) : (
              'Submitted PDF'
            )}
          </p>
        </div>
        {versions.length > 1 && (
          <div className="pick-one">
            <label className="sr" htmlFor="pdf-version">
              PDF version
            </label>
            <select
              id="pdf-version"
              value={shown.version}
              onChange={(event) =>
                setChoice({ target, version: Number(event.target.value) })
              }
            >
              {versions.toReversed().map(({ version }) => (
                <option key={version} value={version}>
                  Version {version}
                  {version === newest.version ? ', newest' : ''}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      <div
        ref={pagesRef}
        className={`pages${shown.sample ? '' : ' has-file'}`}
        tabIndex={0}
        role="region"
        aria-label={`${shown.name}${shown.sample ? ', sample text' : ''}`}
      >
        {!shown.sample && (
          <PdfFrame
            session={session}
            document={shown}
            page={onThisVersion && target.page ? target.page : 1}
          />
        )}
        {pages.map((page, i) => (
          <article key={i} className="page">
            {page.map((block, n) => (
              <Block
                key={n}
                block={block}
                active={onThisVersion ? target.key : null}
              />
            ))}
          </article>
        ))}
      </div>
    </section>
  );
}
