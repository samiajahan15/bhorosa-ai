import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

export default function Chart({ data }: { data: { name: string; value: number }[] }) {
  if (typeof ResizeObserver === 'undefined') return null;
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data}><XAxis dataKey="name" /><YAxis domain={[0, 100]} width={30} /><Tooltip /><Bar dataKey="value" name="Risk" fill="#0f6e6a" isAnimationActive={false} /></BarChart>
    </ResponsiveContainer>
  );
}
