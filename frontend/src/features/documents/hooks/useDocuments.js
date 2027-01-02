import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useToast } from '@/shared/ui/index.js';
import { messageOf } from '@/shared/api/index.js';
import * as api from '../api.js';

/* The first submission saves its PDF here. The caller keeps the old file until the new one is on its record */
export const useSaveDocument = (session) =>
  useMutation({ mutationFn: (file) => api.saveFile(session, file) });
export const useSaveSample = (session) =>
  useMutation({ mutationFn: (name) => api.saveSampleFile(session, name) });
/* A file that nothing refers to any more. If this fails, it only takes up space */
export const useDiscardDocument = (session) => (id) =>
  api.removeFile(session, id).catch(() => {});
export const useVerifyDocument = (session) => (id) =>
  api.readFile(session, id).then(() => undefined);

/* A PDF next to an answer or a message. audience: the account that may open it on the other side.
   record: { document, onChange } when a draft keeps the PDF. The old file goes after the draft has the new one */
export function useAttachment(session, audience, record) {
  const [own, setOwn] = useState(null);
  const document = record ? record.document : own;
  const put = record ? record.onChange : setOwn;
  const discard = useDiscardDocument(session);
  const change = useMutation({
    mutationFn: async (file) => {
      const next = file && (await api.saveFile(session, file, audience));
      try {
        await put(next);
      } catch (error) {
        if (next) discard(next.id);
        throw error;
      }
      if (document) discard(document.id);
    },
  });
  return {
    document,
    isSaving: change.isPending,
    error: change.error,
    attach: (file) => file && !change.isPending && change.mutate(file),
    remove: () => !change.isPending && change.mutate(null),
    /* The file now belongs to the message that was sent */
    sent() {
      setOwn(null);
      change.reset();
    },
  };
}

/* staleTime: the bytes of a stored file never change */
export const useFile = (session, id) =>
  useQuery({
    queryKey: ['file', session.accountId, id],
    queryFn: () => api.readFile(session, id),
    staleTime: Infinity,
  });
export const useSampleText = (id, enabled) =>
  useQuery({
    queryKey: ['sample-text', id],
    queryFn: () => api.readSample(id),
    enabled,
    staleTime: Infinity,
  });

export function useDownload(session) {
  const say = useToast();
  return async ({ id, name }) => {
    try {
      const url = URL.createObjectURL(await api.readFile(session, id));
      const link = window.document.createElement('a');
      link.href = url;
      link.download = name;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (error) {
      say(messageOf(error));
    }
  };
}
