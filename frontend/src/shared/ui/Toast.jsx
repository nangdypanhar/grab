import { useCallback, useRef, useState } from 'react';
import { ToastContext } from './useToast.js';

export function ToastProvider({ children }) {
  const [text, setText] = useState('');
  const timer = useRef();
  const say = useCallback((message) => {
    setText(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(''), 5000);
  }, []);
  return (
    <ToastContext value={say}>
      {children}
      <div className="toast" role="status">
        {text}
      </div>
    </ToastContext>
  );
}
