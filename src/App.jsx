import { useEffect, useState } from "react";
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

  // Fetch developer data from FastAPI
  useEffect(() => {
    async function fetchDevelopers() {
      try {
        const response = await fetch(`${API_URL}/api/developers`);

        if (!response.ok) {
          throw new Error("Unable to load developer data");
        }

        const data = await response.json();

        setDevelopers(data.developers);
        setSelectedDeveloper(data.developers[0]?.developer_id || "");
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    fetchDevelopers();
  }, []);

  // Overall KPI calculations
  const totalEvents = developers.reduce(
    (sum, dev) => sum + dev.total_events,
    0
  );

  const totalCodingMinutes = developers.reduce(
    (sum, dev) => sum + dev.coding_minutes,
    0
  );

  const totalFlowBlocks = developers.reduce(
    (sum, dev) => sum + dev.potential_flow_blocks,
    0
  );

  const averageLoad = developers.length
    ? (
        developers.reduce(
          (sum, dev) => sum + dev.cognitive_load_indicator,
          0
        ) / developers.length
      ).toFixed(1)
    : 0;

  // Context switching chart data
  const contextData = developers.map((dev) => ({
    developer: dev.developer_id,
    "Context Switches": dev.context_switches,
  }));

  // Rank developers by coding minutes
  const rankedDevelopers = [...developers].sort(
    (a, b) => b.coding_minutes - a.coding_minutes
  );

  // Cognitive load distribution
  const loadData = developers.reduce((acc, dev) => {
    const existing = acc.find(
      (item) => item.category === dev.load_category
    );

    if (existing) {
      existing.count += 1;
    } else {
      acc.push({
        category: dev.load_category,
        count: 1,
      });
    }

    return acc;
  }, []);

  // Selected developer data
  const selectedDeveloperData = developers.find(
    (dev) => dev.developer_id === selectedDeveloper
  );

  // Comparison developer data
  const comparisonDeveloperData = developers.find(
    (dev) => dev.developer_id === comparisonDeveloper
  );

  // Selected developer activity breakdown
  const developerActivityData = selectedDeveloperData
    ? [
        { activity: "Coding", count: selectedDeveloperData.coding_events },
        { activity: "Slack", count: selectedDeveloperData.slack_messages },
        { activity: "Meetings", count: selectedDeveloperData.meeting_events },
        { activity: "Commits", count: selectedDeveloperData.commits },
        { activity: "Code Reviews", count: selectedDeveloperData.code_reviews },
        { activity: "CI Alerts", count: selectedDeveloperData.ci_alerts },
        { activity: "Breaks", count: selectedDeveloperData.break_events },
      ]
    : [];

  // Developer comparison metrics
  const comparisonMetrics = [
    {
      metric: "Coding Minutes",
      first: selectedDeveloperData?.coding_minutes ?? 0,
      second: comparisonDeveloperData?.coding_minutes ?? 0,
    },
    {
      metric: "Context Switches",
      first: selectedDeveloperData?.context_switches ?? 0,
      second: comparisonDeveloperData?.context_switches ?? 0,
    },
    {
      metric: "Flow Blocks",
      first: selectedDeveloperData?.potential_flow_blocks ?? 0,
      second: comparisonDeveloperData?.potential_flow_blocks ?? 0,
    },
    {
      metric: "Cognitive Load",
      first: selectedDeveloperData?.cognitive_load_indicator ?? 0,
      second: comparisonDeveloperData?.cognitive_load_indicator ?? 0,
    },
  ];

  // Normalize comparison metrics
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

  // Generate developer insights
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

  // Export all developer analytics as CSV
  const exportCSV = () => {
    const headers = [
      "Developer ID",
      "Total Events",
      "Coding Events",
      "Coding Minutes",
      "Slack Messages",
      "Meeting Events",
      "Commits",
      "Code Reviews",
      "CI Alerts",
      "Break Events",
      "Context Switches",
      "Cognitive Load Indicator",
      "Load Category",
      "Potential Flow Blocks",
      "Flow Coding Minutes",
    ];

    const rows = developers.map((dev) => [
      dev.developer_id,
      dev.total_events,
      dev.coding_events,
      dev.coding_minutes,
      dev.slack_messages,
      dev.meeting_events,
      dev.commits,
      dev.code_reviews,
      dev.ci_alerts,
      dev.break_events,
      dev.context_switches,
      dev.cognitive_load_indicator,
      dev.load_category,
      dev.potential_flow_blocks,
      dev.flow_coding_minutes,
    ]);

    const csvContent = [
      headers.join(","),
      ...rows.map((row) =>
        row
          .map((value) =>
            `"${String(value ?? "").replace(/"/g, '""')}"`
          )
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "CogniStream_Developer_Analytics.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Export the selected developer's analytics as a separate CSV
  const exportSelectedDeveloperCSV = () => {
    if (!selectedDeveloperData) return;

    const headers = [
      "Developer ID",
      "Total Events",
      "Coding Events",
      "Coding Minutes",
      "Slack Messages",
      "Meeting Events",
      "Commits",
      "Code Reviews",
      "CI Alerts",
      "Break Events",
      "Context Switches",
      "Slack Related Switches",
      "Meeting Related Switches",
      "Context Switch Rate",
      "Cognitive Load Indicator",
      "Load Category",
      "Potential Flow Blocks",
      "Flow Coding Minutes",
      "Flow Block Rate",
    ];

    const values = [
      selectedDeveloperData.developer_id,
      selectedDeveloperData.total_events,
      selectedDeveloperData.coding_events,
      selectedDeveloperData.coding_minutes,
      selectedDeveloperData.slack_messages,
      selectedDeveloperData.meeting_events,
      selectedDeveloperData.commits,
      selectedDeveloperData.code_reviews,
      selectedDeveloperData.ci_alerts,
      selectedDeveloperData.break_events,
      selectedDeveloperData.context_switches,
      selectedDeveloperData.slack_related_switches,
      selectedDeveloperData.meeting_related_switches,
      selectedDeveloperData.context_switch_rate,
      selectedDeveloperData.cognitive_load_indicator,
      selectedDeveloperData.load_category,
      selectedDeveloperData.potential_flow_blocks,
      selectedDeveloperData.flow_coding_minutes,
      selectedDeveloperData.flow_block_rate,
    ];

    const escapeCSVValue = (value) =>
      `"${String(value ?? "").replace(/"/g, '""')}"`;

    const csvContent = [
      headers.map(escapeCSVValue).join(","),
      values.map(escapeCSVValue).join(","),
    ].join("\n");

    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `CogniStream_${selectedDeveloperData.developer_id}_Report.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Loading screen
  if (loading) {
    return (
      <main className="min-h-screen bg-[#090e1a] p-10 text-white">
        Loading CogniStream analytics...
      </main>
    );
  }

  // Error screen
  if (error) {
    return (
      <main className="min-h-screen bg-[#090e1a] p-10 text-white">
        <h1 className="text-xl font-bold">
          CogniStream API connection error
        </h1>

        <p className="mt-3 text-red-400">{error}</p>

        <p className="mt-2 text-slate-400">
          Check that your FastAPI server is running.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#090e1a] p-6 text-slate-100 md:p-10">

      {/* Header */}
      <header className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-blue-400">
            Developer Intelligence Platform
          </p>

          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-white md:text-4xl">
            CogniStream
          </h1>

          <p className="mt-2 text-sm text-slate-400">
            Flow-State & Cognitive Load Analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge color="emerald" size="lg">
            API Connected · {developers.length} Developers
          </Badge>

          <button
            onClick={exportCSV}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-500"
          >
            Download CSV Report
          </button>
        </div>
      </header>

      {/* Project Overview */}
      <section className="mb-8">
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-400">
                Project Overview
              </p>

              <Title className="mt-2">
                Understanding developer work patterns
              </Title>

              <Text className="mt-2">
                CogniStream analyses simulated developer activity to highlight
                coding patterns, potential focus periods, activity transitions,
                and an experimental cognitive-load indicator.
              </Text>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
              <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
                <p className="text-sm font-semibold text-cyan-300">
                  1. Activity data
                </p>

                <Text className="mt-2">
                  Examines coding, commits, Slack messages, meetings, code reviews,
                  CI alerts, and breaks.
                </Text>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
                <p className="text-sm font-semibold text-cyan-300">
                  2. Pattern analysis
                </p>

                <Text className="mt-2">
                  Calculates activity metrics, context transitions, potential
                  flow blocks, and relative load indicators.
                </Text>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-800/50 p-4">
                <p className="text-sm font-semibold text-cyan-300">
                  3. Dashboard insights
                </p>

                <Text className="mt-2">
                  Presents team-level summaries, developer comparisons,
                  visual breakdowns, and downloadable analytics.
                </Text>
              </div>
            </div>

            <Text className="mt-1 text-xs text-slate-500">
              The current dataset is simulated. Flow blocks and cognitive-load
              values are analytical proxies, not direct or validated measurements
              of a person's mental state or productivity.
            </Text>
          </div>
        </Card>
      </section>

      {/* Overall KPI Cards */}
      <section className="mb-8 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Text>Total Activity Events</Text>
          <Metric className="text-white">{totalEvents}</Metric>
          <Text>Across all developers</Text>
        </Card>

        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Text>Total Coding Time</Text>
          <Metric className="text-white">
            {(totalCodingMinutes / 60).toFixed(1)} hrs
          </Metric>
          <Text>Recorded coding minutes</Text>
        </Card>

        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Text>Potential Flow Blocks</Text>
          <Metric className="text-white">{totalFlowBlocks}</Metric>
          <Text>At least 90 coding minutes</Text>
        </Card>

        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Text>Average Load Indicator</Text>
          <Metric className="text-white">{averageLoad}/100</Metric>
          <Text>Activity-based proxy</Text>
        </Card>

      </section>

      {/* Developer Selection */}
      <section className="mb-8">
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Developer Selection</Title>

          <Text>
            Select developers for individual analysis and comparison
          </Text>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">

            <div>
              <Text>Primary Developer</Text>

              <select
                value={selectedDeveloper}
                onChange={(event) => {
                  setSelectedDeveloper(event.target.value);

                  if (event.target.value === comparisonDeveloper) {
                    setComparisonDeveloper("");
                  }
                }}
                className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white"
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
              <Text>Comparison Developer</Text>

              <select
                value={comparisonDeveloper}
                onChange={(event) =>
                  setComparisonDeveloper(event.target.value)
                }
                className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-white"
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

      {/* Individual Developer Analytics */}
      {selectedDeveloperData && (
        <section className="mb-8">

          <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <Title>
              Individual Performance: {selectedDeveloperData.developer_id}
            </Title>

            <button
              onClick={exportSelectedDeveloperCSV}
              className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-300 transition hover:bg-cyan-500/20"
            >
              Download {selectedDeveloperData.developer_id} Report
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">

            <Card className="bg-slate-900 ring-1 ring-slate-800">
              <Text>Coding Minutes</Text>
              <Metric className="text-white">
                {selectedDeveloperData.coding_minutes}
              </Metric>
            </Card>

            <Card className="bg-slate-900 ring-1 ring-slate-800">
              <Text>Context Switches</Text>
              <Metric className="text-white">
                {selectedDeveloperData.context_switches}
              </Metric>
            </Card>

            <Card className="bg-slate-900 ring-1 ring-slate-800">
              <Text>Potential Flow Blocks</Text>
              <Metric className="text-white">
                {selectedDeveloperData.potential_flow_blocks}
              </Metric>
            </Card>

            <Card className="bg-slate-900 ring-1 ring-slate-800">
              <Text>Cognitive Load Indicator</Text>
              <Metric className="text-white">
                {selectedDeveloperData.cognitive_load_indicator.toFixed(2)}
              </Metric>
              <Text>{selectedDeveloperData.load_category} Load</Text>
            </Card>

          </div>
        </section>
      )}

      {/* Developer Activity Breakdown */}
      {selectedDeveloperData && (
        <section className="mb-8">
          <Card className="bg-slate-900 ring-1 ring-slate-800">
            <Title>
              Activity Breakdown: {selectedDeveloperData.developer_id}
            </Title>

            <Text>Recorded activity by category</Text>

            <BarChart
              className="mt-6 h-80"
              data={developerActivityData}
              index="activity"
              categories={["count"]}
              colors={["cyan"]}
              yAxisWidth={45}
              showLegend={false}
              showAnimation={true}
            />
          </Card>
        </section>
      )}

      {/* Developer Insights and Recommendations */}
      {selectedDeveloperData && (
        <section className="mb-8">
          <Title className="mb-2">
            Developer Insights & Recommendations
          </Title>

          <Text className="mb-5">
            Activity-based observations for {selectedDeveloperData.developer_id}
          </Text>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            {developerInsights.map((insight) => (
              <Card
                key={insight.title}
                className="bg-slate-900 ring-1 ring-slate-800"
              >
                <div className="flex items-center justify-between gap-3">
                  <Title>{insight.title}</Title>

                  <Badge
                    color={
                      insight.type === "warning"
                        ? "amber"
                        : insight.type === "positive"
                        ? "emerald"
                        : "blue"
                    }
                  >
                    {insight.type === "warning"
                      ? "Review"
                      : insight.type === "positive"
                      ? "Observation"
                      : "Information"}
                  </Badge>
                </div>

                <Text className="mt-3">
                  {insight.message}
                </Text>
              </Card>
            ))}

          </div>

          <Text className="mt-4">
            Recommendations are rule-based observations from simulated
            activity data, not validated assessments of mental state
            or individual productivity.
          </Text>
        </section>
      )}

      {/* Developer Comparison Cards */}
      {selectedDeveloperData && comparisonDeveloperData && (
        <section className="mb-8">
          <Title className="mb-4">Developer Comparison</Title>

          <Text className="mb-5">
            Comparing {selectedDeveloperData.developer_id} and{" "}
            {comparisonDeveloperData.developer_id}
          </Text>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">

            <Card className="bg-slate-900 ring-1 ring-slate-800">
              <Title>{selectedDeveloperData.developer_id}</Title>

              <Text className="mt-4">Coding Minutes</Text>
              <Metric className="text-white">
                {selectedDeveloperData.coding_minutes}
              </Metric>

              <Text className="mt-4">Context Switches</Text>
              <Metric className="text-white">
                {selectedDeveloperData.context_switches}
              </Metric>

              <Text className="mt-4">Potential Flow Blocks</Text>
              <Metric className="text-white">
                {selectedDeveloperData.potential_flow_blocks}
              </Metric>

              <Text className="mt-4">Cognitive Load Indicator</Text>
              <Metric className="text-white">
                {selectedDeveloperData.cognitive_load_indicator.toFixed(2)}
              </Metric>

              <Text>{selectedDeveloperData.load_category} Load</Text>
            </Card>

            <Card className="bg-slate-900 ring-1 ring-slate-800">
              <Title>{comparisonDeveloperData.developer_id}</Title>

              <Text className="mt-4">Coding Minutes</Text>
              <Metric className="text-white">
                {comparisonDeveloperData.coding_minutes}
              </Metric>

              <Text className="mt-4">Context Switches</Text>
              <Metric className="text-white">
                {comparisonDeveloperData.context_switches}
              </Metric>

              <Text className="mt-4">Potential Flow Blocks</Text>
              <Metric className="text-white">
                {comparisonDeveloperData.potential_flow_blocks}
              </Metric>

              <Text className="mt-4">Cognitive Load Indicator</Text>
              <Metric className="text-white">
                {comparisonDeveloperData.cognitive_load_indicator.toFixed(2)}
              </Metric>

              <Text>{comparisonDeveloperData.load_category} Load</Text>
            </Card>

          </div>
        </section>
      )}

      {/* Visual Developer Comparison Chart */}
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

            <Text>
              Each metric is independently scaled against the higher
              value between the two developers. 100 represents the
              higher value.
            </Text>
          </Card>
        </section>
      )}

      {/* Overall Analytics Charts */}
      <section className="mb-8 grid grid-cols-1 gap-5 xl:grid-cols-2">

        {/* Context Switching Chart */}
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Context Switching by Developer</Title>
          <Text>Recorded activity transitions</Text>

          <BarChart
            className="mt-6 h-72"
            data={contextData}
            index="developer"
            categories={["Context Switches"]}
            colors={["blue"]}
            yAxisWidth={45}
            showLegend={false}
          />
        </Card>

        {/* Cognitive Load Distribution */}
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Cognitive Load Distribution</Title>
          <Text>Developers by indicator category</Text>

          <DonutChart
            className="mt-6 h-72"
            data={loadData}
            category="count"
            index="category"
            colors={["rose", "amber", "emerald"]}
            showLabel={false}
            showLegend={false}
          />

          {/* Custom Legend */}
          <div className="mt-4 flex flex-wrap justify-center gap-8">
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

      {/* Developer Performance Table */}
      <section className="mb-8">
        <Card className="bg-slate-900 ring-1 ring-slate-800">
          <Title>Developer Performance Overview</Title>
          <Text>Ranked by total recorded coding minutes</Text>

          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">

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
                    className="border-b border-slate-800 hover:bg-slate-800/50"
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
                      {dev.cognitive_load_indicator.toFixed(2)}
                    </td>

                    <td className="p-3">
                      <span
                        className={`rounded-md px-3 py-1 text-xs font-semibold ${
                          dev.load_category === "High"
                            ? "bg-rose-500/15 text-rose-400"
                            : dev.load_category === "Moderate"
                            ? "bg-amber-500/15 text-amber-400"
                            : "bg-emerald-500/15 text-emerald-400"
                        }`}
                      >
                        {dev.load_category}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>

            </table>
          </div>
        </Card>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 pt-5 text-center text-xs text-slate-500">
        CogniStream · Developer Flow-State & Cognitive Load Analytics

        <br />

        Indicators are inferred from simulated activity data, not direct
        measurements of cognitive state.
      </footer>

    </main>
  );
}

export default App;