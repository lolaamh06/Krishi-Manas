import { describe, expect, it } from 'vitest';
import { searchOrder } from './assignment.js';

const taluks = [
  { id: 1, slug: 'a', lat: 0, lng: 0 },
  { id: 2, slug: 'b', lat: 0, lng: 1 },
  { id: 3, slug: 'c', lat: 0, lng: 2 },
  { id: 4, slug: 'd', lat: null, lng: null },
  { id: 5, slug: 'e', lat: 0, lng: 0.5 },
];

describe('searchOrder', () => {
  it('starts with the taluk itself then widens ring by ring', () => {
    const edges = [
      [1, 2],
      [2, 3],
      [1, 5],
      [5, 1],
    ];
    expect(searchOrder(taluks, edges, 1)).toEqual([1, 5, 2, 3]);
  });

  it('orders a ring by distance, then by slug when a centroid is missing', () => {
    const edges = [
      [1, 4],
      [1, 2],
      [1, 3],
    ];
    expect(searchOrder(taluks, edges, 1)).toEqual([1, 2, 3, 4]);
  });

  it('skips taluks that cannot be reached', () => {
    expect(searchOrder(taluks, [[1, 2]], 1)).toEqual([1, 2]);
  });
});
