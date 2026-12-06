/** Why the public score demo failed. The UI shows a different message for each. */
export class ScoreDemoError extends Error {
  /** @param {'offline'|'rate_limited'|'invalid'|'failed'} kind */
  constructor(kind) {
    super(kind);
    this.kind = kind;
  }
}

/**
 * Asks the server for a partial score estimate. Nothing is stored and no cookies are sent.
 * @param {{loanOverdue:string, harvest:string, landAcres:number, market:string, weather:string}} answers
 * @returns {Promise<{pillars:{F:number,P:number,M:number}, final:number, zone:'safe'|'watch'|'urgent', reasons:Array<{code:string, contribution:number}>, partial:boolean, note:string}>}
 */
export async function postScoreDemo(answers) {
  let response;
  try {
    response = await fetch('/api/public/score-demo', {
      method: 'POST',
      credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(answers),
    });
  } catch {
    throw new ScoreDemoError(navigator.onLine === false ? 'offline' : 'failed');
  }
  if (response.status === 429) throw new ScoreDemoError('rate_limited');
  if (response.status === 400) throw new ScoreDemoError('invalid');
  if (!response.ok) throw new ScoreDemoError('failed');
  return response.json();
}
