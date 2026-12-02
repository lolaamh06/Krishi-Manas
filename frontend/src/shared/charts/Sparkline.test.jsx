import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import '../../i18n/index.js';
import { Sparkline } from './Sparkline.jsx';

describe('Sparkline', () => {
  afterEach(cleanup);

  it('draws one continuous path through every point', () => {
    const data = [4, 6, 5, 8, 7, 9, 12];
    const { container } = render(<Sparkline data={data} title="Trend" />);
    const paths = container.querySelectorAll('svg path');
    expect(paths).toHaveLength(1);
    const d = paths[0].getAttribute('d');
    expect(d.match(/M/g)).toHaveLength(1);
    expect(d.match(/L/g)).toHaveLength(data.length - 1);
    expect(paths[0].getAttribute('stroke-dasharray')).toBeNull();
  });

  it('reveals the line with a clip, not a dash pattern', () => {
    const { container } = render(<Sparkline data={[1, 2, 3]} title="Trend" />);
    const path = container.querySelector('svg path');
    expect(path.getAttribute('clip-path')).toMatch(/^url\(#.+\)$/);
    expect(container.querySelector('clipPath rect')).not.toBeNull();
  });

  it('renders no path for empty data', () => {
    const { container } = render(<Sparkline data={[]} title="Trend" />);
    expect(container.querySelector('svg path')).toBeNull();
  });
});
