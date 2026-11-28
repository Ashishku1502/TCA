/// <reference types="vite/client" />

declare module 'canvas-confetti' {
  const confetti: any;
  export default confetti;
}

declare module 'react-dom/client' {
  export function createRoot(container: Element | DocumentFragment): any;
  export function hydrateRoot(container: Element | DocumentFragment, initialChildren: any): any;
}
