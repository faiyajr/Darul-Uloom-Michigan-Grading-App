import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { classesAPI, messagesAPI } from '../services/api';
import { ClassItem } from '../types';
import '../styles/Dashboard.css';

const Dashboard = () => {
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async (): Promise<void> => {
      try {
        const cls = await classesAPI.getAll();
        setClasses(cls.data);

        const unreadRes = await messagesAPI.unreadCount();
        setUnread(unreadRes.data.count);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [user]);

  if (loading) return <div className="page"><p>Loading...</p></div>;
  if (!user) return null;

  return (
    <div className="page">
      <h1>Welcome back, {user.first_name}!</h1>
      <p className="dashboard-subtitle">Here's an overview of your account.</p>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-value">{classes.length}</div>
          <div className="stat-label">
            {user.role === 'teacher' ? 'Classes Teaching' : 'Classes'}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-value">{unread}</div>
          <div className="stat-label">Unread Messages</div>
        </div>
      </div>

      <h2>Your Classes</h2>
      {classes.length === 0 ? (
        <p className="empty">No classes yet.</p>
      ) : (
        <div className="class-grid">
          {classes.map((c) => (
            <Link to={`/class/${c.id}`} key={c.id} className="class-card">
              <h3>{c.name}</h3>
              <p className="class-subject">{c.subject}</p>
              <p className="class-meta">{c.schedule}</p>
              {c.teacher_first && (
                <p className="class-teacher">
                  Teacher: {c.teacher_first} {c.teacher_last}
                </p>
              )}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
