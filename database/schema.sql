-- Darul Uloom Michigan - Database Schema
-- PostgreSQL

-- Drop existing tables (clean slate)
DROP TABLE IF EXISTS messages CASCADE;
DROP TABLE IF EXISTS attendance CASCADE;
DROP TABLE IF EXISTS grades CASCADE;
DROP TABLE IF EXISTS assignments CASCADE;
DROP TABLE IF EXISTS enrollments CASCADE;
DROP TABLE IF EXISTS classes CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- USERS
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('admin', 'teacher', 'student', 'parent')),
    phone VARCHAR(20),
    parent_id INTEGER REFERENCES users(id) ON DELETE SET NULL, -- links a student to a parent
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- CLASSES
CREATE TABLE classes (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    subject VARCHAR(100),
    teacher_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
    schedule VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ENROLLMENTS (many-to-many between students and classes)
CREATE TABLE enrollments (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, class_id)
);

-- GRADES
-- ASSIGNMENTS (created once per class, then graded for each student)
CREATE TABLE assignments (
    id SERIAL PRIMARY KEY,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    assignment_type VARCHAR(50) DEFAULT 'homework', -- homework, quiz, exam, project, recitation, participation
    max_score NUMERIC(6,2) NOT NULL DEFAULT 100,
    due_date DATE,
    instructions TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE grades (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    assignment_id INTEGER REFERENCES assignments(id) ON DELETE CASCADE, -- set when graded via an assignment
    assignment_name VARCHAR(200) NOT NULL,
    assignment_type VARCHAR(50) DEFAULT 'homework', -- homework, quiz, exam, project, participation
    score NUMERIC(6,2) NOT NULL,
    max_score NUMERIC(6,2) NOT NULL DEFAULT 100,
    percentage NUMERIC(5,2) GENERATED ALWAYS AS (
        CASE WHEN max_score > 0 THEN (score / max_score) * 100 ELSE 0 END
    ) STORED,
    comments TEXT,
    graded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, assignment_id)
);

-- ATTENDANCE
CREATE TABLE attendance (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status VARCHAR(20) NOT NULL CHECK (status IN ('present', 'absent', 'late', 'excused')),
    notes TEXT,
    marked_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, class_id, date)
);

-- MESSAGES
CREATE TABLE messages (
    id SERIAL PRIMARY KEY,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    recipient_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    subject VARCHAR(255),
    body TEXT NOT NULL,
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance
CREATE INDEX idx_grades_student ON grades(student_id);
CREATE INDEX idx_grades_class ON grades(class_id);
CREATE INDEX idx_grades_assignment ON grades(assignment_id);
CREATE INDEX idx_assignments_class ON assignments(class_id);
CREATE INDEX idx_attendance_student ON attendance(student_id);
CREATE INDEX idx_attendance_class_date ON attendance(class_id, date);
CREATE INDEX idx_messages_recipient ON messages(recipient_id);
CREATE INDEX idx_enrollments_class ON enrollments(class_id);

-- Seed data (password for all = "password123")
INSERT INTO users (first_name, last_name, email, password, role, phone) VALUES
('Admin', 'User', 'admin@darululoom.edu', '$2a$10$ar6Mkl9mtgE9J6rYF3xz8.JvNpMM1y5rzrizDxmbCKlpwcxThWcM2', 'admin', '999-999-9999'),
('Zillur', 'Rahman', 'teacher@darululoom.edu', '$2a$10$ar6Mkl9mtgE9J6rYF3xz8.JvNpMM1y5rzrizDxmbCKlpwcxThWcM2', 'teacher', '999-999-9999'),
('Faiyaj', 'Rahman', 'student@darululoom.edu', '$2a$10$ar6Mkl9mtgE9J6rYF3xz8.JvNpMM1y5rzrizDxmbCKlpwcxThWcM2', 'student', '999-999-9999'),
('Tamim', 'Uddin', 'parent@darululoom.edu', '$2a$10$ar6Mkl9mtgE9J6rYF3xz8.JvNpMM1y5rzrizDxmbCKlpwcxThWcM2', 'parent', '999-999-9999');

-- Link student (id 3) to parent (id 4)
UPDATE users SET parent_id = 4 WHERE id = 3;

INSERT INTO classes (name, description, subject, teacher_id, schedule) VALUES
('Hifz', 'Quran Memorization', 'Quran', 2, 'Mon-Fri 8:00-12:30 PM'),
('Nahw', 'Arabic Morphology and Grammer', 'Arabic', 2, 'Fri 9:30-11:30 PM');

INSERT INTO enrollments (student_id, class_id) VALUES (3, 1), (3, 2);

INSERT INTO assignments (class_id, name, assignment_type, max_score, due_date, created_by) VALUES
(1, 'Surah Al-Baqarah pp.1-5', 'Sabaq', 100, CURRENT_DATE - INTERVAL '3 days', 2),
(2, 'Nahw Exam 1', 'exam', 100, CURRENT_DATE - INTERVAL '1 day', 2);

INSERT INTO grades (student_id, class_id, assignment_id, assignment_name, assignment_type, score, max_score, graded_by) VALUES
(3, 1, 1, 'Surah Al-Baqarah pp.1-5', 'recitation', 92, 100, 2),
(3, 2, 2, 'Nahw Exam 1', 'exam', 85, 100, 2);

INSERT INTO attendance (student_id, class_id, date, status, marked_by) VALUES
(3, 1, CURRENT_DATE, 'present', 2),
(3, 2, CURRENT_DATE, 'late', 2);
