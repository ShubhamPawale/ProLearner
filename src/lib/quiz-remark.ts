/** Certificate remark from final quiz score (0–100). */
export function remarkFromScorePercent(scorePercent: number): string {
  if (scorePercent >= 90) {
    return "Outstanding performance — exceptional mastery of the course material.";
  }
  if (scorePercent >= 80) {
    return "Excellent achievement — strong command of core concepts and applications.";
  }
  if (scorePercent >= 70) {
    return "Very good performance — solid understanding with room to deepen advanced topics.";
  }
  if (scorePercent >= 60) {
    return "Good performance — satisfactory completion; review missed areas for stronger proficiency.";
  }
  return "Course completed — additional study recommended to strengthen fundamentals.";
}
