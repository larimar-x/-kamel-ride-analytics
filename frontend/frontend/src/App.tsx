import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  AreaChart,
  Area,
} from "recharts";

type Insights = {
  topRoute?: string;
  topRouteViews?: number;
  worstConversionRoute?: string;
  worstConversionRate?: number;
  highestDropOffRoute?: string;
  highestDropOffCount?: number;
  stageBottleneck?: string;
  insightType?: string;
  viewToRequestRate?: number;
  requestToBookRate?: number;
  impactLevel?: string;
  confidence?: number;
  recommendation?: string;
};

type AnomalyInsight = {
  hasAnomaly: boolean;
  summary?: string;
  insightType?: string;
  recommendation?: string;
  topIssue?: {
    metric: string;
    date: string;
    severity: string;
    value: number;
    expected: number;
    message: string;
  };
};

type UserSegments = {
  range: string;
  segments: {
    newUsers: SegmentData;
    activeUsers: SegmentData;
    powerUsers: SegmentData;
  };
};

type SegmentData = {
  count: number;
  viewed: number;
  requested: number;
  booked: number;
  viewToRequestRate: number;
  conversionRate: number;
};

// Kamel Ride Color Palette
const COLORS = {
  primary: "#D97706",      // Warm orange
  primaryDark: "#B45309",  // Darker orange
  secondary: "#10B981",    // Success green
  background: "#F9F9F9",   // Light background
  surface: "#FFFFFF",      // White surface
  border: "#E5E7EB",       // Light border
  textDark: "#1F2937",     // Dark text
  textLight: "#6B7280",    // Light text
  overlay: "#F3F4F6",      // Overlay background
};

function App() {
  const [summary, setSummary] = useState<any>(null);
  const [funnel, setFunnel] = useState<any>(null);
  const [trend, setTrend] = useState<any[]>([]);
  const [routes, setRoutes] = useState<any[]>([]);
  const [insights, setInsights] = useState<Insights | null>(null);
  const [anomalyInsight, setAnomalyInsight] = useState<AnomalyInsight | null>(
    null
  );
  const [userSegments, setUserSegments] = useState<UserSegments | null>(null);

  const selectedRange = "7d";

  // Fetch all dashboard data
  useEffect(() => {
    fetch(`http://localhost:3000/analytics/summary?range=${selectedRange}`)
      .then((res) => res.json())
      .then(setSummary);

    fetch(`http://localhost:3000/analytics/funnel?range=${selectedRange}`)
      .then((res) => res.json())
      .then(setFunnel);

    fetch(`http://localhost:3000/analytics/trend?range=${selectedRange}`)
      .then((res) => res.json())
      .then(setTrend);

    fetch(`http://localhost:3000/analytics/routes?range=${selectedRange}`)
      .then((res) => res.json())
      .then(setRoutes);

    fetch(`http://localhost:3000/analytics/insights?range=${selectedRange}`)
      .then((res) => res.json())
      .then(setInsights);

    fetch(
      `http://localhost:3000/analytics/anomaly-insights?range=${selectedRange}`
    )
      .then((res) => res.json())
      .then(setAnomalyInsight);

    fetch(`http://localhost:3000/analytics/user-segments?range=${selectedRange}`)
      .then((res) => res.json())
      .then(setUserSegments);
  }, []);

  if (!summary || !funnel || !insights || !anomalyInsight || !userSegments) {
    return <div>Loading...</div>;
  }

  const viewToRequest =
    funnel.viewed > 0 ? (funnel.requested / funnel.viewed) * 100 : 0;

  const requestToBook =
    funnel.requested > 0 ? (funnel.booked / funnel.requested) * 100 : 0;

  const overallConversion =
    funnel.viewed > 0 ? (funnel.booked / funnel.viewed) * 100 : 0;

  const dropViewToRequest = funnel.viewed - funnel.requested;
  const dropRequestToBook = funnel.requested - funnel.booked;

  return (
    <div style={pageStyle}>
      <div style={headerStyle}>
        <div>
          <h1 style={{ marginBottom: 5, color: COLORS.textDark }}>Kamel Ride Analytics</h1>
          <p style={{ color: COLORS.textLight, marginTop: 0 }}>
            Real-time analytics dashboard for ride-sharing marketplace
          </p>
        </div>
        <button style={refreshButton} onClick={() => window.location.reload()}>
          Refresh Dashboard
        </button>
      </div>

      <div style={kpiGridStyle}>
        <MetricCard
          title="Total Events"
          value={summary.totalEvents}
          subtitle={`Last ${summary.range ?? selectedRange}`}
        />
        <MetricCard
          title="Active Users"
          value={summary.activeUsers}
          subtitle="Unique users"
        />
        <MetricCard
          title="Conversion Rate"
          value={`${overallConversion.toFixed(1)}%`}
          subtitle="Viewed to Booked"
        />
        <MetricCard
          title="Top Route"
          value={insights.topRoute ?? "—"}
          subtitle={`${insights.topRouteViews ?? 0} views`}
        />
      </div>

      <div style={mainGridStyle}>
        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>Conversion Funnel</h2>
          <div style={funnelVisualizationStyle}>
            <FunnelVisualization 
              viewed={funnel.viewed}
              requested={funnel.requested}
              booked={funnel.booked}
            />
          </div>
          <div style={conversionMetricsStyle}>
            <div style={metricRowStyle}>
              <span style={labelStyle}>View to Request:</span>
              <span style={valueStyle}>{viewToRequest.toFixed(1)}%</span>
            </div>
            <div style={metricRowStyle}>
              <span style={labelStyle}>Request to Book:</span>
              <span style={valueStyle}>{requestToBook.toFixed(1)}%</span>
            </div>
            <div style={metricRowStyle}>
              <span style={labelStyle}>Overall:</span>
              <span style={valueStyle}>{overallConversion.toFixed(1)}%</span>
            </div>
          </div>
        </section>

        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>Daily Trend</h2>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="colorViewed" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.primary} stopOpacity={0.8}/>
                  <stop offset="95%" stopColor={COLORS.primary} stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
              <XAxis dataKey="date" stroke={COLORS.textLight} />
              <YAxis stroke={COLORS.textLight} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: COLORS.surface, 
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 8
                }}
              />
              <Legend />
              <Area type="monotone" dataKey="viewed" stroke={COLORS.primary} fillOpacity={1} fill="url(#colorViewed)" />
              <Line type="monotone" dataKey="requested" stroke={COLORS.primaryDark} strokeWidth={2} />
              <Line type="monotone" dataKey="booked" stroke={COLORS.secondary} strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </section>

        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>Event Distribution</h2>
          <ResponsiveContainer width="100%" height={280}>
            <PieChart>
              <Pie
                data={summary.eventsByType}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={renderCustomLabel}
                outerRadius={80}
                fill="#8884d8"
                dataKey="count"
                nameKey="eventType"
              >
                {summary.eventsByType?.map((_entry: any, index: number) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value: any) => `${value} events`} />
            </PieChart>
          </ResponsiveContainer>
        </section>

        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>Performance Insights</h2>
          <div style={insightCardsStyle}>
            <InsightCard
              label="Bottleneck Stage"
              value={insights.stageBottleneck ?? "Normal"}
              status={getBottleneckStatus(insights.stageBottleneck)}
            />
            <InsightCard
              label="Insight Type"
              value={insights.insightType ?? "Standard"}
              status="neutral"
            />
            <InsightCard
              label="Impact Level"
              value={insights.impactLevel ?? "Low"}
              status={getImpactStatus(insights.impactLevel)}
            />
            <InsightCard
              label="Confidence"
              value={`${insights.confidence ? (insights.confidence * 100).toFixed(0) : 0}%`}
              status="neutral"
            />
          </div>
          {insights.recommendation && (
            <div style={recommendationStyle}>
              <p style={{ margin: 0, color: COLORS.textDark, lineHeight: "1.6" }}>
                <strong>Recommendation:</strong> {insights.recommendation}
              </p>
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>Anomaly Detection</h2>
          {anomalyInsight.hasAnomaly ? (
            <div style={anomalyAlertStyle}>
              <div style={anomalyHeaderStyle}>
                <span style={anomalyTitleStyle}>Alert Detected</span>
              </div>
              <p style={{ color: COLORS.textDark, margin: "12px 0" }}>
                {anomalyInsight.summary}
              </p>
              {anomalyInsight.topIssue && (
                <div style={issueDetailsStyle}>
                  <div style={issueRowStyle}>
                    <span style={labelStyle}>Metric:</span>
                    <span style={valueStyle}>{anomalyInsight.topIssue.metric}</span>
                  </div>
                  <div style={issueRowStyle}>
                    <span style={labelStyle}>Severity:</span>
                    <span style={{ ...valueStyle, color: getSeverityColor(anomalyInsight.topIssue.severity) }}>
                      {anomalyInsight.topIssue.severity.toUpperCase()}
                    </span>
                  </div>
                  <div style={issueRowStyle}>
                    <span style={labelStyle}>Expected vs Actual:</span>
                    <span style={valueStyle}>{anomalyInsight.topIssue.expected} → {anomalyInsight.topIssue.value}</span>
                  </div>
                </div>
              )}
              {anomalyInsight.recommendation && (
                <div style={recommendationStyle}>
                  <p style={{ margin: 0, color: COLORS.textDark }}>
                    <strong>Action:</strong> {anomalyInsight.recommendation}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div style={normalStatusStyle}>
              <p style={{ margin: 0, color: COLORS.secondary, fontWeight: 500 }}>
                No anomalies detected - system operating normally
              </p>
            </div>
          )}
        </section>

        <section style={panelStyle}>
          <h2 style={sectionTitleStyle}>User Segments Performance</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={[
              { segment: "New", ...userSegments.segments.newUsers },
              { segment: "Active", ...userSegments.segments.activeUsers },
              { segment: "Power", ...userSegments.segments.powerUsers },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
              <XAxis dataKey="segment" stroke={COLORS.textLight} />
              <YAxis stroke={COLORS.textLight} />
              <Tooltip
                contentStyle={{ 
                  backgroundColor: COLORS.surface, 
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 8
                }}
              />
              <Legend />
              <Bar dataKey="count" fill={COLORS.primary} name="Users" />
              <Bar dataKey="conversionRate" fill={COLORS.secondary} name="Conversion %" />
            </BarChart>
          </ResponsiveContainer>
        </section>

        <section style={{ ...panelStyle, gridColumn: "1 / -1" }}>
          <h2 style={sectionTitleStyle}>Route Performance Leaderboard</h2>
          <div style={tableContainerStyle}>
            <table style={tableStyle}>
              <thead>
                <tr style={tableHeaderStyle}>
                  <th style={thStyle}>Route</th>
                  <th style={thStyle}>Views</th>
                  <th style={thStyle}>Requests</th>
                  <th style={thStyle}>Bookings</th>
                  <th style={thStyle}>Conversion Rate</th>
                </tr>
              </thead>
              <tbody>
                {routes.map((route, index) => (
                  <tr key={route.route} style={index % 2 === 0 ? {} : { backgroundColor: COLORS.overlay }}>
                    <td style={tdStyle}>{route.route}</td>
                    <td style={tdStyle}><strong>{route.views}</strong></td>
                    <td style={tdStyle}>{route.requests}</td>
                    <td style={tdStyle}>{route.bookings}</td>
                    <td style={tdStyle}>
                      <span style={conversionBadgeStyle(route.conversion)}>
                        {route.conversion.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section style={{ ...panelStyle, gridColumn: "1 / -1" }}>
          <h2 style={sectionTitleStyle}>Drop-off Analysis</h2>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={[
              { stage: "View → Request", value: dropViewToRequest, label: `${dropViewToRequest} users` },
              { stage: "Request → Book", value: dropRequestToBook, label: `${dropRequestToBook} users` },
            ]}>
              <CartesianGrid strokeDasharray="3 3" stroke={COLORS.border} />
              <XAxis dataKey="stage" stroke={COLORS.textLight} />
              <YAxis stroke={COLORS.textLight} />
              <Tooltip
                contentStyle={{ 
                  backgroundColor: COLORS.surface, 
                  border: `1px solid ${COLORS.border}`,
                  borderRadius: 8
                }}
              />
              <Bar dataKey="value" fill={COLORS.primaryDark} name="Users Lost" />
            </BarChart>
          </ResponsiveContainer>
        </section>
      </div>
    </div>
  );
}

function MetricCard({
  title,
  value,
  subtitle,
}: {
  title: string;
  value: string | number;
  subtitle: string;
}) {
  return (
    <div style={cardStyle}>
      <div>
        <p style={{ margin: "0 0 8px 0", fontSize: 12, color: COLORS.textLight, textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>
          {title}
        </p>
        <p style={{ fontSize: 28, fontWeight: 700, margin: "4px 0", color: COLORS.textDark }}>
          {value}
        </p>
        <p style={{ color: COLORS.textLight, margin: 0, fontSize: 13 }}>{subtitle}</p>
      </div>
    </div>
  );
}

function FunnelVisualization({ viewed, requested, booked }: { viewed: number; requested: number; booked: number }) {
  const requestRate = viewed > 0 ? (requested / viewed) * 100 : 0;
  const bookRate = requested > 0 ? (booked / requested) * 100 : 0;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={funnelBarStyle}>
        <div style={{ ...funnelBarLabelStyle }}>Viewed</div>
        <div style={{ ...funnelSegmentStyle, width: "100%", backgroundColor: COLORS.primary }}>
          <span style={funnelValueStyle}>{viewed}</span>
        </div>
      </div>
      <div style={funnelBarStyle}>
        <div style={{ ...funnelBarLabelStyle }}>Requested</div>
        <div style={{ ...funnelSegmentStyle, width: `${requestRate}%`, backgroundColor: COLORS.primaryDark }}>
          <span style={funnelValueStyle}>{requested}</span>
        </div>
      </div>
      <div style={funnelBarStyle}>
        <div style={{ ...funnelBarLabelStyle }}>Booked</div>
        <div style={{ ...funnelSegmentStyle, width: `${bookRate}%`, backgroundColor: COLORS.secondary }}>
          <span style={funnelValueStyle}>{booked}</span>
        </div>
      </div>
    </div>
  );
}

function InsightCard({ label, value, status }: { label: string; value: string; status: "good" | "warning" | "danger" | "neutral" }) {
  const statusColors = {
    good: { bg: "#ECFDF5", border: "#DCFCE7", text: "#15803D" },
    warning: { bg: "#FFFBEB", border: "#FEF3C7", text: "#B45309" },
    danger: { bg: "#FEF2F2", border: "#FECACA", text: "#991B1B" },
    neutral: { bg: COLORS.overlay, border: COLORS.border, text: COLORS.textDark },
  };

  const colors = statusColors[status];

  return (
    <div style={{ ...insightItemStyle, backgroundColor: colors.bg, borderColor: colors.border }}>
      <p style={{ margin: "0 0 8px 0", fontSize: 12, color: COLORS.textLight, textTransform: "uppercase", letterSpacing: "0.5px", fontWeight: 600 }}>
        {label}
      </p>
      <p style={{ margin: 0, fontSize: 18, fontWeight: 700, color: colors.text }}>
        {value}
      </p>
    </div>
  );
}

const renderCustomLabel = ({ name, value }: any) => {
  // Format event type names (remove "ride_" prefix and capitalize)
  const formattedName = name
    ?.replace("ride_", "")
    ?.split("_")
    .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ") || name;
  return `${formattedName}: ${value}`;
};

const CHART_COLORS = [
  COLORS.primary,
  COLORS.primaryDark,
  COLORS.secondary,
  "#EC4899",
  "#06B6D4",
];

const getBottleneckStatus = (stage?: string): "good" | "warning" | "danger" | "neutral" => {
  if (!stage) return "neutral";
  if (stage.includes("request")) return "warning";
  if (stage.includes("book")) return "danger";
  return "good";
};

const getImpactStatus = (impact?: string): "good" | "warning" | "danger" | "neutral" => {
  if (!impact) return "neutral";
  if (impact.toLowerCase().includes("high")) return "danger";
  if (impact.toLowerCase().includes("medium")) return "warning";
  return "good";
};

const getSeverityColor = (severity: string): string => {
  const sev = severity.toLowerCase();
  if (sev.includes("critical") || sev.includes("high")) return "#DC2626";
  if (sev.includes("medium")) return "#B45309";
  return "#15803D";
};

const pageStyle = {
  padding: 32,
  color: COLORS.textDark,
  background: COLORS.background,
  minHeight: "100vh",
  fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', sans-serif",
};

const headerStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "flex-start",
  marginBottom: 32,
};

const refreshButton = {
  background: COLORS.primary,
  color: "white",
  border: "none",
  borderRadius: 10,
  padding: "12px 24px",
  cursor: "pointer",
  fontSize: 14,
  fontWeight: 600,
  transition: "background-color 0.2s",
} as React.CSSProperties;

const kpiGridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
  gap: 16,
  marginBottom: 32,
};

const mainGridStyle = {
  display: "grid",
  gridTemplateColumns: "1fr 1fr",
  gap: 24,
} as React.CSSProperties;

const panelStyle = {
  background: COLORS.surface,
  borderRadius: 12,
  padding: 24,
  border: `1px solid ${COLORS.border}`,
  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
};

const cardStyle = {
  background: COLORS.surface,
  borderRadius: 12,
  padding: 20,
  border: `1px solid ${COLORS.border}`,
  boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
};

const sectionTitleStyle = {
  margin: "0 0 20px 0",
  fontSize: 18,
  fontWeight: 700,
  color: COLORS.textDark,
};

const funnelVisualizationStyle = {
  marginBottom: 20,
};

const funnelBarStyle = {
  marginBottom: 16,
};

const funnelBarLabelStyle = {
  fontSize: 12,
  fontWeight: 600,
  color: COLORS.textLight,
  textTransform: "uppercase" as const,
  marginBottom: 8,
  letterSpacing: "0.5px",
};

const funnelSegmentStyle = {
  padding: 12,
  borderRadius: 8,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  transition: "width 0.3s ease",
  minWidth: "80px",
};

const funnelValueStyle = {
  color: "white",
  fontWeight: 700,
  fontSize: 16,
};

const conversionMetricsStyle = {
  display: "grid",
  gridTemplateColumns: "1fr",
  gap: 12,
  paddingTop: 12,
  borderTop: `1px solid ${COLORS.border}`,
};

const metricRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const labelStyle = {
  fontSize: 13,
  color: COLORS.textLight,
  fontWeight: 500,
};

const valueStyle = {
  fontSize: 16,
  fontWeight: 700,
  color: COLORS.primary,
};

const insightCardsStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
  gap: 12,
  marginBottom: 16,
};

const insightItemStyle = {
  padding: 16,
  borderRadius: 10,
  border: `1px solid`,
  backgroundColor: COLORS.overlay,
};

const recommendationStyle = {
  marginTop: 16,
  padding: 12,
  backgroundColor: COLORS.overlay,
  borderRadius: 8,
  borderLeft: `4px solid ${COLORS.primary}`,
};

const anomalyAlertStyle = {
  padding: 16,
  backgroundColor: "#FEF2F2",
  borderRadius: 10,
  border: `1px solid #FECACA`,
};

const anomalyHeaderStyle = {
  display: "flex",
  alignItems: "center",
  gap: 8,
  marginBottom: 8,
};

const anomalyTitleStyle = {
  fontWeight: 700,
  color: "#991B1B",
  fontSize: 14,
};

const issueDetailsStyle = {
  marginTop: 12,
  paddingTop: 12,
  borderTop: `1px solid #FECACA`,
  display: "grid",
  gap: 8,
};

const issueRowStyle = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  fontSize: 13,
};

const normalStatusStyle = {
  padding: 16,
  backgroundColor: "#ECFDF5",
  borderRadius: 10,
  border: `1px solid #DCFCE7`,
};

const tableContainerStyle = {
  overflowX: "auto" as const,
};

const tableStyle = {
  width: "100%",
  borderCollapse: "collapse" as const,
  fontSize: 14,
};

const tableHeaderStyle = {
  borderBottom: `2px solid ${COLORS.border}`,
};

const thStyle = {
  textAlign: "left" as const,
  padding: "12px 16px",
  fontWeight: 700,
  color: COLORS.textDark,
  fontSize: 12,
  textTransform: "uppercase" as const,
  letterSpacing: "0.5px",
};

const tdStyle = {
  padding: "14px 16px",
  borderBottom: `1px solid ${COLORS.border}`,
  color: COLORS.textDark,
};

const conversionBadgeStyle = (conversion: number) => ({
  display: "inline-block",
  padding: "6px 12px",
  borderRadius: 6,
  fontSize: 13,
  fontWeight: 600,
  backgroundColor: conversion > 10 ? "#ECFDF5" : conversion > 5 ? "#FFFBEB" : "#FEF2F2",
  color: conversion > 10 ? "#15803D" : conversion > 5 ? "#B45309" : "#991B1B",
});

export default App;