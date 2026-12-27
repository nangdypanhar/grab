import { createContext, useContext } from 'react';

/* The person who is signed in. Role layouts set it, so every screen below one has a session of that role */
export const SessionContext = createContext(null);
export const useSession = () => useContext(SessionContext);
