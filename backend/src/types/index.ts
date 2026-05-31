// Shared domain types for the Darul Uloom Michigan backend.

export type Role = 'admin' | 'teacher' | 'student' | 'parent';

export interface User {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  password?: string; // omitted when returned to clients
  role: Role;
  phone: string | null;
  parent_id: number | null;
  created_at: Date;
  updated_at: Date;
}

export interface Class {
  id: number;
  name: string;
  description: string | null;
  subject: string | null;
  teacher_id: number | null;
  schedule: string | null;
  created_at: Date;
  updated_at: Date;
}

export interface Enrollment {
  id: number;
  student_id: number;
  class_id: number;
  enrolled_at: Date;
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
  created_by: number | null;
  created_at: Date;
  updated_at: Date;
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
  graded_by: number | null;
  created_at: Date;
  updated_at: Date;
}

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export interface Attendance {
  id: number;
  student_id: number;
  class_id: number;
  date: string;
  status: AttendanceStatus;
  notes: string | null;
  marked_by: number | null;
  created_at: Date;
}

export interface Message {
  id: number;
  sender_id: number;
  recipient_id: number;
  subject: string | null;
  body: string;
  is_read: boolean;
  created_at: Date;
}

// The payload we sign into a JWT and attach to authenticated requests.
export interface JwtPayload {
  id: number;
  role: Role;
  email: string;
}
