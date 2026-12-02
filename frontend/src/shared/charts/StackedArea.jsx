import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { rgb, toneFill, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/**
 * Stacked areas over time. `series` is [{ key, label, tone }] with tone one of ok, warn, crit, info, accent.
 * The legend names every series, and the tooltip lists each value by name.
 */
export function StackedArea({
  data,
  series,
  title,
  subtitle,
  loading,
  height = 260,
  className,
  action,
}) {
  const { t } = useTranslation();
  const theme = useChartTheme();
  const draw = useDrawIn();
  const empty = !data?.length;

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
                series.map((s) => `${s.label} ${row[s.key]}`).join(' / '),
              ]),
            )
      }
      loading={loading}
      empty={empty}
      height={height}
      legend={series.map((s) => ({
        label: s.label,
        style: { background: toneFill(theme, s.tone) },
      }))}
      className={className}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
          accessibilityLayer={false}
        >
          <CartesianGrid stroke={rgb(theme, 'line')} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: rgb(theme, 'muted'), fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: rgb(theme, 'line-strong') }}
          />
          <YAxis
            tick={{ fill: rgb(theme, 'muted'), fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: rgb(theme, 'line-strong') }} />
          {series.map((s, index) => (
            <Area
              key={s.key}
              type="monotone"
              stackId="stack"
              dataKey={s.key}
              name={s.label}
              stroke={toneFill(theme, s.tone)}
              strokeWidth={2}
              fill={toneFill(theme, s.tone, 0.35)}
              {...draw.recharts(index)}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
