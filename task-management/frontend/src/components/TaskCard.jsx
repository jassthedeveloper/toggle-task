const TaskCard = ({ task, isList = false }) => {
  
  const isOverdue = task.due_date && new Date(task.due_date) < new Date();
  
  if (isList) {
    // List view rendering
    return (
      <div className="task-row">
        <div className="task-row-main">
          <div className="task-row-id">#{task.id}</div>
          <div className="task-row-title">{task.title}</div>
        </div>
        <div className="task-row-meta">
          <span className={`status-badge ${task.status}`}>{task.status.replace('-', ' ')}</span>
          <span className={`priority-indicator ${task.priority}`} title={`Priority: ${task.priority}`}>
            {task.priority === 'high' ? '⬆️' : task.priority === 'medium' ? '➖' : '⬇️'}
          </span>
          <span className={`due-date ${isOverdue ? 'overdue' : ''}`}>
            {task.due_date ? new Date(task.due_date).toLocaleDateString() : '-'}
          </span>
          <span className="assignee-avatar" title={task.creator_name}>
            {task.creator_name?.charAt(0).toUpperCase()}
          </span>
        </div>
      </div>
    );
  }

  // Kanban view rendering
  return (
    <div className={`kanban-card priority-border-${task.priority}`}>
      <div className="card-top">
        <span className="task-id">#{task.id}</span>
        <span className={`priority-indicator ${task.priority}`} title={`Priority: ${task.priority}`}>
           {task.priority === 'high' ? '⬆️' : task.priority === 'medium' ? '➖' : '⬇️'}
        </span>
      </div>
      <h4 className="card-title">{task.title}</h4>
      <div className="card-bottom">
        <span className={`due-date ${isOverdue ? 'overdue' : ''}`}>
          {task.due_date ? '📅 ' + new Date(task.due_date).toLocaleDateString() : ''}
        </span>
        <span className="assignee-avatar" title={task.creator_name}>
          {task.creator_name?.charAt(0).toUpperCase()}
        </span>
      </div>
    </div>
  );
};

export default TaskCard;