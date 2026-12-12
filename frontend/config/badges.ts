import type { ImageSourcePropType } from "react-native";

// The 20 badges of the profile (client's design doc, rules validated 2026-12-12) — same ids as backend modules/badges.ts.
// Drawings cut out of the client's boards (la-grille-design/design-appli/badges)
export const BADGES: { id: string; name: string; description: string; image: ImageSourcePropType }[] = [
  { id: "finisher", name: "Finisher", description: "A terminé une saison", image: require("../assets/badges/finisher.png") },
  { id: "champion", name: "Champion", description: "A remporté une ligue", image: require("../assets/badges/champion.png") },
  { id: "maillot-jaune", name: "Maillot jaune", description: "A mené toute une saison", image: require("../assets/badges/maillot-jaune.png") },
  { id: "maillot-vert", name: "Maillot vert", description: "A obtenu le plus de points sur une semaine dans une ligue", image: require("../assets/badges/maillot-vert.png") },
  { id: "connaisseur", name: "Connaisseur", description: "Au moins 1 point sur chaque match de la semaine", image: require("../assets/badges/connaisseur.png") },
  { id: "a-l-heure", name: "À l'heure", description: "A validé tous ses pronos dans les temps", image: require("../assets/badges/a-l-heure.png") },
  { id: "opti", name: "Opti'", description: "30 points grâce aux bonus", image: require("../assets/badges/opti.png") },
  { id: "iron-man", name: "Iron man", description: "S'est protégé d'un sabotage grâce à un bouclier", image: require("../assets/badges/iron-man.png") },
  { id: "traitre", name: "Traître", description: "A saboté un joueur", image: require("../assets/badges/traitre.png") },
  { id: "footeux", name: "Footeux", description: "15 pronos parfaits en football", image: require("../assets/badges/footeux.png") },
  { id: "le-boucher", name: "Le boucher", description: "15 pronos parfaits en rugby", image: require("../assets/badges/le-boucher.png") },
  { id: "l-americain", name: "L'américain", description: "15 pronos parfaits en basket", image: require("../assets/badges/l-americain.png") },
  { id: "bolide", name: "Bolide", description: "A fait un sans-faute sur la Formule 1", image: require("../assets/badges/bolide.png") },
  { id: "studieux", name: "Studieux", description: "A remporté une ligue en grille officielle", image: require("../assets/badges/studieux.png") },
  { id: "a-l-ancienne", name: "À l'ancienne", description: "A remporté une ligue en grille classique", image: require("../assets/badges/a-l-ancienne.png") },
  { id: "hipster", name: "Hipster", description: "A remporté une ligue en grille exotique", image: require("../assets/badges/hipster.png") },
  { id: "el-professor", name: "El professor", description: "A créé une ligue", image: require("../assets/badges/el-professor.png") },
  { id: "le-cinephile", name: "Le cinéphile", description: "A visionné 15 publicités", image: require("../assets/badges/le-cinephile.png") },
  { id: "air-ball", name: "Air-ball", description: "Au moins 5 pronos à 0 point sur une semaine", image: require("../assets/badges/air-ball.png") },
  { id: "on-oublie-ca", name: "On oublie ça ?", description: "A terminé à la dernière place d'une ligue", image: require("../assets/badges/on-oublie-ca.png") },
];
