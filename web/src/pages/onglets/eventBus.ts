// src/eventBus.ts

type EventCallback = (data: any) => void;

export const eventBus = {
  // Envoie un message (le "cri" dans le vide)
  dispatch: (event: string, data: any) => {
    document.dispatchEvent(new CustomEvent(event, { detail: data }));
  },
  
  // Écoute un message (l'oreille qui attend le "cri")
  on: (event: string, callback: EventCallback) => {
    const handler = (e: any) => callback(e.detail);
    document.addEventListener(event, handler);
    
    // Retourne une fonction pour "arrêter d'écouter" (évite les bugs)
    return () => document.removeEventListener(event, handler);
  }
};