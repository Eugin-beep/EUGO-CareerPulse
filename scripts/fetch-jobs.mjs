/**
 * Node.js scheduled job feed updater for Eugo JobFinder.
 * Compatible with GitHub Actions cron workflows.
 *
 * Reads optional API credentials strictly from environment variables
 * (never exposed in frontend code) and writes clean, deduplicated,
 * non-expired job listings into public/data/jobs.json.
 */

import fs from 'node:fs/promises';
import path from 'node:path';

const OUTPUT_PATH = path.resolve(process.cwd(), 'public/data/jobs.json');

function isExpired(expiresAt, nowMs) {
  const expiryMs = Date.parse(expiresAt);
  if (Number.isNaN(expiryMs)) return false;
  return expiryMs < nowMs;
}

function deduplicateAndFilter(jobs) {
  const seen = new Set();
  const nowMs = Date.now();
  const clean = [];

  for (const job of jobs) {
    if (!job?.title || !job?.company || !job?.applyUrl) continue;
    if (isExpired(job.expiresAt, nowMs)) continue;

    const key = `${job.title.trim().toLowerCase()}::${job.company.trim().toLowerCase()}::${(job.city || '').trim().toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(job);
  }

  clean.sort((a, b) => Date.parse(b.postedDate) - Date.parse(a.postedDate));
  return clean;
}

async function main() {
  const existingRaw = await fs.readFile(OUTPUT_PATH, 'utf8');
  const existingPayload = JSON.parse(existingRaw);

  // Example hook for permitted public Job APIs using secret env vars:
  // const apiKey = process.env.PUBLIC_JOBS_API_KEY;
  // const apiUrl = process.env.PUBLIC_JOBS_API_ENDPOINT;
  const incomingJobs = Array.isArray(existingPayload.jobs) ? existingPayload.jobs : [];

  const cleanedJobs = deduplicateAndFilter(incomingJobs);

  const updatedPayload = {
    schemaVersion: '1.0',
    lastUpdated: new Date().toISOString(),
    sourceNote: 'Automatically cleaned and deduplicated for Eugo JobFinder.',
    jobs: cleanedJobs,
  };

  await fs.writeFile(OUTPUT_PATH, `${JSON.stringify(updatedPayload, null, 2)}\n`, 'utf8');
  console.log(`Updated ${cleanedJobs.length} active job listings in ${OUTPUT_PATH}`);
}

main().catch((err) => {
  console.error('Job update pipeline failed:', err);
  process.exit(1);
});
