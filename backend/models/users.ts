import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  email: { type: String, unique: true, required: true, lowercase: true, trim: true },
  password: { type: String, required: true },
  token: String,
  avatar: String,
  // Season total on the general grid (the general ranking) — no bonus and no sabotage here
  points: { type: Number, default: 0 },
  // Admins pick the matches of the officielle, classique and exotique grids, and hand out the VIP pass
  isAdmin: { type: Boolean, default: false },
  // VIP pass: active until this date (null: never had it) — given by an admin until in-app payment exists
  vipUntil: { type: Date, default: null },
  // Proof of consent (RGPD): when the user ticked "15 ans ou plus + CGU" at sign-up — null for the testers who signed up before the box existed
  termsAcceptedAt: { type: Date, default: null },
  // Forgot password: the 6-digit code is stored hashed (like the password), valid 15 min, 5 tries max
  resetCode: { type: String, default: null },
  resetExpires: { type: Date, default: null },
  resetAttempts: { type: Number, default: 0 },
  // Expo push tokens: one per device (phone, tablet, later the website) — a list so a new device doesn't replace the old one
  pushTokens: [{ _id: false, token: String, platform: String }],
  // Which notifications the user wants (switches in Profil) — all on by default
  notifications: {
    newGrid: { type: Boolean, default: true },
    closingSoon: { type: Boolean, default: true },
    firstPoints: { type: Boolean, default: true },
    weekend: { type: Boolean, default: true },
    results: { type: Boolean, default: true },
  },
  // The last week ("2026-45") each game notification was sent for: never twice the same week (modules/gamePush.ts)
  pushSent: {
    newGrid: { type: String, default: null },
    closingSoon: { type: String, default: null },
    firstPoints: { type: String, default: null },
    weekend: { type: String, default: null },
    results: { type: String, default: null },
  },
  // The profile's badges (modules/badges.ts): which, how many times, and when first won
  badges: [{ _id: false, id: String, count: { type: Number, default: 1 }, firstAt: Date }],
  // Totals behind the badges won by reaching a number: points won thanks to bonuses (Opti'),
  // perfect predictions per sport (Footeux, Le boucher, Iceman…)
  bonusPoints: { type: Number, default: 0 },
  perfectCounts: {
    football: { type: Number, default: 0 },
    rugby: { type: Number, default: 0 },
    basket: { type: Number, default: 0 },
    hockey: { type: Number, default: 0 },
    handball: { type: Number, default: 0 },
    americanfootball: { type: Number, default: 0 },
    // Also counted in football
    womensFootball: { type: Number, default: 0 },
  },
  createdAt: { type: Date, default: Date.now },
});

const User = mongoose.model("users", userSchema);

export default User;
