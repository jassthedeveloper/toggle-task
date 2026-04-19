import { useState, useEffect, useMemo } from 'react';
import { useToast } from '../context/ToastContext';
import api from '../api';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const priorityColor = { high: '#ef4444', medium: '#f59e0b', low: '#10b981' };
const statusColor = { pending: '#f59e0b', 'in-progress': '#3b82f6', done: '#10b981' };

const Timeline = () => {
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/tasks').then(r => setTasks(r.data.tasks || []))
      .catch(() => addToast('Failed to load tasks', 'error'))
      .finally(() => setLoading(false));
  }, []);

  const tasksWithDates = useMemo(() =>
    tasks.filter(t => t.due_date).sort((a, b) => new Date(a.due_date) - new Date(b.due_date)),
    [tasks]
  );

  const today = new Date();
  const startDate = tasksWithDates.length
    ? new Date(Math.min(...tasksWithDates.map(t => new Date(t.created_at))))
    : new Date(today.getFullYear(), today.getMonth(), 1);
  const endDate = tasksWithDates.length
    ? new Date(Math.max(...tasksWithDates.map(t => new Date(t.due_date))))
    : new Date(today.getFullYear(), today.getMonth() + 2, 0);

  // Add padding
  startDate.setDate(1);
  endDate.setDate(endDate.getDate() + 7);

  const totalDays = Math.max(Math.ceil((endDate - startDate) / 86400000), 30);
  const dayWidth = 32; // px per day

  const posLeft = (date) => Math.max(0, Math.ceil((new Date(date) - startDate) / 86400000)) * dayWidth;
  const barWidth = (start, end) => Math.max(dayWidth, Math.ceil((new Date(end) - new Date(start)) / 86400000) * dayWidth);
  const todayLeft = Math.ceil((today - startDate) / 86400000) * dayWidth;

  // Build month header markers
  const months = [];
  const cur = new Date(startDate);
  while (cur <= endDate) {
    months.push({ label: `${MONTHS[cur.getMonth()]} ${cur.getFullYear()}`, left: posLeft(cur) });
    cur.setMonth(cur.getMonth() + 1);
    cur.setDate(1);
  }

  return (
    <div className="timeline-page">
      <div className="dashboard-header">
        <div>
          <h2>Timeline</h2>
          <p className="subtitle">Gantt-style view of tasks with due dates</p>
        </div>
      </div>

      {loading ? (
        <div className="loading-skeleton" style={{ height: 400 }} />
      ) : tasksWithDates.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>No tasks with due dates</h3>
          <p>Add due dates to your tasks to see them on the timeline.</p>
        </div>
      ) : (
        <div className="tl-wrap task-card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="tl-scroll">
            <div style={{ display: 'flex', minWidth: totalDays * dayWidth + 240 }}>

              {/* Row label column */}
              <div className="tl-labels">
                <div className="tl-header-cell">Task</div>
                {tasksWithDates.map(t => (
                  <div key={t.id} className="tl-label-row">
                    <span className="tl-dot" style={{ background: priorityColor[t.priority] }} />
                    <span className="tl-label-text">{t.title}</span>
                  </div>
                ))}
              </div>

              {/* Chart area */}
              <div style={{ flex: 1, position: 'relative', minWidth: totalDays * dayWidth }}>
                {/* Month headers */}
                <div className="tl-month-row">
                  {months.map((m, i) => (
                    <div key={i} className="tl-month-label" style={{ left: m.left }}>
                      {m.label}
                    </div>
                  ))}
                </div>

                {/* Today line */}
                {todayLeft >= 0 && (
                  <div className="tl-today-line" style={{ left: todayLeft }}>
                    <span className="tl-today-label">Today</span>
                  </div>
                )}

                {/* Task bars */}
                {tasksWithDates.map((t, i) => {
                  const left = posLeft(t.due_date) - dayWidth * 3; // estimate start 3 days before due
                  const width = dayWidth * 4;
                  const color = statusColor[t.status] || '#3b82f6';
                  return (
                    <div key={t.id} className="tl-row">
                      <div
                        className="tl-bar"
                        style={{
                          left: Math.max(0, posLeft(t.created_at || t.due_date)),
                          width: barWidth(t.created_at || t.due_date, t.due_date),
                          background: color,
                        }}
                        title={`${t.title} — due ${new Date(t.due_date).toLocaleDateString()}`}
                      >
                        <span className="tl-bar-label">{t.title}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Legend */}
          <div className="tl-legend">
            {Object.entries(statusColor).map(([s, c]) => (
              <span key={s} className="cal-legend-item">
                <span className="cal-dot" style={{ background: c }} />
                {s.replace('-', ' ')}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Timeline;
