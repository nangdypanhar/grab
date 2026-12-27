import { useState } from 'react';
import { Dialog, DialogHead, Icon } from '@/shared/ui/index.js';
import { Letter } from '../components/OfferBits.jsx';

/* Paper gets the letter only. The dialog is in the page while it is closed, so it can be printed */
function printLetter() {
  const letter = document.getElementById('offer-letter');
  letter.classList.add('on-paper');
  addEventListener('afterprint', () => letter.classList.remove('on-paper'), {
    once: true,
  });
  print();
}

export function useLetter(proposal, offer) {
  const [open, setOpen] = useState(false);
  return {
    links: (
      <div className="quiet">
        <button type="button" onClick={() => setOpen(true)}>
          <Icon name="file-text" />
          Full letter
        </button>
        <button type="button" onClick={printLetter}>
          <Icon name="printer" />
          Print or save
        </button>
      </div>
    ),
    dialog: offer && (
      <Dialog
        id="offer-letter"
        className="letter"
        open={open}
        onClose={() => setOpen(false)}
        labelledBy="t-letter"
      >
        <DialogHead
          id="t-letter"
          title="Offer letter"
          onClose={() => setOpen(false)}
        />
        <Letter proposal={proposal} offer={offer} />
      </Dialog>
    ),
  };
}
