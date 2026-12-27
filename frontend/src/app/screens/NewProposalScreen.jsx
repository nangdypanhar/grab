import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useToast } from '@/shared/ui/index.js';
import { isMock, messageOf } from '@/shared/api/index.js';
import { paths, usePageTitle } from '@/shared/lib/index.js';
import {
  PdfField,
  useDiscardDocument,
  useSaveDocument,
  useSaveSample,
  useVerifyDocument,
} from '@/features/documents/index.js';
import {
  NewProposal,
  useDraft,
  useSaveDraft,
} from '@/features/proposals/index.js';
import { useSession } from '../session.js';

/* Demo: ?sample=1 fills in a sample PDF, unless there is a draft already */
function useSampleDraft(session) {
  const [params, setParams] = useSearchParams();
  const wanted = isMock && params.has('sample');
  const draft = useDraft(session);
  const sample = useSaveSample(session);
  const save = useSaveDraft(session);
  const say = useToast();
  const started = useRef(false);
  useEffect(() => {
    if (!wanted || !draft.isSuccess || started.current) return;
    started.current = true;
    (async () => {
      try {
        if (!draft.data?.document)
          await save.mutateAsync({
            document: await sample.mutateAsync('Riverside_Food_Night.pdf'),
          });
      } catch (error) {
        say(messageOf(error));
      }
      setParams({}, { replace: true });
    })();
  });
}

export function NewProposalScreen() {
  usePageTitle('New proposal');
  const session = useSession();
  const navigate = useNavigate();
  const save = useSaveDocument(session);
  useSampleDraft(session);
  const files = {
    save: save.mutateAsync,
    isSaving: save.isPending,
    discard: useDiscardDocument(session),
    verify: useVerifyDocument(session),
  };
  return (
    <NewProposal
      session={session}
      files={files}
      renderPdfField={(field) => <PdfField session={session} {...field} />}
      onSent={({ id }) =>
        navigate(paths.organizer.proposal(id, 'sent'), { replace: true })
      }
    />
  );
}
