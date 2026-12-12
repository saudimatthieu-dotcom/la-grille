import mongoose from "mongoose";

const messageSchema = new mongoose.Schema({
  league: { type: mongoose.Schema.Types.ObjectId, ref: "leagues" },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "users", default: null },
  type: { type: String, enum: ["chat", "system"], default: "chat" },
  text: String,
  // An admin hid it after a report: the text is kept (evidence), but the players only see a notice
  hidden: { type: Boolean, default: false },
  meta: mongoose.Schema.Types.Mixed,
  // Emoji reactions, like WhatsApp: one per player (modules/reactions.ts)
  reactions: {
    type: [
      {
        _id: false,
        user: { type: mongoose.Schema.Types.ObjectId, ref: "users" },
        emoji: String,
      },
    ],
    default: [],
  },
  createdAt: { type: Date, default: Date.now },
});

const Message = mongoose.model("messages", messageSchema);

export default Message;
