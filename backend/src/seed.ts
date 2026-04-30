import { insertEvent, clearEvents } from "./db";
import crypto from "crypto";
import { EventType } from "./types";

// Generate mock users
const users = Array.from({ length: 25 }, (_, i) => `user_${i + 1}`);

// Common student travel routes for a Northeast ride-sharing marketplace
const routes = [
  { origin: "Ithaca", destination: "NYC" },
  { origin: "Ithaca", destination: "Boston" },
  { origin: "Cornell", destination: "JFK Airport" },
  { origin: "NYC", destination: "Ithaca" },
  { origin: "Boston", destination: "NYC" },
  { origin: "Syracuse", destination: "Ithaca" },
];

// Simulate the last 14 days of activity
const DAYS = 14;

function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomTimestampWithinDay(daysAgo: number): number {
  const now = new Date();
  const target = new Date(now);

  target.setDate(now.getDate() - daysAgo);
  target.setHours(
    Math.floor(Math.random() * 24),
    Math.floor(Math.random() * 60),
    Math.floor(Math.random() * 60),
    0
  );

  return target.getTime();
}

function createEvent({
  userId,
  eventType,
  timestamp,
  rideId,
  origin,
  destination,
}: {
  userId: string;
  eventType: EventType;
  timestamp: number;
  rideId: string;
  origin: string;
  destination: string;
}) {
  insertEvent({
    id: crypto.randomUUID(),
    userId,
    eventType,
    timestamp,
    rideId,
    origin,
    destination,
  });
}

/**
 * Generate synthetic ride marketplace event data.
 *
 * This simulates a realistic marketplace funnel:
 * ride_viewed → ride_requested → ride_booked
 *
 * Each event also includes route context so the backend can analyze
 * route-level demand and conversion performance.
 */
function generateEvents() {
  clearEvents();

  for (let daysAgo = DAYS - 1; daysAgo >= 0; daysAgo--) {
    const dailyViews = 20 + Math.floor(Math.random() * 25);

    for (let i = 0; i < dailyViews; i++) {
      const userId = randomChoice(users);
      const route = randomChoice(routes);
      const rideId = crypto.randomUUID();
      const timestamp = randomTimestampWithinDay(daysAgo);

      createEvent({
        userId,
        eventType: "ride_viewed",
        timestamp,
        rideId,
        origin: route.origin,
        destination: route.destination,
      });

      if (Math.random() < 0.6) {
        createEvent({
          userId,
          eventType: "ride_requested",
          timestamp: timestamp + 1000 * 60 * 3,
          rideId,
          origin: route.origin,
          destination: route.destination,
        });
      }

      if (Math.random() < 0.28) {
        createEvent({
          userId,
          eventType: "ride_booked",
          timestamp: timestamp + 1000 * 60 * 8,
          rideId,
          origin: route.origin,
          destination: route.destination,
        });
      }
    }
  }
}

generateEvents();

console.log("✅ Seed data generated successfully with route context!");