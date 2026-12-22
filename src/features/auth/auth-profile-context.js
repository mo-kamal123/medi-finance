import { createContext, useContext } from 'react';
export const AuthProfileContext = createContext(null);
export const useAuthProfile = () => useContext(AuthProfileContext);
