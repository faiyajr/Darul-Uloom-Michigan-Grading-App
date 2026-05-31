import React, { useEffect, useState, useCallback, FormEvent } from 'react';
import { AxiosError } from 'axios';
import { useAuth } from '../context/AuthContext';
import { usersAPI, classesAPI } from '../services/api';
import { User, ClassItem } from '../types';
import '../styles/Admin.css';

type Tab = 'users' | 'classes' | 'enroll';

const emptyUser = {
  first_name: '', last_name: '', email: '', password: '',
  role: 'student', phone: '', parent_id: '',
};

const emptyClass = {
  name: '', subject: '', schedule: '', teacher_id: '',
};

const Admin = () => {
  const { user } = useAuth();
  const [tab, setTab] = useState<Tab>('users');
  const [users, setUsers] = useState<User[]>([]);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [msg, setMsg] = useState('');

  const [userForm, setUserForm] = useState({ ...emptyUser });
  const [classForm, setClassForm] = useState({ ...emptyClass });
  const [enrollForm, setEnrollForm] = useState({ student_id: '', class_id: '' });

  const loadAll = useCallback(async (): Promise<void> => {
    try {
      const u = await usersAPI.getAll();
      setUsers(u.data);
      const c = await classesAPI.getAll();
      setClasses(c.data);
    } catch (err) {
      console.error(err);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const teachers = users.filter((u) => u.role === 'teacher');
  const students = users.filter((u) => u.role === 'student');
  const parents = users.filter((u) => u.role === 'parent');

  const flash = (text: string): void => {
    setMsg(text);
    setTimeout(() => setMsg(''), 3000);
  };

  const handleError = (err: unknown): void => {
    const axiosErr = err as AxiosError<{ message: string }>;
    flash(axiosErr.response?.data?.message || 'Something went wrong');
  };

  const submitUser = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = { ...userForm };
      if (!payload.parent_id) delete payload.parent_id;
      await usersAPI.create(payload);
      flash(`Created ${userForm.role}: ${userForm.first_name} ${userForm.last_name}`);
      setUserForm({ ...emptyUser });
      loadAll();
    } catch (err) {
      handleError(err);
    }
  };

  const submitClass = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    try {
      const payload: Record<string, unknown> = { ...classForm };
      if (!payload.teacher_id) delete payload.teacher_id;
      else payload.teacher_id = Number(payload.teacher_id);
      await classesAPI.create(payload);
      flash(`Created class: ${classForm.name}`);
      setClassForm({ ...emptyClass });
      loadAll();
    } catch (err) {
      handleError(err);
    }
  };

  const submitEnroll = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    try {
      await classesAPI.enroll({
        student_id: Number(enrollForm.student_id),
        class_id: Number(enrollForm.class_id),
      });
      flash('Student enrolled');
      setEnrollForm({ student_id: '', class_id: '' });
    } catch (err) {
      handleError(err);
    }
  };

  const removeUser = async (id: number): Promise<void> => {
    if (!window.confirm('Delete this user? This cannot be undone.')) return;
    try {
      await usersAPI.remove(id);
      loadAll();
    } catch (err) {
      handleError(err);
    }
  };

  if (user?.role !== 'admin') {
    return <div className="page"><p>Admin access only.</p></div>;
  }

  return (
    <div className="page">
      <h1>Admin Panel</h1>
      {msg && <div className="admin-flash">{msg}</div>}

      <div className="tabs">
        <button className={tab === 'users' ? 'tab active' : 'tab'} onClick={() => setTab('users')}>Users</button>
        <button className={tab === 'classes' ? 'tab active' : 'tab'} onClick={() => setTab('classes')}>Classes</button>
        <button className={tab === 'enroll' ? 'tab active' : 'tab'} onClick={() => setTab('enroll')}>Enroll</button>
      </div>

      {tab === 'users' && (
        <>
          <form className="admin-form" onSubmit={submitUser}>
            <h3>Create User</h3>
            <div className="admin-grid">
              <input placeholder="First name" required value={userForm.first_name}
                onChange={(e) => setUserForm({ ...userForm, first_name: e.target.value })} />
              <input placeholder="Last name" required value={userForm.last_name}
                onChange={(e) => setUserForm({ ...userForm, last_name: e.target.value })} />
              <input type="email" placeholder="Email" required value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} />
              <input type="text" placeholder="Password" required value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} />
              <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}>
                <option value="student">Student</option>
                <option value="teacher">Teacher</option>
                <option value="parent">Parent</option>
                <option value="admin">Admin</option>
              </select>
              <input placeholder="Phone (optional)" value={userForm.phone}
                onChange={(e) => setUserForm({ ...userForm, phone: e.target.value })} />
              {userForm.role === 'student' && (
                <select value={userForm.parent_id}
                  onChange={(e) => setUserForm({ ...userForm, parent_id: e.target.value })}>
                  <option value="">Link parent (optional)</option>
                  {parents.map((p) => (
                    <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>
                  ))}
                </select>
              )}
            </div>
            <button type="submit" className="btn-primary">Create User</button>
          </form>

          <h3>All Users ({users.length})</h3>
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Email</th><th>Role</th><th>Phone</th><th></th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.first_name} {u.last_name}</td>
                  <td>{u.email}</td>
                  <td><span className="type-badge">{u.role}</span></td>
                  <td>{u.phone || '—'}</td>
                  <td>
                    {u.id !== user.id && (
                      <button className="btn-delete" onClick={() => removeUser(u.id)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === 'classes' && (
        <>
          <form className="admin-form" onSubmit={submitClass}>
            <h3>Create Class</h3>
            <div className="admin-grid">
              <input placeholder="Class name" required value={classForm.name}
                onChange={(e) => setClassForm({ ...classForm, name: e.target.value })} />
              <input placeholder="Subject" value={classForm.subject}
                onChange={(e) => setClassForm({ ...classForm, subject: e.target.value })} />
              <input placeholder="Schedule (e.g. Mon-Fri 8-10am)" value={classForm.schedule}
                onChange={(e) => setClassForm({ ...classForm, schedule: e.target.value })} />
              <select value={classForm.teacher_id}
                onChange={(e) => setClassForm({ ...classForm, teacher_id: e.target.value })}>
                <option value="">Assign teacher (optional)</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.first_name} {t.last_name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="btn-primary">Create Class</button>
          </form>

          <h3>All Classes ({classes.length})</h3>
          <table className="data-table">
            <thead>
              <tr><th>Name</th><th>Subject</th><th>Schedule</th><th>Teacher</th></tr>
            </thead>
            <tbody>
              {classes.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.subject || '—'}</td>
                  <td>{c.schedule || '—'}</td>
                  <td>{c.teacher_first ? `${c.teacher_first} ${c.teacher_last}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {tab === 'enroll' && (
        <form className="admin-form" onSubmit={submitEnroll}>
          <h3>Enroll Student in Class</h3>
          <div className="admin-grid">
            <select required value={enrollForm.student_id}
              onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}>
              <option value="">Select student</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.first_name} {s.last_name}</option>
              ))}
            </select>
            <select required value={enrollForm.class_id}
              onChange={(e) => setEnrollForm({ ...enrollForm, class_id: e.target.value })}>
              <option value="">Select class</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary">Enroll</button>
        </form>
      )}
    </div>
  );
};

export default Admin;
