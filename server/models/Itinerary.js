const mongoose = require("mongoose");
const { Schema } = mongoose;

const placeSchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 200 },
    area: { type: String, maxlength: 200, default: "" },
    day: { type: Number, required: true },
    // GeoJSON Point: coordinates [lon, lat] ke order me
    location: {
      type: { type: String, enum: ["Point"], required: true },
      coordinates: { type: [Number], required: true },
    },
  },
  { _id: false }
);

const daySchema = new Schema(
  {
    day: { type: Number, required: true },
    metric: { type: String, enum: ["tour", "path"] },
    randomKm: Number,
    nnKm: Number,
    optimizedKm: Number,
    skipped: String,
    route: [placeSchema],
  },
  { _id: false }
);

const itinerarySchema = new Schema({
  shareId: { type: String, required: true, unique: true },
  destination: { type: String, required: true, maxlength: 100 },
  daysCount: { type: Number, required: true },
  center: { lat: Number, lon: Number },
  suggestedCount: Number,
  validCount: Number,
  days: [daySchema],
  totals: { randomKm: Number, optimizedKm: Number, savedVsRandomPct: Number },
  createdAt: { type: Date, default: Date.now },
});

// Geospatial queries ke liye (jaise "is jagah ke paas ke plans")
itinerarySchema.index({ "days.route.location": "2dsphere" });

module.exports = mongoose.model("Itinerary", itinerarySchema);