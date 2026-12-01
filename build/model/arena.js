import mongoose from "mongoose";
const arenaSchema = new mongoose.Schema({
    "accountId": { type: String, required: true, unique: true },
    "hype": { type: Number, default: 0 },
    "division": { type: Number, default: 0 },
    "wins": { type: Number, default: 0 },
    "kills": { type: Number, default: 0 }
}, {
    "collection": "arena"
});
const model = mongoose.model('Arena', arenaSchema);
export default model;
//# sourceMappingURL=arena.js.map