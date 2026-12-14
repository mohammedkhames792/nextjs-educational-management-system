import type { Exam, Grade } from "@/types";

export function letterGrade(percentage: number): string {
  if (percentage >= 95) return "A+";
  if (percentage >= 90) return "A";
  if (percentage >= 85) return "B+";
  if (percentage >= 80) return "B";
  if (percentage >= 75) return "C+";
  if (percentage >= 70) return "C";
  if (percentage >= 60) return "D";
  return "F";
}

export interface GradeResult {
  percentage: number;
  letter: string;
  passed: boolean;
}

export function computeResult(score: number, maxScore: number, passScore: number): GradeResult {
  const percentage = maxScore > 0 ? Math.round((score / maxScore) * 1000) / 10 : 0;
  return { percentage, letter: letterGrade(percentage), passed: score >= passScore };
}

export function resultFor(grade: Grade, exam: Exam): GradeResult {
  return computeResult(grade.score, exam.maxScore, exam.passScore);
}

export const GRADE_BUCKETS = ["A+", "A", "B+", "B", "C+", "C", "D", "F"];

