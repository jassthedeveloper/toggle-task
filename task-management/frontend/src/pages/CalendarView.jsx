import { useState, useEffect, useMemo } from 'react';
import { useToast } from '../context/ToastContext';
import api from '../api';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

const priorityDot = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };

const Calendar = () => {
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [today] = useState(new Date());
  const [current, setCurrent] = useState({ year: new Date().getFullYear(), month: new Date().getMonth() });
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    api.get('/tasks').then(r => setTasks(r.data.tasks || [])).catch(() => addToast('Failed to load tasks','error')).finally(() => setLoading(false));
  }, []);

  const daysInMonth = useMemo(() => {
    const { year, month } = current;
    const first = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    return { first, total };
  }, [current]);

  const tasksByDay = useMemo(() => {
    const map = {};
    tasks.forEach(t => {
      if (!t.due_date) return;
      const d = new Date(t.due_date);
      if (d.getFullYear() === current.year && d.getMonth() === current.month) {
        const day = d.getDate();
        if (!map[day]) map[day] = [];
        map[day].push(t);
      }
    });
    return map;
  }, [tasks, current]);

  const prevMonth = () => setCurrent(c => {
    if (c.month === 0) return { year: c.year - 1, month: 11 };
    return { year: c.year, month: c.month - 1 };
  });
  const nextMonth = () => setCurrent(c => {
    if (c.month === 11) return { year: c.year + 1, month: 0 };
    return { year: c.year, month: c.month + 1 };
  });
  const goToday = () => setCurrent({ year: today.getFullYear(), month: today.getMonth() });

  const cells = [];
  for (let i = 0; i < daysInMonth.first; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth.total; d++) cells.push(d);

  const isToday = (d) => d === today.getDate() && current.month === today.getMonth() && current.year === today.getFullYear();

  const selectedTasks = selected ? (tasksByDay[selected] || []) : [];

  return (
    <div className="calendar-page">
      <div className="dashboard-header">
        <div>
          <h2>Calendar</h2>
          <p className="subtitle">View tasks by due date across the month</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="btn-secondary" onClick={prevMonth}>‹</button>
          <span className="cal-month-label">{MONTHS[current.month]} {current.year}</span>
          <button className="btn-secondary" onClick={nextMonth}>›</button>
          <button className="btn-primary" onClick={goToday}>Today</button>
        </div>
      </div>

      {loading ? (
        <div className="loading-skeleton" style={{ height: 500 }} />
      ) : (
        <div className="cal-layout">
          <div className="cal-wrap task-card" style={{ padding: 0, overflow: 'hidden', flex: 1 }}>
            <div className="cal-grid-header">
              {DAYS.map(d => <div key={d} className="cal-day-name">{d}</div>)}
            </div>
            <div className="cal-grid">
              {cells.map((day, i) => (
                <div
                  key={i}
                  className={`cal-cell ${day ? 'cal-cell-active' : ''} ${isToday(day) ? 'cal-today' : ''} ${selected === day ? 'cal-selected' : ''}`}
                  onClick={() => day && setSelected(selected === day ? null : day)}
                >
                  {day && (
                    <>
                      <span className="cal-date-num">{day}</span>
                      <div className="cal-dots">
                        {(tasksByDay[day] || []).slice(0, 3).map(t => (
                          <span key={t.id} className="cal-dot" style={{ background: priorityDot[t.priority] }} title={t.title} />
                        ))}
                        {(tasksByDay[day] || []).length > 3 && (
                          <span className="cal-more">+{tasksByDay[day].length - 3}</span>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          {selected && (
            <div className="cal-detail task-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>
                  {MONTHS[current.month]} {selected}
                </h3>
                <button className="btn-icon" onClick={() => setSelected(null)}>✕</button>
              </div>
              {selectedTasks.length === 0 ? (
                <div style={{ color: 'var(--text-muted)', fontSize: '0.875rem', textAlign: 'center', padding: '2rem 0' }}>
                  No tasks due this day
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {selectedTasks.map(t => (
                    <div key={t.id} className="cal-task-item">
                      <div className="cal-task-dot" style={{ background: priorityDot[t.priority] }} />
                      <div>
                        <p className="cal-task-title">{t.title}</p>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.25rem' }}>
                          <span className={`status-badge ${t.status}`}>{t.status}</span>
                          <span className={`priority-badge ${t.priority}`}>{t.priority}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="cal-legend">
        {Object.entries(priorityDot).map(([p, c]) => (
          <span key={p} className="cal-legend-item">
            <span className="cal-dot" style={{ background: c }} /> {p} priority
          </span>
        ))}
        <span className="cal-legend-item" style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
          Click a date to see tasks
        </span>
      </div>
    </div>
  );
};

export default Calendar;
