import mongoose from "mongoose";
import {
  FILE_TYPES,
  ISSUE_CATEGORIES,
  ISSUE_STATUS,
  PROJECT_ROLES,
  PROJECT_STATUS,
  SEVERITY,
} from "../domain.js";

const { Schema } = mongoose;
const { ObjectId, Mixed } = Schema.Types;
const ref = (name, extra) => ({ type: ObjectId, ref: name, ...extra });
const timestamps = { timestamps: true, versionKey: false };
const frozen = { versionKey: false, strict: "throw" };

// History and audit records are written once. Every other write path throws.
function appendOnly(schema) {
  const refuse = () => {
    throw new Error("This collection is append-only.");
  };
  for (const op of [
    "updateOne", "updateMany", "findOneAndUpdate", "replaceOne",
    "findOneAndReplace", "deleteOne", "deleteMany", "findOneAndDelete",
  ])
    schema.pre(op, { query: true, document: true }, refuse);
  schema.pre("bulkWrite", refuse);
  schema.pre("save", function () {
    if (!this.isNew) refuse();
  });
  return schema;
}

// Reuse compiled models across dev hot reloads.
const model = (name, schema, collection) =>
  mongoose.models[name] || mongoose.model(name, schema, collection);

export const User = model("User", new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  role: String,
  designation: { type: String, default: "" },
  department: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
  mustChangePassword: { type: Boolean, default: false },
  failedAttempts: { type: Number, default: 0 },
  lockedUntil: { type: Date, default: null },
  lastLoginAt: { type: Date, default: null },
  // Raised to end every existing session of this user.
  sessionVersion: { type: Number, default: 0 },
}, timestamps), "users");

const projectSchema = new Schema({
  code: String,
  name: { type: String, required: true },
  description: { type: String, default: "" },
  client: { type: String, default: "" },
  department: { type: String, default: "" },
  status: { type: String, enum: Object.keys(PROJECT_STATUS), default: "active" },
  startDate: { type: String, default: null },
  // The planned end date. Kept under its original name so no data moves.
  dueDate: { type: String, default: null },
  actualEnd: { type: String, default: null },
  ownerId: ref("User", { required: true, index: true }),
  members: {
    type: [new Schema({
      userId: ref("User", { required: true }),
      role: { type: String, enum: Object.keys(PROJECT_ROLES), default: "member" },
      addedAt: Date,
    }, { _id: false })],
    default: undefined,
  },
  // Before the upgrade, members were a plain list of ids.
  memberIds: { type: [ObjectId], default: undefined },
  archivedAt: { type: Date, default: null },
}, timestamps);
projectSchema.index({ code: 1 }, { unique: true, partialFilterExpression: { code: { $type: "string" } } });
projectSchema.index({ "members.userId": 1 });
projectSchema.index({ memberIds: 1 });
export const Project = model("Project", projectSchema, "projects");

const issueSchema = new Schema({
  issueId: { type: String, required: true, unique: true },
  projectId: ref("Project", { required: true }),
  title: { type: String, required: true },
  description: { type: String, default: "" },
  category: { type: String, enum: Object.keys(ISSUE_CATEGORIES), default: "bug" },
  severity: { type: String, enum: Object.keys(SEVERITY), default: "medium" },
  status: { type: String, enum: Object.keys(ISSUE_STATUS), default: "open" },
  assignees: { type: [ObjectId], default: [] },
  tags: { type: [String], default: [] },
  dueDate: { type: String, default: null },
  // Set by the server on creation and never changed.
  loggedBy: ref("User", { required: true, immutable: true }),
  loggedAt: { type: Date, required: true, immutable: true },
  resolvedAt: { type: Date, default: null },
  resolvedBy: ref("User", { default: null }),
  resolutionNote: { type: String, default: "" },
  deletedAt: { type: Date, default: null },
  deletedBy: ref("User", { default: null }),
  deleteReason: { type: String, default: "" },
  // Set on issues migrated from the old tasks collection.
  legacyTaskId: ObjectId,
}, timestamps);
issueSchema.index({ projectId: 1, status: 1 });
issueSchema.index({ assignees: 1, status: 1 });
issueSchema.index({ loggedBy: 1, status: 1 });
issueSchema.index({ loggedAt: -1 });
issueSchema.index({ legacyTaskId: 1 }, { unique: true, partialFilterExpression: { legacyTaskId: { $type: "objectId" } } });
export const Issue = model("Issue", issueSchema, "issues");

const issueHistorySchema = new Schema({
  issueId: ref("Issue", { required: true }),
  field: { type: String, required: true },
  old: Mixed,
  new: Mixed,
  by: ref("User", { required: true }),
  at: { type: Date, required: true },
}, frozen);
issueHistorySchema.index({ issueId: 1, at: 1 });
export const IssueHistory = model("IssueHistory", appendOnly(issueHistorySchema), "issueHistory");

const assignmentSchema = new Schema({
  projectId: ref("Project", { required: true }),
  userId: ref("User", { required: true }),
  action: { type: String, enum: ["added", "removed", "role_changed"], required: true },
  role: String,
  by: ref("User", { required: true }),
  at: { type: Date, required: true },
}, frozen);
assignmentSchema.index({ projectId: 1, at: 1 });
export const AssignmentHistory = model("AssignmentHistory", appendOnly(assignmentSchema), "assignmentHistory");

const auditSchema = new Schema({
  userId: ref("User", { default: null }),
  userName: { type: String, default: "" },
  action: { type: String, required: true },
  entity: { type: String, required: true },
  entityId: { type: String, default: "" },
  entityLabel: { type: String, default: "" },
  changes: { type: Mixed, default: null },
  ip: { type: String, default: "" },
  userAgent: { type: String, default: "" },
  at: { type: Date, required: true },
}, { ...frozen, minimize: false });
auditSchema.index({ at: -1 });
auditSchema.index({ userId: 1, at: -1 });
auditSchema.index({ entity: 1, entityId: 1, at: -1 });
export const AuditLog = model("AuditLog", appendOnly(auditSchema), "auditLogs");

const attachmentSchema = new Schema({
  projectId: ref("Project", { required: true }),
  issueId: ref("Issue", { required: true, index: true }),
  // All versions of one file share a groupId.
  groupId: { type: String, required: true },
  version: { type: Number, required: true },
  storedName: { type: String, required: true, unique: true },
  originalName: { type: String, required: true },
  ext: { type: String, enum: Object.keys(FILE_TYPES), required: true },
  size: { type: Number, required: true },
  uploadedBy: ref("User", { required: true }),
  uploadedAt: { type: Date, required: true },
}, { versionKey: false });
attachmentSchema.index({ groupId: 1, version: 1 }, { unique: true });
export const Attachment = model("Attachment", attachmentSchema, "attachments");

export const Counter = model("Counter", new Schema({
  _id: String,
  seq: { type: Number, default: 0 },
}, { versionKey: false }), "counters");

const attemptSchema = new Schema({
  _id: String,
  count: Number,
  expiresAt: Date,
}, { versionKey: false });
attemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const LoginAttempt = model("LoginAttempt", attemptSchema, "loginAttempts");
