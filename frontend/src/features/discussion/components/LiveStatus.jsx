import { Icon } from '@/shared/ui/index.js';
import '../discussion.css';

const WORDS = {
  live: ['circle-check', 'Live. New messages show by themselves'],
  connecting: ['loader', 'Connecting to live updates…'],
  failed: [
    'wifi-off',
    'Not connected to live updates. New messages still show within 10 seconds',
  ],
  off: [
    'wifi-off',
    'Live updates are not set up. New messages still show within 10 seconds',
  ],
};

/* connection: what useProposalRealtime returns */
export function LiveStatus({ connection }) {
  const [icon, text] = WORDS[connection];
  return (
    <p className={`live-status ${connection}`} role="status">
      <Icon name={icon} />
      {text}
    </p>
  );
}
