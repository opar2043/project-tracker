import mongoose from "mongoose";

// Cached on globalThis so dev hot reloads and warm serverless invocations reuse
// one connection instead of opening a new pool each time.
const store = globalThis;

async function connect() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is not set.");
  try {
    await mongoose.connect(process.env.MONGODB_URI, {
      // Without MONGODB_DB, the database named in the URI is used.
      dbName: process.env.MONGODB_DB || undefined,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10000,
    });
  } catch (error) {
    await mongoose.disconnect();
    throw error;
  }
}

export async function connectDB() {
  // Forget a failed attempt so the next request can retry.
  store.mongooseConnection ??= connect().catch((error) => {
    store.mongooseConnection = undefined;
    throw error;
  });
  await store.mongooseConnection;
}

// For scripts: the app itself keeps the connection open.
export async function closeDB() {
  store.mongooseConnection = undefined;
  await mongoose.disconnect();
}

// Runs `work(session)` in a transaction, so a change and its history entry are
// saved together. A standalone MongoDB has no transactions and runs it plainly.
export async function inTransaction(work) {
  await connectDB();
  const { topology } = mongoose.connection.getClient();
  const type = topology?.description?.type;
  const servers = [...(topology?.description?.servers?.values() || [])];
  const supported =
    type !== "Single" || servers.some((server) => server.setName);
  if (!supported) return work(undefined);
  return mongoose.connection.transaction(work);
}
