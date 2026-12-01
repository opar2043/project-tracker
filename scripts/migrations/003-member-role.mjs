import { User } from "../../lib/server/models.js";

// "admin" always meant an ordinary user. The app already treats it that way;
// this only makes the stored value say so. "superadmin" (Admin) is not touched.
export async function up({ dryRun, log }) {
  const filter = { role: "admin" };
  log(`${await User.countDocuments(filter)} user(s) to rename from "admin" to "member"`);
  if (!dryRun) await User.updateMany(filter, { $set: { role: "member" } }, { timestamps: false });
}
