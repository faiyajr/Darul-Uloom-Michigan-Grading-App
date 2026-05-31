import React, { useEffect, useState, useCallback, FormEvent } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { classesAPI, gradesAPI } from '../services/api';
import { ClassItem, Student, Grade, GradeStatistics } from '../types';
import '../styles/Grades.css';

interface GradeForm {
  student_id: string;
  assignment_name: string;
  assignment_type: string;
  score: string;
  max_score: number | string;
}

const emptyForm: GradeForm = {
  student_id: '', assignment_name: '', assignment_type: 'homework', score: '', max_score: 100,
};

const Grades = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [selectedClass, setSelectedClass] = useState('');
  const [grades, setGrades] = useState<Grade[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<GradeStatistics | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<GradeForm>(emptyForm);

  const canManage = user?.role === 'teacher' || user?.role === 'admin';

  useEffect(() => {
    classesAPI.getAll().then((res) => {
      setClasses(res.data);
      if (res.data.length > 0) setSelectedClass(String(res.data[0].id));
    });
  }, []);

  const loadClassData = useCallback(async (): Promise<void> => {
    if (!selectedClass || !user) return;
    try {
      if (user.role === 'student') {
        const g = await gradesAPI.getByStudent(user.id);
        setGrades(g.data.filter((x) => String(x.class_id) === String(selectedClass)));
      } else {
        const g = await gradesAPI.getByClass(selectedClass);
        setGrades(g.data);
        const s = await classesAPI.getStudents(selectedClass);
        setStudents(s.data);
        const st = await gradesAPI.getStatistics(selectedClass);
        setStats(st.data.summary);
      }
    } catch (err) {
      console.error(err);
    }
  }, [selectedClass, user]);

  useEffect(() => { loadClassData(); }, [loadClassData]);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    try {
      await gradesAPI.create({ ...form, class_id: Number(selectedClass) });
      setShowForm(false);
      setForm(emptyForm);
      loadClassData();
    } catch (err) {
      const axiosErr = err as AxiosError<{ message: string }>;
      alert(axiosErr.response?.data?.message || 'Error creating grade');
    }
  };

  const handleDelete = async (id: number): Promise<void> => {
    if (!window.confirm('Delete this grade?')) return;
    await gradesAPI.remove(id);
    loadClassData();
  };

  const chartData = grades.slice(0, 10).map((g) => ({
    name: g.assignment_name.slice(0, 12),
    percentage: Number(g.percentage),
  }));

  return (
    <div className="page">
      <h1>Grades</h1>

      <div className="grades-controls">
        <select value={selectedClass} onChange={(e) => setSelectedClass(e.target.value)}>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        {canManage && selectedClass && (
          <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Cancel' : '+ Add Grade'}
          </button>
        )}
      </div>

      {stats && Number(stats.total_grades) > 0 && (
        <div className="grades-stats">
          <div className="mini-stat"><span>{stats.average_percentage}%</span> Average</div>
          <div className="mini-stat"><span>{stats.highest}%</span> Highest</div>
          <div className="mini-stat"><span>{stats.lowest}%</span> Lowest</div>
          <div className="mini-stat"><span>{stats.total_grades}</span> Total</div>
        </div>
      )}

      {showForm && (
        <form className="grade-form" onSubmit={handleSubmit}>
          <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })}>
            <option value="">Select student</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
            ))}
          </select>
          <input placeholder="Assignment name" required value={form.assignment_name}
            onChange={(e) => setForm({ ...form, assignment_name: e.target.value })} />
          <select value={form.assignment_type} onChange={(e) => setForm({ ...form, assignment_type: e.target.value })}>
            <option value="homework">Homework</option>
            <option value="quiz">Quiz</option>
            <option value="exam">Exam</option>
            <option value="project">Project</option>
            <option value="recitation">Recitation</option>
            <option value="participation">Participation</option>
          </select>
          <input type="number" placeholder="Score" required value={form.score}
            onChange={(e) => setForm({ ...form, score: e.target.value })} />
          <input type="number" placeholder="Max" value={form.max_score}
            onChange={(e) => setForm({ ...form, max_score: e.target.value })} />
          <button type="submit" className="btn-primary">Save</button>
        </form>
      )}

      {chartData.length > 0 && (
        <div className="chart-container">
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Bar dataKey="percentage" fill="#1f7a5c" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <table className="data-table">
        <thead>
          <tr>
            {canManage && <th>Student</th>}
            <th>Assignment</th><th>Type</th><th>Score</th><th>%</th>
            {canManage && <th></th>}
          </tr>
        </thead>
        <tbody>
          {grades.map((g) => (
            <tr key={g.id}>
              {canManage && <td>{g.first_name} {g.last_name}</td>}
              <td>{g.assignment_name}</td>
              <td><span className="type-badge">{g.assignment_type}</span></td>
              <td>{g.score}/{g.max_score}</td>
              <td><strong>{Number(g.percentage).toFixed(1)}%</strong></td>
              {canManage && (
                <td>
                  <button className="btn-delete" onClick={() => handleDelete(g.id)}>Delete</button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      {grades.length === 0 && <p className="empty">No grades recorded yet.</p>}
    </div>
  );
};

export default Grades;
