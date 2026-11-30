import { MongoClient } from "mongodb";

// The connection lives on globalThis so dev hot reloads and warm serverless
// invocations reuse it instead of opening a new pool each time.
const store = globalThis;

async function connect() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");
  const client = new MongoClient(process.env.MONGODB_URI, {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
  try {
    await client.connect();
    // Without MONGODB_DB, the database named in the URI is used.
    const db = client.db(process.env.MONGODB_DB || undefined);
    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("projects").createIndex({ ownerId: 1 }),
      db.collection("projects").createIndex({ memberIds: 1 }),
      db.collection("tasks").createIndex({ projectId: 1, dueDate: 1 }),
      db.collection("tasks").createIndex({ assigneeId: 1 }),
      db
        .collection("loginAttempts")
        .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);
    return { client, db };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export async function connectDB() {
  // Forget a failed attempt so the next request can retry.
  store.mongoConnection ??= connect().catch((error) => {
    store.mongoConnection = undefined;
    throw error;
  });
  return (await store.mongoConnection).db;
}

// For scripts: the app itself keeps the connection open.
export async function closeDB() {
  if (!store.mongoConnection) return;
  const { client } = await store.mongoConnection;
  store.mongoConnection = undefined;
  await client.close();
}
