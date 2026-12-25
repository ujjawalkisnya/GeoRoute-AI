const dns = require("dns");
const mongoose = require("mongoose");

async function connectDb() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn("MONGODB_URI nahi mili: itinerary save band rahega");
    return false;
  }
  if (process.env.DNS_SERVERS) {
    try {
      dns.setServers(
        process.env.DNS_SERVERS.split(",").map((s) => s.trim()).filter(Boolean)
      );
    } catch (err) {
      console.error("DNS_SERVERS galat hai:", err.message);
    }
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });
  console.log("MongoDB connected");
  return true;
}

function dbReady() {
  return mongoose.connection.readyState === 1;
}

module.exports = { connectDb, dbReady };