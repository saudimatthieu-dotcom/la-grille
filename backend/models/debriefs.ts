import mongoose from "mongoose";

// One league's Debrief for one week, worked out on Monday with the recap (modules/debrief.ts) —
// the players' names and avatars are read when it's shown, so a new avatar shows up there too
const debriefSchema = new mongoose.Schema({
  league: { type: mongoose.Schema.Types.ObjectId, ref: "leagues" },
  grid: { type: mongoose.Schema.Types.ObjectId, ref: "grids" },
  season: Number,
  week: Number,
  champions: [{ _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: "users" }, points: Number, total: Number }],
  comeback: { type: { _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: "users" }, places: Number }, default: null },
  bestBySport: [
    {
      _id: false,
      sport: String,
      user: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
      correct: Number,
      total: Number,
      percent: Number,
    },
  ],
  perfect: [{ _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: "users" } }],
  matchCount: Number,
  surprise: {
    type: { _id: false, user: { type: mongoose.Schema.Types.ObjectId, ref: "users" }, points: Number, rank: Number },
    default: null,
  },
  createdAt: { type: Date, default: Date.now },
});

// Once per league and week
debriefSchema.index({ league: 1, season: 1, week: 1 }, { unique: true });

const Debrief = mongoose.model("debriefs", debriefSchema);

export default Debrief;
