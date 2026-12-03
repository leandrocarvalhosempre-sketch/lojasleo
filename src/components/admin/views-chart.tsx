"use client";

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export function ViewsChart({ data }: { data: { day: string; views: number }[] }) {
  if (data.length === 0) {
    return <p className="flex h-64 items-center justify-center text-muted">Nenhuma visualização registrada neste período.</p>;
  }

  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#242C3E" />
        <XAxis
          dataKey="day"
          tick={{ fill: "#8A93A6", fontSize: 11 }}
          tickFormatter={(v) => new Date(v).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" })}
        />
        <YAxis tick={{ fill: "#8A93A6", fontSize: 11 }} allowDecimals={false} />
        <Tooltip
          contentStyle={{ background: "#131826", border: "1px solid #242C3E", borderRadius: 8, fontSize: 12 }}
          labelFormatter={(v) => new Date(v).toLocaleDateString("pt-BR")}
        />
        <Line type="monotone" dataKey="views" stroke="#3DD9C4" strokeWidth={2} dot={false} />
      </LineChart>
    </ResponsiveContainer>
  );
}
