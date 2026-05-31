import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { format } from 'date-fns';
import { useAuth } from '../context/AuthContext';
import { classesAPI, attendanceAPI } from '../services/api';
import { ClassItem, Student, AttendanceStatus } from '../types';
import '../styles/ClassDetails.css';

const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'excused'];

const ClassDetails = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [cls, setCls] = useState<ClassItem | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [tab, setTab] = useState<'students' | 'attendance'>('students');
  const [date, setDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [attendance, setAttendance] = useState<Record<number, AttendanceStatus>>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const canManage = user?.role === 'teacher' || user?.role === 'admin';

  const loadAttendance = useCallback(async (): Promise<void> => {
    if (!id) return;
    try {
      const res = await attendanceAPI.getByClassDate(id, date);
      const map: Record<number, AttendanceStatus> = {};
      res.data.forEach((a) => { map[a.student_id] = a.status; });
      setAttendance(map);
    } catch (err) {
      console.error(err);
    }
  }, [id, date]);

  useEffect(() => {
    const load = async (): Promise<void> => {
      if (!id) return;
      try {
        const c = await classesAPI.getById(id);
        setCls(c.data);
        const s = await classesAPI.getStudents(id);
        setStudents(s.data);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, [id]);

  useEffect(() => {
    if (tab === 'attendance') loadAttendance();
  }, [tab, loadAttendance]);

  const setStatus = (studentId: number, status: AttendanceStatus): void => {
    setAttendance((prev) => ({ ...prev, [studentId]: status }));
  };

  const saveAttendance = async (): Promise<void> => {
    if (!id) return;
    setSaving(true);
    setMessage('');
    try {
      const records = students.map((s) => ({
        student_id: s.id,
        class_id: Number(id),
        date,
        status: attendance[s.id] || 'present',
      }));
      await attendanceAPI.mark(records);
      setMessage('Attendance saved!');
    } catch (err) {
      setMessage('Error saving attendance');
    } finally {
      setSaving(false);
    }
  };

  if (!cls) return <div className="page"><p>Loading...</p></div>;

  return (
    <div className="page">
      <h1>{cls.name}</h1>
      <p className="class-detail-meta">
        {cls.subject} · {cls.schedule}
      </p>

      <div className="tabs">
        <button className={tab === 'students' ? 'tab active' : 'tab'} onClick={() => setTab('students')}>
          Students ({students.length})
        </button>
        {canManage && (
          <button className={tab === 'attendance' ? 'tab active' : 'tab'} onClick={() => setTab('attendance')}>
            Attendance
          </button>
        )}
      </div>

      {tab === 'students' && (
        <table className="data-table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Enrolled</th></tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id}>
                <td>{s.first_name} {s.last_name}</td>
                <td>{s.email}</td>
                <td>{format(new Date(s.enrolled_at), 'MMM d, yyyy')}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {tab === 'attendance' && canManage && (
        <div>
          <div className="attendance-controls">
            <label>Date: </label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            <button className="btn-primary" onClick={saveAttendance} disabled={saving}>
              {saving ? 'Saving...' : 'Save Attendance'}
            </button>
            {message && <span className="save-message">{message}</span>}
          </div>
          <table className="data-table">
            <thead>
              <tr><th>Student</th><th>Status</th></tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.first_name} {s.last_name}</td>
                  <td>
                    <div className="status-buttons">
                      {STATUSES.map((st) => (
                        <button
                          key={st}
                          className={`status-btn ${attendance[s.id] === st ? 'selected ' + st : ''}`}
                          onClick={() => setStatus(s.id, st)}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ClassDetails;
