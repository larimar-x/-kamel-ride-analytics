import express from "express";
import cors from "cors";
import crypto from "crypto";
import {
  insertEvent,
  getSummary,
  getFunnel,
  getDailyTrend,
  getRouteAnalytics,
  getInsights,
  getAnomalies,
  getAnomalyInsights,
  getUserSegments,
} from "./db";
import { EventType } from "./types";

const app = express();
const PORT = 3000;

const allowedEventTypes: EventType[] = [
  "ride_posted",
  "ride_viewed",
  "ride_requested",
  "ride_booked",
  "chat_started",
];

const allowedRanges = ["7d", "14d", "30d", "all"];

function getRangeFromQuery(range: unknown): string {
  if (typeof range !== "string") {
    return "all";
  }

  if (!allowedRanges.includes(range)) {
    return "all";
  }

  return range;
}

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Kamel Ride Analytics API is running",
    endpoints: [
      "/events",
      "/analytics/summary?range=7d",
      "/analytics/funnel?range=7d",
      "/analytics/trend?range=7d",
      "/analytics/routes?range=7d",
      "/analytics/insights?range=7d",
      "/analytics/anomalies?range=7d",
      "/analytics/anomaly-insights?range=7d",
      "/analytics/user-segments?range=7d",
    ],
  });
});

app.post("/events", (req, res) => {
  const { userId, eventType, rideId, origin, destination } = req.body;

  if (!userId || !eventType) {
    return res.status(400).json({
      error: "Missing required fields: userId and eventType",
    });
  }

  if (!allowedEventTypes.includes(eventType)) {
    return res.status(400).json({
      error: "Invalid eventType",
      allowedEventTypes,
    });
  }

  const event = {
    id: crypto.randomUUID(),
    userId,
    eventType,
    timestamp: Date.now(),
    rideId,
    origin,
    destination,
  };

  insertEvent(event);

  res.status(201).json({
    success: true,
    event,
  });
});

app.get("/analytics/summary", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getSummary(range));
});

app.get("/analytics/funnel", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getFunnel(range));
});

app.get("/analytics/trend", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getDailyTrend(range));
});

app.get("/analytics/routes", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getRouteAnalytics(range));
});

app.get("/analytics/insights", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getInsights(range));
});

app.get("/analytics/anomalies", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getAnomalies(range));
});

app.get("/analytics/anomaly-insights", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getAnomalyInsights(range));
});

app.get("/analytics/user-segments", (req, res) => {
  const range = getRangeFromQuery(req.query.range);
  res.json(getUserSegments(range));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});