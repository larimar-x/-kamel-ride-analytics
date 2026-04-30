import Database from "better-sqlite3";
import { Event } from "./types";

const db = new Database("events.db");

db.prepare(`
  CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL,
    eventType TEXT NOT NULL,
    timestamp INTEGER NOT NULL,
    rideId TEXT,
    origin TEXT,
    destination TEXT
  )
`).run();

// Add new columns if the local database was created before these fields existed
function addColumnIfMissing(columnName: string, columnDefinition: string) {
  const columns = db.prepare(`PRAGMA table_info(events)`).all() as Array<{
    name: string;
  }>;

  const exists = columns.some((column) => column.name === columnName);

  if (!exists) {
    db.prepare(`ALTER TABLE events ADD COLUMN ${columnName} ${columnDefinition}`).run();
  }
}

addColumnIfMissing("rideId", "TEXT");
addColumnIfMissing("origin", "TEXT");
addColumnIfMissing("destination", "TEXT");

// Convert range string into timestamp lower bound
function getRangeStart(range?: string): number | null {
  if (!range || range === "all") return null;

  const now = Date.now();

  if (range === "7d") return now - 7 * 24 * 60 * 60 * 1000;
  if (range === "14d") return now - 14 * 24 * 60 * 60 * 1000;
  if (range === "30d") return now - 30 * 24 * 60 * 60 * 1000;

  return null;
}

// Build a WHERE clause for queries without existing WHERE conditions
function getTimeFilter(range?: string) {
  const start = getRangeStart(range);

  if (!start) {
    return {
      whereClause: "",
      params: [] as number[],
    };
  }

  return {
    whereClause: "WHERE timestamp >= ?",
    params: [start],
  };
}

// Build an AND clause for queries that already have WHERE conditions
function getAndTimeFilter(range?: string) {
  const start = getRangeStart(range);

  if (!start) {
    return {
      andClause: "",
      params: [] as number[],
    };
  }

  return {
    andClause: "AND timestamp >= ?",
    params: [start],
  };
}

export function insertEvent(event: Event) {
  const stmt = db.prepare(`
    INSERT INTO events (
      id,
      userId,
      eventType,
      timestamp,
      rideId,
      origin,
      destination
    )
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    event.id,
    event.userId,
    event.eventType,
    event.timestamp,
    event.rideId ?? null,
    event.origin ?? null,
    event.destination ?? null
  );
}

export function clearEvents() {
  db.prepare(`DELETE FROM events`).run();
}

export function getSummary(range?: string) {
  const filter = getTimeFilter(range);

  const total = db
    .prepare(`SELECT COUNT(*) as count FROM events ${filter.whereClause}`)
    .get(...filter.params) as { count: number };

  const byType = db
    .prepare(`
      SELECT eventType, COUNT(*) as count
      FROM events
      ${filter.whereClause}
      GROUP BY eventType
      ORDER BY count DESC
    `)
    .all(...filter.params);

  const activeUsers = db
    .prepare(`
      SELECT COUNT(DISTINCT userId) as count
      FROM events
      ${filter.whereClause}
    `)
    .get(...filter.params) as { count: number };

  return {
    range: range ?? "all",
    totalEvents: total.count,
    activeUsers: activeUsers.count,
    eventsByType: byType,
  };
}

export function getFunnel(range?: string) {
  const filter = getTimeFilter(range);

  const viewed = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM events
      ${filter.whereClause}
      ${filter.whereClause ? "AND" : "WHERE"} eventType = 'ride_viewed'
    `)
    .get(...filter.params) as { count: number };

  const requested = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM events
      ${filter.whereClause}
      ${filter.whereClause ? "AND" : "WHERE"} eventType = 'ride_requested'
    `)
    .get(...filter.params) as { count: number };

  const booked = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM events
      ${filter.whereClause}
      ${filter.whereClause ? "AND" : "WHERE"} eventType = 'ride_booked'
    `)
    .get(...filter.params) as { count: number };

  return {
    range: range ?? "all",
    viewed: viewed.count,
    requested: requested.count,
    booked: booked.count,
  };
}

export function getDailyTrend(range?: string) {
  const filter = getTimeFilter(range);

  const rows = db
    .prepare(`
      SELECT
        date(timestamp / 1000, 'unixepoch') as date,
        COUNT(*) as events,
        COUNT(DISTINCT userId) as activeUsers,
        SUM(CASE WHEN eventType = 'ride_viewed' THEN 1 ELSE 0 END) as viewed,
        SUM(CASE WHEN eventType = 'ride_requested' THEN 1 ELSE 0 END) as requested,
        SUM(CASE WHEN eventType = 'ride_booked' THEN 1 ELSE 0 END) as booked
      FROM events
      ${filter.whereClause}
      GROUP BY date
      ORDER BY date ASC
    `)
    .all(...filter.params);

  return rows;
}

export function getRouteAnalytics(range?: string) {
  const filter = getAndTimeFilter(range);

  const rows = db
    .prepare(`
      SELECT
        origin,
        destination,
        SUM(CASE WHEN eventType = 'ride_viewed' THEN 1 ELSE 0 END) as views,
        SUM(CASE WHEN eventType = 'ride_requested' THEN 1 ELSE 0 END) as requests,
        SUM(CASE WHEN eventType = 'ride_booked' THEN 1 ELSE 0 END) as bookings
      FROM events
      WHERE origin IS NOT NULL
        AND destination IS NOT NULL
        ${filter.andClause}
      GROUP BY origin, destination
      ORDER BY views DESC
    `)
    .all(...filter.params) as Array<{
      origin: string;
      destination: string;
      views: number;
      requests: number;
      bookings: number;
    }>;

  return rows.map((row) => ({
    route: `${row.origin} → ${row.destination}`,
    views: row.views,
    requests: row.requests,
    bookings: row.bookings,
    conversion:
      row.views > 0 ? Number(((row.bookings / row.views) * 100).toFixed(2)) : 0,
  }));
}

export function getInsights(range?: string) {
  const routes = getRouteAnalytics(range);

  if (routes.length === 0) {
    return {
      range: range ?? "all",
      message: "No route data available yet.",
    };
  }

  // Identify the route with the highest demand
  const topRoute = [...routes].sort((a, b) => b.views - a.views)[0];

  // Identify the route with the weakest conversion rate
  const worstConversionRoute = [...routes].sort(
    (a, b) => a.conversion - b.conversion
  )[0];

  // Calculate early-stage drop-off for each route
  const routeDropOffs = routes.map((route) => ({
    ...route,
    dropOff: route.views - route.requests,
  }));

  const highestDropOffRoute = [...routeDropOffs].sort(
    (a, b) => b.dropOff - a.dropOff
  )[0];

  // Calculate global funnel performance
  const totalViews = routes.reduce((sum, route) => sum + route.views, 0);
  const totalRequests = routes.reduce((sum, route) => sum + route.requests, 0);
  const totalBookings = routes.reduce((sum, route) => sum + route.bookings, 0);

  const viewToRequestRate = totalViews > 0 ? totalRequests / totalViews : 0;
  const requestToBookRate =
    totalRequests > 0 ? totalBookings / totalRequests : 0;

  // Detect the main funnel bottleneck
  let stageBottleneck = "none";
  let insightType = "balanced";

  if (viewToRequestRate < 0.5) {
    stageBottleneck = "view → request";
    insightType = "top_funnel_problem";
  } else if (requestToBookRate < 0.5) {
    stageBottleneck = "request → book";
    insightType = "bottom_funnel_problem";
  }

  // Generate an actionable product recommendation
  let recommendation = "";

  if (insightType === "top_funnel_problem") {
    recommendation =
      "Users drop off after viewing rides. Improve listing quality, pricing clarity, and call-to-action visibility.";
  } else if (insightType === "bottom_funnel_problem") {
    recommendation =
      "Users request rides but fail to complete booking. Improve trust signals, simplify checkout, or reduce friction.";
  } else {
    recommendation =
      "Conversion funnel is relatively healthy. Continue monitoring route-level performance.";
  }

  // Estimate the severity of the detected issue
  let impactLevel = "low";

  if (requestToBookRate < 0.4) {
    impactLevel = "high";
  } else if (requestToBookRate < 0.6) {
    impactLevel = "medium";
  }

  // Estimate confidence based on sample size
  const totalEvents = totalViews;

  let confidence = 0;

  if (totalEvents > 300) {
    confidence = 0.9;
  } else if (totalEvents > 150) {
    confidence = 0.75;
  } else {
    confidence = 0.5;
  }

  return {
    range: range ?? "all",

    topRoute: topRoute.route,
    topRouteViews: topRoute.views,

    worstConversionRoute: worstConversionRoute.route,
    worstConversionRate: worstConversionRoute.conversion,

    highestDropOffRoute: highestDropOffRoute.route,
    highestDropOffCount: highestDropOffRoute.dropOff,

    stageBottleneck,
    insightType,

    viewToRequestRate: Number((viewToRequestRate * 100).toFixed(2)),
    requestToBookRate: Number((requestToBookRate * 100).toFixed(2)),

    impactLevel,
    confidence,

    recommendation,
  };
}

export function getAnomalies(range?: string) {
  const trend = getDailyTrend(range) as Array<{
    date: string;
    events: number;
    activeUsers: number;
    viewed: number;
    requested: number;
    booked: number;
  }>;

  if (trend.length < 3) {
    return {
      range: range ?? "all",
      anomalies: [],
      message: "Not enough trend data to detect anomalies.",
    };
  }

  const averageViewed =
    trend.reduce((sum, day) => sum + day.viewed, 0) / trend.length;

  const averageRequested =
    trend.reduce((sum, day) => sum + day.requested, 0) / trend.length;

  const averageBooked =
    trend.reduce((sum, day) => sum + day.booked, 0) / trend.length;

  const anomalies = trend.flatMap((day) => {
    const results = [];

    if (day.viewed > averageViewed * 1.5) {
      results.push({
        date: day.date,
        metric: "viewed",
        value: day.viewed,
        expected: Number(averageViewed.toFixed(2)),
        severity: "medium",
        message: "Ride views were significantly higher than usual.",
      });
    }

    if (day.requested < averageRequested * 0.5) {
      results.push({
        date: day.date,
        metric: "requested",
        value: day.requested,
        expected: Number(averageRequested.toFixed(2)),
        severity: "high",
        message: "Ride requests dropped significantly below normal levels.",
      });
    }

    if (day.booked < averageBooked * 0.5) {
      results.push({
        date: day.date,
        metric: "booked",
        value: day.booked,
        expected: Number(averageBooked.toFixed(2)),
        severity: "high",
        message: "Bookings dropped significantly below normal levels.",
      });
    }

    return results;
  });

  return {
    range: range ?? "all",
    baseline: {
      averageViewed: Number(averageViewed.toFixed(2)),
      averageRequested: Number(averageRequested.toFixed(2)),
      averageBooked: Number(averageBooked.toFixed(2)),
    },
    anomalies,
  };
}

export function getAnomalyInsights(range?: string) {
  const anomalyData = getAnomalies(range) as {
    range: string;
    anomalies: Array<{
      date: string;
      metric: string;
      value: number;
      expected: number;
      severity: "low" | "medium" | "high";
      message: string;
    }>;
  };

  const anomalies = anomalyData.anomalies;

  if (anomalies.length === 0) {
    return {
      range: range ?? "all",
      hasAnomaly: false,
      message: "No significant anomalies detected.",
    };
  }

  // Group anomalies by metric to support UI summarization
  const groupedAnomalies: Record<string, typeof anomalies> = {};

  for (const anomaly of anomalies) {
    if (!groupedAnomalies[anomaly.metric]) {
      groupedAnomalies[anomaly.metric] = [];
    }

    groupedAnomalies[anomaly.metric].push(anomaly);
  }

  // Rank severities so the most serious issue can be highlighted
  const severityScore = {
    high: 3,
    medium: 2,
    low: 1,
  };

  let topAnomaly = anomalies[0];

  for (const anomaly of anomalies) {
    if (severityScore[anomaly.severity] > severityScore[topAnomaly.severity]) {
      topAnomaly = anomaly;
    }
  }

  // Translate raw anomaly output into a product-level insight
  let insightType = "normal";
  let recommendation = "";

  if (topAnomaly.metric === "booked") {
    insightType = "conversion_drop";
    recommendation =
      "Booking conversion is unstable. Investigate checkout UX, pricing clarity, or trust signals.";
  } else if (topAnomaly.metric === "requested") {
    insightType = "mid_funnel_issue";
    recommendation =
      "Users are not progressing from viewing to requesting. Improve CTA visibility and ride attractiveness.";
  } else if (topAnomaly.metric === "viewed") {
    insightType = "traffic_issue";
    recommendation =
      "Traffic is fluctuating. Check marketing channels or homepage engagement.";
  }

  return {
    range: range ?? "all",
    hasAnomaly: true,
    summary: `Detected ${anomalies.length} anomalies. Most critical issue on ${topAnomaly.date}.`,
    topIssue: {
      metric: topAnomaly.metric,
      date: topAnomaly.date,
      severity: topAnomaly.severity,
      value: topAnomaly.value,
      expected: topAnomaly.expected,
      message: topAnomaly.message,
    },
    groupedAnomalies,
    insightType,
    recommendation,
  };
}

export function getUserSegments(range?: string) {
  const filter = getTimeFilter(range);

  const userRows = db
    .prepare(`
      SELECT
        userId,
        COUNT(*) as eventCount,
        SUM(CASE WHEN eventType = 'ride_viewed' THEN 1 ELSE 0 END) as viewed,
        SUM(CASE WHEN eventType = 'ride_requested' THEN 1 ELSE 0 END) as requested,
        SUM(CASE WHEN eventType = 'ride_booked' THEN 1 ELSE 0 END) as booked
      FROM events
      ${filter.whereClause}
      GROUP BY userId
    `)
    .all(...filter.params) as Array<{
      userId: string;
      eventCount: number;
      viewed: number;
      requested: number;
      booked: number;
    }>;

  const segments = {
    newUsers: {
      count: 0,
      viewed: 0,
      requested: 0,
      booked: 0,
    },
    activeUsers: {
      count: 0,
      viewed: 0,
      requested: 0,
      booked: 0,
    },
    powerUsers: {
      count: 0,
      viewed: 0,
      requested: 0,
      booked: 0,
    },
  };

  for (const user of userRows) {
    let segment: keyof typeof segments = "newUsers";

    if (user.eventCount === 1) {
      segment = "newUsers";
    } else if (user.eventCount <= 10) {
      segment = "activeUsers";
    } else {
      segment = "powerUsers";
    }

    segments[segment].count += 1;
    segments[segment].viewed += user.viewed;
    segments[segment].requested += user.requested;
    segments[segment].booked += user.booked;
  }

  function addRates(segment: {
    count: number;
    viewed: number;
    requested: number;
    booked: number;
  }) {
    const viewToRequest =
      segment.viewed > 0 ? (segment.requested / segment.viewed) * 100 : 0;

    const viewToBook =
      segment.viewed > 0 ? (segment.booked / segment.viewed) * 100 : 0;

    return {
      ...segment,
      viewToRequestRate: Number(viewToRequest.toFixed(2)),
      conversionRate: Number(viewToBook.toFixed(2)),
    };
  }

  return {
    range: range ?? "all",
    segments: {
      newUsers: addRates(segments.newUsers),
      activeUsers: addRates(segments.activeUsers),
      powerUsers: addRates(segments.powerUsers),
    },
  };
}

export default db;