/**
 * Red-to-green mastery color scale (section 12's "mastery heatmap" and
 * "mastery map of the skill tree"), shared by the student progress UI
 * and the Parent/Teacher dashboard so the bands stay consistent.
 *
 * @param {number} masteryScore 0-100
 */
export function masteryToColorClass(masteryScore) {
  if (masteryScore >= 85) return 'bg-green-500';
  if (masteryScore >= 70) return 'bg-lime-400';
  if (masteryScore >= 50) return 'bg-yellow-400';
  if (masteryScore >= 25) return 'bg-orange-400';
  return 'bg-red-400';
}
