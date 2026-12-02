import { useTranslation } from 'react-i18next';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { CountUp } from '../motion/index.js';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { toneFill, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Share of a total. `data` is [{ label, value, tone }]. The legend prints each value and its percentage. */
export function Donut({
  data,
  title,
  subtitle,
  totalLabel,
  loading,
  height = 200,
  className,
  action,
}) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const empty = !data?.length;
  const total = empty ? 0 : data.reduce((sum, row) => sum + row.value, 0);

  return (
    <ChartFrame
      action={action}
      title={title}
      subtitle={subtitle}
      summary={
        empty
          ? undefined
          : summarize(
              t,
              data.map((row) => [
                row.label,
                `${row.value} (${Math.round((row.value / total) * 100)}%)`,
              ]),
            )
      }
      loading={loading}
      empty={empty}
      height={height}
      legend={data?.map((row) => ({
        label: row.label,
        value: `${row.value} · ${Math.round((row.value / total) * 100)}%`,
        style: { background: toneFill(theme, row.tone) },
      }))}
      className={className}
    >
      <div className="relative h-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart accessibilityLayer={false}>
            <Tooltip content={<ChartTooltip />} />
            <Pie
              data={data}
              dataKey="value"
              nameKey="label"
              innerRadius="62%"
              outerRadius="92%"
              paddingAngle={2}
              rootTabIndex={-1}
              stroke="none"
              {...draw.recharts(0)}
            >
              {data?.map((row) => (
                <Cell key={row.label} fill={toneFill(theme, row.tone)} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-display text-h2 text-ink">
            <CountUp value={total} />
          </span>
          {totalLabel ? <span className="text-caption text-muted">{totalLabel}</span> : null}
        </div>
      </div>
    </ChartFrame>
  );
}
