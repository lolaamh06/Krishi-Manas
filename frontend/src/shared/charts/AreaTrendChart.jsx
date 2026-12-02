import { useTranslation } from 'react-i18next';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { rgb, useChartTheme, ZONE_BANDS, zoneFill, zoneText } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Score over time on a 0 to 100 axis with the three zones shaded behind the line and named at the left. */
export function AreaTrendChart({
  data,
  title,
  subtitle,
  seriesLabel,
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
              data.map((row) => [row.label, row.value]),
            )
      }
      loading={loading}
      empty={empty}
      height={height}
      className={className}
    >
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 8, right: 12, bottom: 0, left: -12 }}
          accessibilityLayer={false}
        >
          {ZONE_BANDS.map((band) => (
            <ReferenceArea
              key={band.zone}
              y1={band.from}
              y2={band.to}
              fill={zoneFill(theme, band.zone, 0.12)}
              ifOverflow="hidden"
              label={{
                value: t(`zone.${band.zone}`),
                position: 'insideTopLeft',
                fill: zoneText(theme, band.zone),
                fontSize: 12,
              }}
            />
          ))}
          <CartesianGrid stroke={rgb(theme, 'line')} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fill: rgb(theme, 'muted'), fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: rgb(theme, 'line-strong') }}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 35, 65, 100]}
            tick={{ fill: rgb(theme, 'muted'), fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: rgb(theme, 'line-strong') }} />
          <Area
            type="monotone"
            dataKey="value"
            name={seriesLabel ?? title}
            stroke={rgb(theme, 'accent')}
            strokeWidth={2.5}
            fill={rgb(theme, 'accent', 0.15)}
            dot={{
              r: 3,
              fill: rgb(theme, 'accent'),
              stroke: rgb(theme, 'surface'),
              strokeWidth: 1.5,
            }}
            activeDot={{ r: 5 }}
            {...draw.recharts(0)}
          />
        </AreaChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
