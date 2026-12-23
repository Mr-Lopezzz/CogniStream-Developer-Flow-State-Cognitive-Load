import { useEffect, useMemo, useState } from "react";
import {
  Card,
  Metric,
  Text,
  Title,
  Badge,
  BarChart,
  DonutChart,
} from "@tremor/react";

const API_URL = "http://127.0.0.1:8000";

function App() {
  const [developers, setDevelopers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedDeveloper, setSelectedDeveloper] = useState("");
  const [comparisonDeveloper, setComparisonDeveloper] = useState("");

  useEffect(() => {
    async function fetchDevelopers() {
      try {
        const response = await fetch(`${API_URL}/api/developers`);

        if (!response.ok) {
          throw new Error("Unable to load developer analytics.");
        }

        const data = await response.json();
        const records = data.developers || [];

        setDevelopers(records);
        setSelectedDeveloper(records[0]?.developer_id || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDevelopers();
  }, []);

  const selectedDeveloperData = developers.find(
    (dev) => dev.developer_id === selectedDeveloper
  );

  const comparisonDeveloperData = developers.find(
    (dev) => dev.developer_id === comparisonDeveloper
  );

  // Team KPI calculations
  const totalEvents = developers.reduce(
    (sum, dev) => sum + Number(dev.total_events || 0),
    0
  );

  const totalCodingMinutes = developers.reduce(
    (sum, dev) => sum + Number(dev.coding_minutes || 0),
    0
  );

  const totalFlowBlocks = developers.reduce(
    (sum, dev) => sum + Number(dev.potential_flow_blocks || 0),
    0
  );

  const averageLoad = developers.length
    ? (
        developers.reduce(
          (sum, dev) =>
            sum + Number(dev.cognitive_load_indicator || 0),
          0
        ) / developers.length
      ).toFixed(1)
    : "0.0";

  // Context switching chart
  const contextData = developers.map((dev) => ({
    developer: dev.developer_id,
    "Context Switches": Number(dev.context_switches || 0),
  }));

  // Cognitive load distribution
  const loadData = ["High", "Moderate", "Low"]
    .map((category) => ({
      category,
      count: developers.filter(
        (dev) => dev.load_category === category
      ).length,
    }))
    .filter((item) => item.count > 0);

  // Developer ranking
  const rankedDevelopers = [...developers].sort(
    (a, b) =>
      Number(b.coding_minutes || 0) -
      Number(a.coding_minutes || 0)
  );

  // Individual activity breakdown
  const developerActivityData = selectedDeveloperData
    ? [
        {
          activity: "Coding",
          count: Number(selectedDeveloperData.coding_events || 0),
        },
        {
          activity: "Slack",
          count: Number(selectedDeveloperData.slack_messages || 0),
        },
        {
          activity: "Meetings",
          count: Number(selectedDeveloperData.meeting_events || 0),
        },
        {
          activity: "Commits",
          count: Number(selectedDeveloperData.commits || 0),
        },
        {
          activity: "Code Reviews",
          count: Number(selectedDeveloperData.code_reviews || 0),
        },
        {
          activity: "CI Alerts",
          count: Number(selectedDeveloperData.ci_alerts || 0),
        },
        {
          activity: "Breaks",
          count: Number(selectedDeveloperData.break_events || 0),
        },
      ]
    : [];

  // Individual insights
  const developerInsights = selectedDeveloperData
    ? [
        {
          title: "Coding Activity",
          message:
            selectedDeveloperData.coding_minutes >= 900
              ? "High recorded coding activity. Review workload balance and sustainability."
              : "Recorded coding activity is below the 900-minute reference threshold. Review task allocation and available focus time.",
          type:
            selectedDeveloperData.coding_minutes >= 900
              ? "positive"
              : "info",
        },
        {
          title: "Context Switching",
          message:
            selectedDeveloperData.context_switches >= 90
              ? "Frequent activity transitions detected. Consider reducing interruptions and batching communication."
              : "Recorded context switching is below the 90-transition reference threshold.",
          type:
            selectedDeveloperData.context_switches >= 90
              ? "warning"
              : "positive",
        },
        {
          title: "Potential Flow Blocks",
          message:
            selectedDeveloperData.potential_flow_blocks > 0
              ? `${selectedDeveloperData.potential_flow_blocks} potential flow blocks detected using the current activity rules.`
              : "No potential flow blocks detected using the current 90-minute rule.",
          type:
            selectedDeveloperData.potential_flow_blocks > 0
              ? "positive"
              : "info",
        },
        {
          title: "Cognitive Load Indicator",
          message:
            selectedDeveloperData.cognitive_load_indicator >= 70
              ? "High activity-based load indicator. Review interruptions and workload distribution."
              : selectedDeveloperData.cognitive_load_indicator >= 40
              ? "Moderate activity-based load indicator. Continue monitoring activity patterns."
              : "Low activity-based load indicator in this dataset.",
          type:
            selectedDeveloperData.cognitive_load_indicator >= 70
              ? "warning"
              : "positive",
        },
      ]
    : [];

  // Comparison chart: each metric normalized independently
  const comparisonMetrics = [
    {
      metric: "Coding Minutes",
      first: Number(selectedDeveloperData?.coding_minutes || 0),
      second: Number(comparisonDeveloperData?.coding_minutes || 0),
    },
    {
      metric: "Context Switches",
      first: Number(selectedDeveloperData?.context_switches || 0),
      second: Number(comparisonDeveloperData?.context_switches || 0),
    },
    {
      metric: "Flow Blocks",
      first: Number(selectedDeveloperData?.potential_flow_blocks || 0),
      second: Number(comparisonDeveloperData?.potential_flow_blocks || 0),
    },
    {
      metric: "Cognitive Load",
      first: Number(selectedDeveloperData?.cognitive_load_indicator || 0),
      second: Number(comparisonDeveloperData?.cognitive_load_indicator || 0),
    },
  ];

  const comparisonChartData =
    selectedDeveloperData && comparisonDeveloperData
      ? comparisonMetrics.map((item) => {
          const maximum = Math.max(item.first, item.second);

          return {
            metric: item.metric,
            [selectedDeveloper]: maximum
              ? Number(((item.first / maximum) * 100).toFixed(1))
              : 0,
            [comparisonDeveloper]: maximum
              ? Number(((item.second / maximum) * 100).toFixed(1))
              : 0,
          };
        })
      : [];

  // CSV export helper
  const downloadCSV = (rows, filename) => {
    if (!rows.length) return;

    const headers = Object.keys(rows[0]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        headers
          .map((header) => {
            const value = row[header] ?? "";
            return `"${String(value).replace(/"/g, '""')}"`;
          })
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  const exportCSV = () => {
    downloadCSV(
      developers,
      "CogniStream_Developer_Analytics.csv"
    );
  };

  const exportDeveloperCSV = () => {
    if (!selectedDeveloperData) return;

    downloadCSV(
      [selectedDeveloperData],
      `CogniStream_${selectedDeveloper}_Report.csv`
    );
  };

  // Loading screen
  if (loading) {
    return (
      <main className="min-h-screen bg-[#090e1a] p-10 text-white">
        <h1 className="text-2xl font-bold">CogniStream</h1>
        <p className="mt-4 text-slate-400">
          Loading developer analytics...
        </p>
      </main>
    );
  }

  // API error screen
  if (error) {
    return (
      <main className="min-h-screen bg-[#090e1a] p-10 text-white">
        <h1 className="text-2xl font-bold">
          CogniStream API Connection Error
        </h1>
        <p className="mt-4 text-red-400">{error}</p>
        <p className="mt-2 text-slate-400">
          Check that your FastAPI backend is running at port 8000.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090e1a] p-5 text-slate-100 md:p-8">
  
{/* HEADER */}
<header className="mb-10 flex flex-col gap-6 border-b border-slate-800 pb-7 sm:flex-row sm:items-center sm:justify-between">

  {/* BRANDING */}
  <div className="min-w-0">
    <p className="text-xs font-bold uppercase tracking-[0.25em] text-cyan-400">
      Developer Intelligence Platform
    </p>

    <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
      CogniStream
    </h1>

    <p className="mt-2 text-sm text-slate-400">
      Flow-State & Cognitive Load Analytics
    </p>
  </div>

  {/* HEADER ACTIONS */}
  <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">

    <div className="flex justify-center sm:justify-start">
      <Badge color="emerald" size="lg">
        API Connected · {developers.length} Developers
      </Badge>
    </div>

    <button
      onClick={exportCSV}
      className="w-full rounded-lg border border-blue-500/40 bg-blue-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-blue-950/30 transition duration-200 hover:-translate-y-0.5 hover:bg-blue-500 sm:w-auto"
    >
      Download CSV Report
    </button>

  </div>
</header>

      {/* PROJECT OVERVIEW */}
      <section className="mb-8 rounded-xl border border-slate-700/70 bg-slate-900/90 p-5 shadow-lg">
        <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
          Project Overview
        </p>

        <h2 className="mt-2 text-lg font-semibold text-white">
          Understanding developer work patterns
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-slate-300">
          CogniStream analyses simulated developer activity to highlight
          coding patterns, potential focus periods, activity transitions,
          and an experimental cognitive-load indicator.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {[
            {
              number: "01",
              title: "Activity Data",
              description:
                "Examines coding, commits, Slack messages, meetings, code reviews, CI alerts, and breaks.",
            },
            {
              number: "02",
              title: "Pattern Analysis",
              description:
                "Calculates activity metrics, context transitions, potential flow blocks, and relative load indicators.",
            },
            {
              number: "03",
              title: "Dashboard Insights",
              description:
                "Presents team summaries, developer comparisons, visual breakdowns, and downloadable analytics.",
            },
          ].map((item) => (
            <div
              key={item.number}
              className="rounded-lg border border-slate-700/50 bg-slate-800/70 p-4"
            >
              <p className="text-sm font-bold text-cyan-400">
                {item.number}. {item.title}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <p className="mt-4 text-xs leading-relaxed text-slate-500">
          The current dataset is simulated. Flow blocks and cognitive-load
          values are analytical proxies, not direct or validated measurements
          of a person's mental state or productivity.
        </p>
      </section>


      
      {/* ANIMATED WORKFLOW */}
      <section className="workflow-section mb-8 overflow-hidden rounded-xl border border-slate-700/70 bg-gradient-to-br from-slate-900 via-slate-900 to-blue-950/40 p-6 shadow-lg">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
            Inside CogniStream
          </p>
          <h2 className="mt-2 text-xl font-bold text-white">
            How CogniStream Works
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            From developer activity to meaningful analytical insights.
          </p>
        </div>

        <div className="workflow-grid grid grid-cols-1 items-center gap-5 md:grid-cols-3">

          {/* STEP 1 */}
          <div className="workflow-card process-card animate-fade-in-up group rounded-xl border border-blue-500/30 bg-slate-800/70 p-6 text-center">
            <div className="workflow-icon animate-float mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-blue-500/15 text-3xl">
              💻
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-blue-400">
              Step 01
            </p>
            <h3 className="mt-2 text-lg font-bold text-white">
              Activity Data
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Captures coding, commits, meetings, messages and developer events.
            </p>
            <div className="mt-4 flex justify-center gap-1">
              <span className="h-1.5 w-5 rounded-full bg-blue-400 animate-pulse animate-pulse-glow" />
              <span className="h-1.5 w-5 rounded-full bg-blue-400 animate-pulse animate-pulse-glow [animation-delay:200ms]" />
              <span className="h-1.5 w-5 rounded-full bg-blue-400 animate-pulse animate-pulse-glow [animation-delay:400ms]" />
            </div>
          </div>

          {/* STEP 2 */}
          <div className="workflow-card process-card animate-fade-in-up group rounded-xl border border-cyan-500/30 bg-slate-800/70 p-6 text-center">
            <div className="workflow-icon animate-float mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-cyan-500/15 text-3xl">
              🧠
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-cyan-400">
              Step 02
            </p>
            <h3 className="mt-2 text-lg font-bold text-white">
              Pattern Analysis
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Analyses activity transitions, potential flow periods and load indicators.
            </p>
            <div className="mt-4 flex justify-center">
              <span className="h-2 w-2 animate-ping animate-pulse-glow rounded-full bg-cyan-400" />
            </div>
          </div>

          {/* STEP 3 */}
          <div className="workflow-card process-card animate-fade-in-up group rounded-xl border border-violet-500/30 bg-slate-800/70 p-6 text-center">
            <div className="workflow-icon animate-float mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-violet-500/15 text-3xl">
              📊
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-violet-400">
              Step 03
            </p>
            <h3 className="mt-2 text-lg font-bold text-white">
              Dashboard Insights
            </h3>
            <p className="mt-2 text-sm text-slate-400">
              Displays team performance, comparisons and analytical reports.
            </p>
            <div className="mt-4 flex justify-center gap-1 items-end">
              <span className="h-3 w-2 rounded-sm bg-violet-400 animate-pulse animate-pulse-glow" />
              <span className="h-5 w-2 rounded-sm bg-violet-400 animate-pulse animate-pulse-glow [animation-delay:200ms]" />
              <span className="h-7 w-2 rounded-sm bg-violet-400 animate-pulse animate-pulse-glow [animation-delay:400ms]" />
              <span className="h-4 w-2 rounded-sm bg-violet-400 animate-pulse animate-pulse-glow [animation-delay:600ms]" />
            </div>
          </div>

        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          DATA COLLECTION <span className="text-cyan-400">→</span>
          PATTERN DETECTION <span className="text-cyan-400">→</span>
          ANALYTICAL INSIGHTS
        </p>
      </section>

      {/* TEAM KPI CARDS */}
      <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            title: "Total Activity Events",
            value: totalEvents,
            detail: "Across all developers",
            label: "ACT",
            color: "border-blue-500",
            badge: "blue",
          },
          {
            title: "Total Coding Time",
            value: `${(totalCodingMinutes / 60).toFixed(1)} hrs`,
            detail: "Recorded coding duration",
            label: "TIME",
            color: "border-cyan-500",
            badge: "cyan",
          },
          {
            title: "Potential Flow Blocks",
            value: totalFlowBlocks,
            detail: "At least 90 coding minutes",
            label: "FLOW",
            color: "border-emerald-500",
            badge: "emerald",
          },
          {
            title: "Average Load Indicator",
            value: `${averageLoad}/100`,
            detail: "Activity-based proxy",
            label: "LOAD",
            color: "border-amber-500",
            badge: "amber",
          },
        ].map((item) => (
          <Card
            key={item.title}
            className={`border-l-4 ${item.color} bg-slate-900 ring-1 ring-slate-800 transition duration-200 hover:-translate-y-1 hover:ring-slate-600`}
          >
            <div className="flex items-start justify-between gap-3">
              <Text>{item.title}</Text>
              <Badge color={item.badge}>{item.label}</Badge>
            </div>

            <Metric className="mt-3 text-white">
              {item.value}
            </Metric>

            <Text className="mt-2">{item.detail}</Text>
          </Card>
        ))}
      </section>

      {/* DEVELOPER SELECTION */}
      <section className="mb-8">
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Developer Selection</Title>
          <Text>
            Select developers for individual analysis and comparison
          </Text>

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className="text-sm text-slate-300">
                Primary Developer
              </label>

              <select
                value={selectedDeveloper}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedDeveloper(value);

                  if (value === comparisonDeveloper) {
                    setComparisonDeveloper("");
                  }
                }}
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
              >
                {developers.map((dev) => (
                  <option
                    key={dev.developer_id}
                    value={dev.developer_id}
                  >
                    {dev.developer_id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-sm text-slate-300">
                Comparison Developer
              </label>

              <select
                value={comparisonDeveloper}
                onChange={(event) =>
                  setComparisonDeveloper(event.target.value)
                }
                className="mt-2 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-500/20"
              >
                <option value="">Choose a developer</option>

                {developers
                  .filter(
                    (dev) => dev.developer_id !== selectedDeveloper
                  )
                  .map((dev) => (
                    <option
                      key={dev.developer_id}
                      value={dev.developer_id}
                    >
                      {dev.developer_id}
                    </option>
                  ))}
              </select>
            </div>
          </div>
        </Card>
      </section>

      {/* INDIVIDUAL PERFORMANCE */}
      {selectedDeveloperData && (
        <section className="mb-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Title>
                Individual Performance: {selectedDeveloper}
              </Title>
              <Text className="mt-1">
                Individual developer activity summary
              </Text>
            </div>

            <button
              onClick={exportDeveloperCSV}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2.5 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
            >
              Download {selectedDeveloper} Report
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                title: "Coding Minutes",
                value: selectedDeveloperData.coding_minutes,
                detail: "Recorded coding duration",
                color: "border-blue-500",
              },
              {
                title: "Context Switches",
                value: selectedDeveloperData.context_switches,
                detail: "Recorded activity transitions",
                color: "border-amber-500",
              },
              {
                title: "Potential Flow Blocks",
                value: selectedDeveloperData.potential_flow_blocks,
                detail: "Detected using activity rules",
                color: "border-emerald-500",
              },
              {
                title: "Cognitive Load Indicator",
                value: Number(
                  selectedDeveloperData.cognitive_load_indicator
                ).toFixed(2),
                detail: `${selectedDeveloperData.load_category} Load · Activity-based proxy`,
                color: "border-rose-500",
              },
            ].map((item) => (
              <Card
                key={item.title}
                className={`border-l-4 ${item.color} bg-slate-900 ring-1 ring-slate-800`}
              >
                <Text>{item.title}</Text>
                <Metric className="mt-2 text-white">
                  {item.value}
                </Metric>
                <Text className="mt-2">{item.detail}</Text>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* ACTIVITY BREAKDOWN */}
      {selectedDeveloperData && (
        <section className="mb-8">
          <Card className="bg-slate-900 ring-1 ring-slate-800">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Title>Activity Breakdown</Title>
                <Text className="mt-1">
                  Recorded activity distribution for {selectedDeveloper}
                </Text>
              </div>

              <Badge color="blue">DEVELOPER ACTIVITY</Badge>
            </div>

            <BarChart
              className="mt-6 h-72"
              data={developerActivityData}
              index="activity"
              categories={["count"]}
              colors={["blue"]}
              yAxisWidth={40}
              showLegend={false}
              showAnimation={true}
            />

            <div className="mt-3 flex flex-wrap justify-between gap-2 border-t border-slate-800 pt-3">
              <Text>Activity categories are based on recorded simulated events.</Text>
              <Text>{selectedDeveloperData.total_events} Total Events</Text>
            </div>
          </Card>
        </section>
      )}

      {/* DEVELOPER INSIGHTS */}
      {selectedDeveloperData && (
        <section className="mb-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <Title>Developer Insights & Recommendations</Title>
              <Text className="mt-1">
                Activity-based observations for {selectedDeveloper}
              </Text>
            </div>

            <Badge color="cyan">ANALYTICS INSIGHTS</Badge>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {developerInsights.map((insight) => {
              const isWarning = insight.type === "warning";
              const isPositive = insight.type === "positive";

              const accentColor = isWarning
                ? "border-amber-500"
                : isPositive
                ? "border-emerald-500"
                : "border-blue-500";

              const badgeColor = isWarning
                ? "amber"
                : isPositive
                ? "emerald"
                : "blue";

              const statusLabel = isWarning
                ? "Review Recommended"
                : isPositive
                ? "Positive Observation"
                : "Information";

              return (
                <Card
                  key={insight.title}
                  className={`border border-slate-700/60 border-l-4 ${accentColor} bg-slate-900 shadow-md shadow-black/10 transition duration-200 hover:-translate-y-0.5 hover:border-slate-600`}
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <Title>{insight.title}</Title>
                    <Badge color={badgeColor}>
                      {statusLabel}
                    </Badge>
                  </div>

                  <Text className="mt-4 leading-relaxed text-slate-300">
                    {insight.message}
                  </Text>

                  <div className="mt-4 border-t border-slate-700/60 pt-3">
                    <Text>Based on recorded developer activity patterns</Text>
                  </div>
                </Card>
              );
            })}
          </div>

          <div className="mt-5 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex items-start gap-3">
              <span className="text-lg text-amber-400">ⓘ</span>

              <div>
                <p className="text-sm font-semibold text-amber-300">
                  Analytics Interpretation Note
                </p>

                <p className="mt-1 text-sm leading-relaxed text-slate-400">
                  Recommendations are rule-based observations from simulated
                  activity data, not validated assessments of mental state
                  or individual productivity.
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* DEVELOPER COMPARISON */}
      {selectedDeveloperData && comparisonDeveloperData && (
        <section className="mb-8">
          <Title>Developer Comparison</Title>

          <Text className="mb-5 mt-1">
            Comparing {selectedDeveloper} and {comparisonDeveloper}
          </Text>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {[
              selectedDeveloperData,
              comparisonDeveloperData,
            ].map((dev) => (
              <Card
                key={dev.developer_id}
                className="bg-slate-900 ring-1 ring-slate-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <Title>{dev.developer_id}</Title>
                  <Badge color="blue">Developer Profile</Badge>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-4">
                  <div>
                    <Text>Coding Minutes</Text>
                    <Metric className="mt-1 text-white">
                      {dev.coding_minutes}
                    </Metric>
                  </div>

                  <div>
                    <Text>Context Switches</Text>
                    <Metric className="mt-1 text-white">
                      {dev.context_switches}
                    </Metric>
                  </div>

                  <div>
                    <Text>Potential Flow Blocks</Text>
                    <Metric className="mt-1 text-white">
                      {dev.potential_flow_blocks}
                    </Metric>
                  </div>

                  <div>
                    <Text>Cognitive Load</Text>
                    <Metric className="mt-1 text-white">
                      {Number(dev.cognitive_load_indicator).toFixed(2)}
                    </Metric>
                  </div>
                </div>

                <div className="mt-4">
                  <Badge
                    color={
                      dev.load_category === "High"
                        ? "rose"
                        : dev.load_category === "Moderate"
                        ? "amber"
                        : "emerald"
                    }
                  >
                    {dev.load_category} Load
                  </Badge>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* VISUAL COMPARISON CHART */}
      {selectedDeveloperData && comparisonDeveloperData && (
        <section className="mb-8">
          <Card className="bg-slate-900 ring-1 ring-slate-800">
            <Title>Visual Developer Comparison</Title>

            <Text>
              Relative metric comparison between selected developers
            </Text>

            <BarChart
              className="mt-6 h-80"
              data={comparisonChartData}
              index="metric"
              categories={[selectedDeveloper, comparisonDeveloper]}
              colors={["blue", "cyan"]}
              yAxisWidth={120}
              minValue={0}
              maxValue={100}
              showLegend={true}
              showAnimation={true}
            />

            <Text className="mt-3">
              Each metric is independently scaled against the higher value
              between the two developers. 100 represents the higher value.
            </Text>
          </Card>
        </section>
      )}

      {/* TEAM ANALYTICS CHARTS */}
      <section className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Context Switching */}
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <Title>Context Switching by Developer</Title>
              <Text className="mt-1">
                Recorded activity transitions across the team
              </Text>
            </div>

            <Badge color="blue">TEAM ACTIVITY</Badge>
          </div>

          <BarChart
            className="mt-6 h-72"
            data={contextData}
            index="developer"
            categories={["Context Switches"]}
            colors={["blue"]}
            yAxisWidth={45}
            showLegend={false}
          />

          <Text className="mt-2">
            Higher values represent more recorded transitions between activity categories.
          </Text>
        </Card>

        {/* Cognitive Load */}
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Cognitive Load Distribution</Title>

          <Text className="mt-1">
            Developers by indicator category
          </Text>

          <DonutChart
            className="mt-6 h-72"
            data={loadData}
            category="count"
            index="category"
            colors={["rose", "amber", "emerald"]}
            showLabel={false}
            showLegend={false}
          />

          <div className="mt-4 flex flex-wrap justify-center gap-6">
            {loadData.map((item) => (
              <div
                key={item.category}
                className="flex items-center gap-2"
              >
                <span
                  className={`h-3 w-3 rounded-full ${
                    item.category === "High"
                      ? "bg-rose-500"
                      : item.category === "Moderate"
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                />

                <span className="text-sm text-slate-300">
                  {item.category} ({item.count})
                </span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      {/* DEVELOPER PERFORMANCE TABLE */}
      <section className="mb-8">
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Developer Performance Overview</Title>

          <Text className="mt-1">
            Ranked by total recorded coding minutes
          </Text>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="border-b border-slate-700 text-slate-400">
                <tr>
                  <th className="p-3">Rank</th>
                  <th className="p-3">Developer</th>
                  <th className="p-3">Coding Minutes</th>
                  <th className="p-3">Context Switches</th>
                  <th className="p-3">Flow Blocks</th>
                  <th className="p-3">Load Indicator</th>
                  <th className="p-3">Category</th>
                </tr>
              </thead>

              <tbody>
                {rankedDevelopers.map((dev, index) => (
                  <tr
                    key={dev.developer_id}
                    className="border-b border-slate-800 transition hover:bg-slate-800/50"
                  >
                    <td className="p-3 font-bold text-blue-400">
                      #{index + 1}
                    </td>

                    <td className="p-3 font-semibold text-white">
                      {dev.developer_id}
                    </td>

                    <td className="p-3">
                      {dev.coding_minutes}
                    </td>

                    <td className="p-3">
                      {dev.context_switches}
                    </td>

                    <td className="p-3">
                      {dev.potential_flow_blocks}
                    </td>

                    <td className="p-3">
                      {Number(dev.cognitive_load_indicator).toFixed(2)}
                    </td>

                    <td className="p-3">
                      <Badge
                        color={
                          dev.load_category === "High"
                            ? "rose"
                            : dev.load_category === "Moderate"
                            ? "amber"
                            : "emerald"
                        }
                      >
                        {dev.load_category}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-slate-800 pt-6 text-center">
        <p className="text-sm font-semibold text-slate-400">
          CogniStream · Developer Flow-State & Cognitive Load Analytics
        </p>

        <p className="mt-2 text-xs text-slate-500">
          Built with Python, FastAPI, React, Tailwind CSS and Tremor.
        </p>

        <p className="mt-2 text-xs text-slate-600">
          Indicators are inferred from simulated activity data, not direct
          measurements of cognitive state or productivity.
        </p>
      </footer>

    </main>
  );
}

export default App;
