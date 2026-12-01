import { randomUUID } from "node:crypto";
import { FILE_TYPES } from "../domain.js";
import { assertNotArchived, userMap } from "./access.js";
import { audit } from "./audit.js";
import { json } from "./handle.js";
import { findIssue } from "./issue.js";
import { Attachment, IssueHistory } from "./models.js";
import { storage } from "./storage.js";
import { HttpError, parseId } from "./validate.js";

const maxBytes = () => (Number(process.env.MAX_UPLOAD_MB) || 25) * 1024 * 1024;

// The extension must be allowed and the content must match it.
function checkType(name, bytes) {
  const ext = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
  const type = Object.hasOwn(FILE_TYPES, ext ?? "") ? FILE_TYPES[ext] : null;
  if (!type) throw new HttpError(415, "This file type is not allowed.");
  const head = bytes.subarray(0, 16).toString("hex");
  let matches = type.text ? !bytes.includes(0) : type.magic.some((magic) => head.startsWith(magic));
  if (ext === "webp") matches &&= bytes.subarray(8, 12).toString("latin1") === "WEBP";
  if (!matches) throw new HttpError(415, "The file's content does not match its type.");
  return ext;
}

const cleanName = (name) =>
  (name.split(/[\\/]/).pop().replace(/[\u0000-\u001f\u007f‪-‮⁦-⁩]/g, "").trim() || "file").slice(-200);

export async function listAttachments(issueId) {
  const files = await Attachment.find({ issueId }).sort({ groupId: 1, version: -1 }).lean();
  const people = await userMap(files.map((f) => f.uploadedBy));
  return files.map((f) => serialize(f, people));
}

const serialize = (f, people) => ({
  id: f._id.toString(),
  groupId: f.groupId,
  version: f.version,
  name: f.originalName,
  size: f.size,
  preview: Boolean(FILE_TYPES[f.ext].preview),
  uploadedBy: people.get(f.uploadedBy.toString()) || null,
  uploadedAt: f.uploadedAt,
});

export async function uploadAttachment({ request, user, params, query }) {
  const { issue, project } = await findIssue(user, params.id);
  assertNotArchived(project);
  const length = Number(request.headers.get("content-length"));
  if (!length) throw new HttpError(411, "Content-Length is required.");
  const tooLarge = () => new HttpError(413, `Files must be ${maxBytes() / 1024 / 1024} MB or smaller.`);
  // Multipart framing adds a little; the exact size is checked below.
  if (length > maxBytes() + 64 * 1024) throw tooLarge();

  let file;
  try {
    file = (await request.formData()).get("file");
  } catch {
    throw new HttpError(400, "Send the file as multipart form data.");
  }
  if (!file || typeof file === "string" || !file.size) throw new HttpError(400, "Choose a file to upload.");
  if (file.size > maxBytes()) throw tooLarge();
  const name = cleanName(file.name);
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = checkType(name, bytes);

  // ?replaces=<attachment id> adds a new version of that file.
  let groupId = randomUUID();
  if (query.replaces) {
    const previous = await Attachment.findOne({ _id: parseId(query.replaces, "attachment id"), issueId: issue._id }).lean();
    if (!previous) throw new HttpError(404, "File not found.");
    groupId = previous.groupId;
  }

  const storedName = randomUUID();
  await storage().put(storedName, bytes);
  let saved;
  try {
    for (let attempt = 0; !saved; attempt++) {
      const latest = await Attachment.findOne({ groupId }).sort({ version: -1 }).lean();
      try {
        saved = await Attachment.create({
          projectId: project._id, issueId: issue._id, groupId, version: (latest?.version || 0) + 1,
          storedName, originalName: name, ext, size: file.size, uploadedBy: user.id, uploadedAt: new Date(),
        });
      } catch (error) {
        // Two new versions at once: take the next number.
        if (error.code !== 11000 || attempt > 4) throw error;
      }
    }
  } catch (error) {
    await storage().remove(storedName);
    throw error;
  }
  await IssueHistory.create([{ issueId: issue._id, field: "attachment", old: null, new: `${name} (v${saved.version})`, by: user.id, at: saved.uploadedAt }]);
  await audit(request, user, "attachment.upload", "attachment", { id: saved._id, label: name, changes: [{ field: "issue", old: null, new: issue.issueId }] });
  return json({ attachment: serialize(saved, await userMap([saved.uploadedBy])) }, 201);
}

export async function downloadAttachment({ request, user, params, query }) {
  const file = await Attachment.findById(parseId(params.id, "attachment id")).lean();
  if (!file) throw new HttpError(404, "File not found.");
  try {
    await findIssue(user, file.issueId);
  } catch (error) {
    if (error.status === 404) throw new HttpError(404, "File not found.");
    throw error;
  }
  const stream = await storage().get(file.storedName);
  if (!stream) throw new HttpError(404, "File not found.");

  const type = FILE_TYPES[file.ext];
  const inline = query.inline === "1" && type.preview;
  if (!inline) await audit(request, user, "attachment.download", "attachment", { id: file._id, label: file.originalName });
  return new Response(stream, {
    headers: {
      "Content-Type": type.mime,
      "Content-Length": String(file.size),
      "Content-Disposition": `${inline ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(file.originalName).replace(/['()*]/g, (c) => `%${c.charCodeAt(0).toString(16)}`)}`,
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
