import type { ImageSourcePropType } from "react-native";

// The 28 badges of the profile (client's design docs, 2026-12-12 and 2026-12-22) — same ids as backend modules/badges.ts.
// Drawings cut out of the client's boards (la-grille-design/design-appli/badges)
export const BADGES: { id: string; name: string; description: string; image: ImageSourcePropType }[] = [
  { id: "finisher", name: "Finisher", description: "A terminé une saison", image: require("../assets/badges/finisher.png") },
  { id: "champion", name: "Champion", description: "A remporté une ligue", image: require("../assets/badges/champion.png") },
  { id: "maillot-jaune", name: "Maillot jaune", description: "A mené toute une saison, du début à la fin", image: require("../assets/badges/maillot-jaune.png") },
  { id: "maillot-vert", name: "Maillot vert", description: "A remporté le plus de semaines au cours d'une saison", image: require("../assets/badges/maillot-vert.png") },
  { id: "connaisseur", name: "Connaisseur", description: "Au moins 1 point sur chaque match de la semaine", image: require("../assets/badges/connaisseur.png") },
  { id: "a-l-heure", name: "À l'heure", description: "A validé tous ses pronos dans les temps pendant une saison entière", image: require("../assets/badges/a-l-heure.png") },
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
  { id: "air-ball", name: "Air-ball", description: "Au moins 7 pronos à 0 point sur une semaine", image: require("../assets/badges/air-ball.png") },
  { id: "on-oublie-ca", name: "On oublie ça ?", description: "A terminé à la dernière place d'une ligue", image: require("../assets/badges/on-oublie-ca.png") },
  { id: "el-prono-de-oro", name: "El Prono de Oro", description: "A marqué 1000 points au classement général", image: require("../assets/badges/el-prono-de-oro.png") },
  { id: "og", name: "OG", description: "A installé l'application depuis au moins un an. Vrais reconnaissent vrais !", image: require("../assets/badges/og.png") },
  { id: "iceman", name: "Iceman", description: "15 pronos parfaits en hockey", image: require("../assets/badges/iceman.png") },
  { id: "barjot", name: "Barjot", description: "15 pronos parfaits en handball", image: require("../assets/badges/barjot.png") },
  { id: "tony-d-amato", name: "Tony d'Amato", description: "15 pronos parfaits en foot US", image: require("../assets/badges/tony-d-amato.png") },
  { id: "la-grande-boucle", name: "La Grande Boucle", description: "A fait un sans-faute en cyclisme", image: require("../assets/badges/la-grande-boucle.png") },
  { id: "grand-chelem", name: "Grand Chelem", description: "A fait un sans-faute sur le tennis d'une semaine (3 matchs minimum)", image: require("../assets/badges/grand-chelem.png") },
  { id: "marinette", name: "Marinette", description: "15 pronos parfaits en foot féminin", image: require("../assets/badges/marinette.png") },
];
