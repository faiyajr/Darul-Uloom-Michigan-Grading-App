// Shared domain types for the frontend.

export type Role = 'admin' | 'teacher' | 'student' | 'parent';

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  role: Role;
  phone?: string | null;
  parent_id?: number | null;
}

export interface ClassItem {
  id: number;
  name: string;
  description: string | null;
  subject: string | null;
  teacher_id: number | null;
  schedule: string | null;
  teacher_first?: string;
  teacher_last?: string;
}

export interface Student {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  enrolled_at: string;
}

export type AssignmentType =
  | 'homework' | 'quiz' | 'exam' | 'project' | 'recitation' | 'participation';

export interface Assignment {
  id: number;
  class_id: number;
  name: string;
  assignment_type: AssignmentType;
  max_score: number;
  due_date: string | null;
  instructions: string | null;
  graded_count?: string;
}

export interface RosterEntry {
  student_id: number;
  first_name: string;
  last_name: string;
  grade_id: number | null;
  score: number | null;
  comments: string | null;
  percentage: number | null;
}

export interface Grade {
  id: number;
  student_id: number;
  class_id: number;
  assignment_id: number | null;
  assignment_name: string;
  assignment_type: string;
  score: number;
  max_score: number;
  percentage: number;
  comments: string | null;
  first_name?: string;
  last_name?: string;
  class_name?: string;
  subject?: string;
}

export interface GradeStatistics {
  total_grades: string;
  average_percentage: string | null;
  highest: string | null;
  lowest: string | null;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface AttendanceRecord {
  id: number;
  student_id: number;
  class_id: number;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
}
