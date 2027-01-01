"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "./ui";

export type ChartDatum = { name: string; value: number };
const colors = ["#087E8B", "#48C6CE", "#F39B35", "#142C3B", "#526675", "#3B9C69", "#A43B32"];

function ChartLegend({ data }: { data: ChartDatum[] }) {
  return <ul className="mt-4 grid gap-2 sm:grid-cols-2">{data.map((entry, index) => <li key={entry.name} className="flex min-w-0 items-start gap-2 text-[11px] leading-4 text-slate"><span className="mt-0.5 h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} /><span className="min-w-0 break-words">{entry.name} · {entry.value}</span></li>)}</ul>;
}

export function CategoryChart({ data }: { data: ChartDatum[] }) {
  if (!data.length) return <EmptyState title="No category data" description="Category charts appear after real incident records are saved." />;
  return <div><div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}><CartesianGrid stroke="#DCE5E8" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" hide /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#526675" }} /><Tooltip /><Bar dataKey="value" radius={[4, 4, 0, 0]}>{data.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Bar></BarChart></ResponsiveContainer></div><ChartLegend data={data} /></div>;
}

export function MonthlyChart({ data }: { data: ChartDatum[] }) {
  if (!data.length) return <EmptyState title="No submission history" description="Monthly submissions will be calculated from real report dates." />;
  return <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}><CartesianGrid stroke="#DCE5E8" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: "#526675" }} interval="preserveStartEnd" minTickGap={24} tickFormatter={(value: string) => { const date = new Date(`${value}-02T00:00:00`); return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString("en", { month: "short", year: "2-digit" }); }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#526675" }} /><Tooltip /><Bar dataKey="value" fill="#087E8B" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}

export function DistributionChart({ data }: { data: ChartDatum[] }) {
  if (!data.length) return <EmptyState title="No geographic distribution" description="Location groups appear when incident coordinates are available." />;
  return <div><div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{data.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><ChartLegend data={data} /></div>;
}
