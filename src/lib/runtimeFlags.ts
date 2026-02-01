export const isHttpEnabled = () => import.meta.env.VITE_DATA_PROVIDER === 'http';
export const apiBase = () => import.meta.env.VITE_API_BASE || '';
