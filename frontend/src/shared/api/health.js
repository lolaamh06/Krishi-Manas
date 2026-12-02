/** @returns {Promise<boolean>} true when the API answers with status "ok" */
export async function fetchHealth() {
  try {
    const response = await fetch('/api/health');
    if (!response.ok) return false;
    const body = await response.json();
    return body.status === 'ok';
  } catch {
    return false;
  }
}
