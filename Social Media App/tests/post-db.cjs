// Run a disposable mongod bound to loopback. Never use the app's MongoDB URL.
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const net = require("node:net");
const mongoose = require("mongoose");
const tempRoot = os.tmpdir();

function mongodBinary() {
  if (process.env.MONGOD_BINARY) return process.env.MONGOD_BINARY;
  if (process.platform === "win32" && process.env.ProgramFiles) {
    const folder = path.join(process.env.ProgramFiles, "MongoDB", "Server");
    if (fs.existsSync(folder)) {
      for (const version of fs.readdirSync(folder).sort().reverse()) {
        const binary = path.join(folder, version, "bin", "mongod.exe");
        if (fs.existsSync(binary)) return binary;
      }
    }
  }
  return "mongod";
}

module.exports = async function startPostDatabase({ replicaSet = false } = {}) {
  const binary = mongodBinary();
  const socket = net.createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));

  const directory = fs.mkdtempSync(path.join(tempRoot, "post-db-"));
  const child = spawn(binary, [
    "--dbpath", directory, "--bind_ip", "127.0.0.1", "--port", String(port),
    "--wiredTigerCacheSizeGB", "0.25",
    ...(replicaSet ? ["--replSet", "commentTests", "--oplogSize", "32"] : []),
  ], { windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  const stopped = new Promise(resolve => child.once("close", resolve));
  const close = async () => {
    await mongoose.disconnect();
    if (child.exitCode === null && child.pid) child.kill();
    await stopped;
    fs.rmSync(directory, { recursive: true, force: true, maxRetries: 5 });
  };
  try {
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Test mongod timed out")), 20000);
      const done = error => {
        clearTimeout(timer);
        if (error) reject(error);
        else resolve();
      };
      let tail = "";
      child.on("error", done);
      child.once("exit", code => done(new Error("Test mongod exited " + code + " " + tail)));
      const watch = chunk => {
        tail = (tail + chunk).slice(-5000);
        if (tail.includes("Waiting for connections")) done();
      };
      child.stdout.on("data", watch);
      child.stderr.on("data", watch);
    });
    const host = "127.0.0.1:" + port;
    if (replicaSet) {
      const client = new mongoose.mongo.MongoClient("mongodb://" + host, {
        directConnection: true, serverSelectionTimeoutMS: 5000,
      });
      try {
        await client.db("admin").command({
          replSetInitiate: { _id: "commentTests", members: [{ _id: 0, host }] },
        });
      } finally {
        await client.close();
      }
    }
    await mongoose.connect("mongodb://" + host + "/post_test", {
      ...(replicaSet ? { replicaSet: "commentTests" } : {}),
      serverSelectionTimeoutMS: replicaSet ? 15000 : 5000, autoIndex: false,
    });
    return close;
  } catch (err) {
    await close();
    throw err;
  }
};
