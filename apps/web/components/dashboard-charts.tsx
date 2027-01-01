"use client";

import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { EmptyState } from "./ui";

export type ChartDatum = { name: string; value: number };
const colors = ["#087E8B", "#48C6CE", "#F39B35", "#142C3B", "#526675", "#3B9C69", "#A43B32"];

export function CategoryChart({ data }: { data: ChartDatum[] }) {
  if (!data.length) return <EmptyState title="No category data" description="Category charts appear after real incident records are saved." />;
  return <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}><CartesianGrid stroke="#DCE5E8" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: "#526675" }} interval={0} angle={-20} textAnchor="end" height={60} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#526675" }} /><Tooltip /><Bar dataKey="value" radius={[4, 4, 0, 0]}>{data.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Bar></BarChart></ResponsiveContainer></div>;
}

export function MonthlyChart({ data }: { data: ChartDatum[] }) {
  if (!data.length) return <EmptyState title="No submission history" description="Monthly submissions will be calculated from real report dates." />;
  return <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}><CartesianGrid stroke="#DCE5E8" strokeDasharray="3 3" vertical={false} /><XAxis dataKey="name" tick={{ fontSize: 11, fill: "#526675" }} /><YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#526675" }} /><Tooltip /><Bar dataKey="value" fill="#087E8B" radius={[4, 4, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}

export function DistributionChart({ data }: { data: ChartDatum[] }) {
  if (!data.length) return <EmptyState title="No geographic distribution" description="Location groups appear when incident coordinates are available." />;
  return <div className="h-64 w-full"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{data.map((entry, index) => <Cell key={entry.name} fill={colors[index % colors.length]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer><div className="mt-2 flex flex-wrap justify-center gap-3">{data.map((entry, index) => <span key={entry.name} className="flex items-center gap-1.5 text-[11px] text-slate"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: colors[index % colors.length] }} />{entry.name} · {entry.value}</span>)}</div></div>;
}
