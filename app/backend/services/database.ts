import mongoose from "mongoose";
export const KEY = "owner";
export const schema = new mongoose.Schema(
  {
    _id: String,
    revision: { type: Number, required: true },
    state: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { timestamps: true, minimize: false },
);
export const Workspace: mongoose.Model<
  mongoose.InferSchemaType<typeof schema>
> = mongoose.models.Workspace || mongoose.model("Workspace", schema);
export let connection;
export async function connect() {
  if (mongoose.connection.readyState === 1) return;
  connection ??= mongoose
    .connect(process.env.MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
      maxPoolSize: 5,
    })
    .catch((e) => {
      connection = null;
      throw e;
    });
  await connection;
}
