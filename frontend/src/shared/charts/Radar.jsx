import { useTranslation } from 'react-i18next';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar as RadarSeries,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { ChartFrame, summarize } from './ChartFrame.jsx';
import { ChartTooltip } from './ChartTooltip.jsx';
import { rgb, useChartTheme } from './theme.js';
import { useDrawIn } from './useDrawIn.js';

/** Profile across axes. `axes` is [{ label, value }] scaled 0 to `max`. Tooltip and summary list every axis by name. */
export function Radar({
  axes,
  max = 100,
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
  const empty = !axes?.length;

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
              axes.map((axis) => [axis.label, axis.value]),
            )
      }
      loading={loading}
      empty={empty}
      height={height}
      className={className}
    >
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart data={axes} outerRadius="72%" accessibilityLayer={false}>
          <PolarGrid stroke={rgb(theme, 'line-strong')} />
          <PolarAngleAxis dataKey="label" tick={{ fill: rgb(theme, 'ink'), fontSize: 12 }} />
          <PolarRadiusAxis domain={[0, max]} tick={false} axisLine={false} />
          <Tooltip content={<ChartTooltip />} />
          <RadarSeries
            dataKey="value"
            name={seriesLabel ?? title}
            stroke={rgb(theme, 'accent')}
            strokeWidth={2.5}
            fill={rgb(theme, 'accent', 0.25)}
            dot={{ r: 3, fill: rgb(theme, 'accent') }}
            {...draw.recharts(0)}
          />
        </RadarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
