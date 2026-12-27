import { createContext, useContext } from 'react';

export const ToastContext = createContext(() => {});
/* say('Message sent') shows a short message and reads it out */
export const useToast = () => useContext(ToastContext);
