import type { NotificationKind } from "../types";

// The 5 notifications, as the Profil switches list them
export const NOTIFICATIONS: { kind: NotificationKind; label: string; description: string }[] = [
  { kind: "newGrid", label: "Nouvelle grille", description: "Les matchs de la semaine sont choisis" },
  { kind: "closingSoon", label: "Fermeture de la grille", description: "La grille va bientôt se fermer" },
  { kind: "firstPoints", label: "Premiers points", description: "Tes premiers points de la semaine sont arrivés" },
  { kind: "weekend", label: "Matchs du dimanche", description: "Un rappel le dimanche, si tu as joué la semaine" },
  { kind: "results", label: "Résultats", description: "Les résultats sont arrivés" },
];
