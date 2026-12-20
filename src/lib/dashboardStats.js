/**
 * Pure aggregation for the Parent/Teacher dashboard's mastery heatmap
 * (section 12): averages mastery_score per strand per student from the
 * raw joined skill_mastery rows Dashboard.jsx fetches.
 *
 * @param {Array<{ student_id: string, mastery_score: number|string, skills?: { strands?: { name: string } } }>} masteryRows
 * @returns {Record<string, Record<string, number>>} studentId -> strandName -> average mastery (0-100, rounded)
 */
export function buildStrandAverages(masteryRows) {
  const sums = {}; // studentId -> strandName -> { total, count }
  for (const row of masteryRows) {
    const strandName = row.skills?.strands?.name ?? row.strand_name ?? 'Other';
    const byStrand = (sums[row.student_id] ??= {});
    const bucket = (byStrand[strandName] ??= { total: 0, count: 0 });
    bucket.total += Number(row.mastery_score);
    bucket.count += 1;
  }

  const averages = {};
  for (const [studentId, byStrand] of Object.entries(sums)) {
    averages[studentId] = {};
    for (const [strandName, { total, count }] of Object.entries(byStrand)) {
      averages[studentId][strandName] = Math.round(total / count);
    }
  }
  return averages;
}
