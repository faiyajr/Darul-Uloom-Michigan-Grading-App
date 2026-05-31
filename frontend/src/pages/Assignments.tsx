import React, { useEffect, useState, useCallback, FormEvent } from 'react';
import { format } from 'date-fns';
import { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { classesAPI, assignmentsAPI } from '../services/api';
import { ClassItem, Assignment, RosterEntry } from '../types';
import '../styles/Assignments.css';

interface AssignmentForm {
  name: string;
  assignment_type: string;
  max_score: number | string;
  due_date: string;
  instructions: string;
}

interface ScoreEntry {
  score: number | string;
  comments: string;
}

const emptyForm: AssignmentForm = {
  name: '', assignment_type: 'homework', max_score: 100, due_date: '', instructions: '',
};

const Assignments = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<AssignmentForm>(emptyForm);

  const [grading, setGrading] = useState<Assignment | null>(null);
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [scores, setScores] = useState<Record<number, ScoreEntry>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const canManage = user?.role === 'teacher' || user?.role === 'admin';

  useEffect(() => {
    classesAPI.getAll().then((res) => {
      setClasses(res.data);
      if (res.data.length > 0) setSelectedClass(String(res.data[0].id));
    });
  }, []);

  const loadAssignments = useCallback((): void => {
    if (!selectedClass) return;
    assignmentsAPI.getByClass(selectedClass).then((res) => setAssignments(res.data));
  }, [selectedClass]);

  useEffect(() => { loadAssignments(); }, [loadAssignments]);

  const handleCreate = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    try {
      await assignmentsAPI.create({ ...form, class_id: Number(selectedClass) });
      setShowForm(false);
      setForm(emptyForm);
      loadAssignments();
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      alert(axiosErr.response?.data?.message || 'Error creating assignment');
    }
  };

  const handleDelete = async (id: number): Promise<void> => {
    if (!window.confirm('Delete this assignment and all its grades?')) return;
    await assignmentsAPI.remove(id);
    if (grading && grading.id === id) setGrading(null);
    loadAssignments();
  };

  const openGrading = async (assignment: Assignment): Promise<void> => {
    setMessage('');
    const res = await assignmentsAPI.getRoster(assignment.id);
    setGrading(res.data.assignment);
    setRoster(res.data.roster);
    const initial: Record<number, ScoreEntry> = {};
    res.data.roster.forEach((r) => {
      initial[r.student_id] = { score: r.score ?? '', comments: r.comments ?? '' };
    });
    setScores(initial);
  };

  const setScore = (studentId: number, field: keyof ScoreEntry, value: string): void => {
    setScores((prev) => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: value },
    }));
  };

  const saveGrades = async (): Promise<void> => {
    if (!grading) return;
    setSaving(true);
    setMessage('');
    try {
      const grades = roster.map((r) => ({
        student_id: r.student_id,
        score: scores[r.student_id]?.score,
        comments: scores[r.student_id]?.comments,
      }));
      const res = await assignmentsAPI.gradeRoster(grading.id, { grades });
      setMessage(`Saved ${res.data.saved_count} grade(s).`);
      loadAssignments();
    } catch (err) {
      setMessage('Error saving grades');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <h1>Assignments</h1>

      <div className="assignments-controls">
        <select value={selectedClass} onChange={(e) => { setSelectedClass(e.target.value); setGrading(null); }}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {canManage && selectedClass && (
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ New Assignment'}
          </button>
        )}
      </div>

      {showForm && (
        <form className="assignment-form" onSubmit={handleCreate}>
          <input placeholder="Assignment name" required value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <select value={form.assignment_type} onChange={(e) => setForm({ ...form, assignment_type: e.target.value })}>
            <option value="homework">Homework</option>
            <option value="quiz">Quiz</option>
            <option value="exam">Exam</option>
            <option value="project">Project</option>
            <option value="recitation">Recitation</option>
            <option value="participation">Participation</option>
          </select>
          <input type="number" placeholder="Max score" value={form.max_score}
            onChange={(e) => setForm({ ...form, max_score: e.target.value })} />
          <input type="date" value={form.due_date}
            onChange={(e) => setForm({ ...form, due_date: e.target.value })} />
          <input placeholder="Instructions (optional)" value={form.instructions}
            onChange={(e) => setForm({ ...form, instructions: e.target.value })} />
          <button type="submit" className="btn-primary">Create</button>
        </form>
      )}

      <table className="data-table">
        <thead>
          <tr>
            <th>Assignment</th><th>Type</th><th>Max</th><th>Due</th><th>Graded</th>
            {canManage && <th></th>}
          </tr>
        </thead>
        <tbody>
          {assignments.map((a) => (
            <tr key={a.id}>
              <td>{a.name}</td>
              <td><span className="type-badge">{a.assignment_type}</span></td>
              <td>{a.max_score}</td>
              <td>{a.due_date ? format(new Date(a.due_date), 'MMM d, yyyy') : '—'}</td>
              <td>{a.graded_count} graded</td>
              {canManage && (
                <td className="row-actions">
                  <button className="btn-primary btn-sm" onClick={() => openGrading(a)}>Grade</button>
                  <button className="btn-delete" onClick={() => handleDelete(a.id)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {assignments.length === 0 && <p className="empty">No assignments yet.</p>}

      {grading && (
        <div className="grading-panel">
          <div className="grading-header">
            <h2>Grade: {grading.name}</h2>
            <span className="grading-max">out of {grading.max_score}</span>
            <button className="close-btn" onClick={() => setGrading(null)}>✕</button>
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Student</th><th>Score</th><th>Comments</th></tr>
            </thead>
            <tbody>
              {roster.map((r) => (
                <tr key={r.student_id}>
                  <td>{r.first_name} {r.last_name}</td>
                  <td>
                    <input
                      type="number"
                      className="score-input"
                      max={grading.max_score}
                      min="0"
                      value={scores[r.student_id]?.score ?? ''}
                      onChange={(e) => setScore(r.student_id, 'score', e.target.value)}
                    />
                  </td>
                  <td>
                    <input
                      className="comment-input"
                      placeholder="Optional"
                      value={scores[r.student_id]?.comments ?? ''}
                      onChange={(e) => setScore(r.student_id, 'comments', e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="grading-footer">
            <button className="btn-primary" onClick={saveGrades} disabled={saving}>
              {saving ? 'Saving...' : 'Save All Grades'}
            </button>
            {message && <span className="save-message">{message}</span>}
          </div>
        </div>
      )}
    </div>
  );
};

export default Assignments;
