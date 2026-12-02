import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { rgb, toneFill, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Distribution in bins. `data` is [{ label, value, tone? }]; bars with no tone use the portal accent. */
export function Histogram({
  data,
  title,
  subtitle,
  valueLabel,
  loading,
  height = 240,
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
              data.map((row) => [row.label, row.value]),
            )
      }
      loading={loading}
      empty={empty}
      height={height}
      className={className}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
          barCategoryGap={3}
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
            allowDecimals={false}
            tick={{ fill: rgb(theme, 'muted'), fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: rgb(theme, 'ink', 0.06) }} />
          <Bar
            dataKey="value"
            name={valueLabel ?? title}
            radius={[4, 4, 0, 0]}
            {...draw.recharts(0)}
          >
            {data?.map((row) => (
              <Cell key={row.label} fill={toneFill(theme, row.tone ?? 'accent')} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
