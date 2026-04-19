function tokenize(input) {
  const s = String(input || '').trim();
  if (!s) return [];

  const tokens = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    if (ch === '(' || ch === ')' || ch === '=' || ch === ',' ) {
      tokens.push({ type: ch, value: ch });
      i += 1;
      continue;
    }
    if (ch === '~') {
      tokens.push({ type: '~', value: '~' });
      i += 1;
      continue;
    }
    if (ch === '"') {
      let j = i + 1;
      let val = '';
      while (j < s.length && s[j] !== '"') {
        val += s[j];
        j += 1;
      }
      if (j >= s.length) throw new Error('Unterminated string');
      tokens.push({ type: 'STRING', value: val });
      i = j + 1;
      continue;
    }
    // word
    let j = i;
    let val = '';
    while (j < s.length && /[A-Za-z0-9_\-]/.test(s[j])) {
      val += s[j];
      j += 1;
    }
    if (!val) throw new Error(`Unexpected character: ${ch}`);
    tokens.push({ type: 'WORD', value: val });
    i = j;
  }
  return tokens;
}

function parseJql(jql) {
  const tokens = tokenize(jql);
  let idx = 0;

  const peek = () => tokens[idx];
  const eat = (type, value) => {
    const t = tokens[idx];
    if (!t || t.type !== type || (value !== undefined && String(t.value).toLowerCase() !== String(value).toLowerCase())) {
      throw new Error(`Expected ${type}${value ? `(${value})` : ''}`);
    }
    idx += 1;
    return t;
  };

  // Supported: clauses joined by AND only.
  // clause forms:
  // - project = KEY
  // - status in (A,B)  (status names)
  // - type = bug|task|story|epic
  // - priority = low|medium|high
  // - assignee = me|<email>
  // - text ~ "foo"

  const clauses = [];
  while (idx < tokens.length) {
    const fieldTok = eat('WORD');
    const field = fieldTok.value.toLowerCase();

    if (field === 'project') {
      eat('=');
      const v = eat('WORD').value.toUpperCase();
      clauses.push({ op: 'project_eq', value: v });
    } else if (field === 'type') {
      eat('=');
      const v = eat('WORD').value.toLowerCase();
      clauses.push({ op: 'type_eq', value: v });
    } else if (field === 'priority') {
      eat('=');
      const v = eat('WORD').value.toLowerCase();
      clauses.push({ op: 'priority_eq', value: v });
    } else if (field === 'assignee') {
      eat('=');
      const v = eat('WORD').value;
      clauses.push({ op: 'assignee_eq', value: v });
    } else if (field === 'status') {
      // status in (...)
      const opTok = eat('WORD');
      if (opTok.value.toLowerCase() !== 'in') throw new Error('Only status in (...) supported');
      eat('(');
      const values = [];
      while (true) {
        const t = peek();
        if (!t) throw new Error('Expected status value');
        if (t.type === 'WORD') values.push(eat('WORD').value);
        else if (t.type === 'STRING') values.push(eat('STRING').value);
        else throw new Error('Expected status value');
        if (peek() && peek().type === ',') {
          eat(',');
          continue;
        }
        break;
      }
      eat(')');
      clauses.push({ op: 'status_in', values });
    } else if (field === 'text') {
      eat('~');
      const v = eat('STRING').value;
      clauses.push({ op: 'text_contains', value: v });
    } else {
      throw new Error(`Unsupported field: ${field}`);
    }

    if (idx < tokens.length) {
      const join = eat('WORD').value.toLowerCase();
      if (join !== 'and') throw new Error('Only AND is supported');
    }
  }

  return clauses;
}

function buildSqlFromClauses({ clauses, org_id, user, enforceMembership = true }) {
  const where = ['i.org_id = $1'];
  const params = [org_id];
  let p = params.length + 1;

  // Membership enforcement: non-org-admin sees only projects they are a member of.
  if (enforceMembership && user?.role !== 'admin') {
    where.push(`EXISTS (
      SELECT 1 FROM project_members pm
      WHERE pm.project_id = i.project_id AND pm.org_id = i.org_id AND pm.user_id = $${p}
    )`);
    params.push(user.id);
    p += 1;
  }

  for (const c of clauses) {
    if (c.op === 'project_eq') {
      where.push(`p.key = $${p}`);
      params.push(c.value);
      p += 1;
    } else if (c.op === 'type_eq') {
      where.push(`i.type = $${p}`);
      params.push(c.value);
      p += 1;
    } else if (c.op === 'priority_eq') {
      where.push(`i.priority = $${p}`);
      params.push(c.value);
      p += 1;
    } else if (c.op === 'assignee_eq') {
      const v = String(c.value).toLowerCase();
      if (v === 'me') {
        where.push(`i.assignee_id = $${p}`);
        params.push(user.id);
        p += 1;
      } else {
        // assignee by email
        where.push(`EXISTS (SELECT 1 FROM users u WHERE u.id = i.assignee_id AND lower(u.email) = $${p} AND u.org_id = i.org_id)`);
        params.push(v);
        p += 1;
      }
    } else if (c.op === 'status_in') {
      where.push(`ws.name = ANY($${p}::text[])`);
      params.push(c.values);
      p += 1;
    } else if (c.op === 'text_contains') {
      where.push(`(i.summary ILIKE $${p} OR COALESCE(i.description,'') ILIKE $${p})`);
      params.push(`%${c.value}%`);
      p += 1;
    }
  }

  const sql = `
    SELECT i.issue_key, i.type, i.summary, i.priority, i.created_at, i.updated_at,
           p.key AS project_key, p.name AS project_name,
           ws.name AS status_name
    FROM issues i
    JOIN projects p ON p.id = i.project_id
    LEFT JOIN workflow_statuses ws ON ws.id = i.status_id
    WHERE ${where.join(' AND ')}
    ORDER BY i.updated_at DESC
    LIMIT 200
  `;

  return { sql, params };
}

module.exports = { parseJql, buildSqlFromClauses };

