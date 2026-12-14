// Public data.json is the sole source of this read-only workspace.
const stateLabels = {
  done: 'Doloženo', partial: 'Částečně doloženo', missing: 'Nedoloženo',
  progress: 'Rozpracováno', todo: 'K řešení', blocked: 'Blokováno',
  active: 'Otevřeno', critical: 'Kritické', high: 'Vysoké', normal: 'Běžné'
};
const label = value => stateLabels[value] || value || 'Neuvedeno';
const array = value => Array.isArray(value) ? value : [];
const item = (id, name, detail = '', status = 'info', extra = {}) =>
  ({ id, label: name, detail, status, ...extra });
const panel = (id, title, subtitle, items, footer) =>
  ({ id, title, subtitle, items, ...(footer ? { footer } : {}) });

export function buildWorkspace(data) {
  const project = data.project || {};
  const schoolsData = array(data.schools);
  const tasksData = array(data.tasks);
  const tasksById = new Map(tasksData.map(task => [task.id, task]));
  const pages = new Map();
  const scope = 'Dotační projekt 02_26_048 · šest škol';
  const snapshot = `Stav k ${project.asOf || 'neuvedeno'} · důkazy k ${project.evidenceAsOf || 'neuvedeno'}`;
  const taskLink = id => {
    const task = tasksById.get(id);
    return item(`link-${id}`, task?.title || id,
      task ? `${label(task.status)} · ${task.owner || 'Vlastník neuveden'} · ${task.due || 'Termín neuveden'}` : 'Odkazovaný úkol',
      task?.status || 'info', { target: `task:${id}`, taskId: id });
  };

  for (const task of tasksData) {
    const dueType = task.dueKind === 'official' ? 'Oficiální lhůta' :
      task.dueKind === 'internal' ? 'Interní termín' : 'Pracovní termín';
    pages.set(`task:${task.id}`, panel(`task:${task.id}`, task.title,
      `${label(task.status)} · ${task.phase || 'Úkol projektu'}`, [
        item('description', 'Zadání', task.description, task.status),
        item('owner', 'Odpovědnost', task.owner || 'Neuvedeno'),
        item('due', dueType, task.due || 'Neuvedeno'),
        item('evidence', 'Doložený stav', task.evidence || 'Důkaz neuveden', task.status),
        item('priority', 'Priorita', label(task.priority)),
        ...array(task.dependsOn).map(taskLink),
        ...(array(task.dependsOn).length ? [] : [item('dependencies', 'Závislosti', 'Žádné uvedené závislosti')]),
        ...schoolsData.filter(school => array(task.schoolIds).includes(school.id) || array(school.taskIds).includes(task.id))
          .map(school => item(`school-${school.id}`, school.name, school.role, 'info', { target: `school:${school.id}` }))
      ], snapshot));
  }

  for (const school of schoolsData) {
    const associatedIds = new Set([
      ...array(school.taskIds),
      ...tasksData.filter(task => array(task.schoolIds).includes(school.id)).map(task => task.id)
    ]);
    pages.set(`school:${school.id}`, panel(`school:${school.id}`, school.name, school.role || scope, [
      item('summary', 'Doložený stav školy', school.summary),
      item('analysis', 'Analýza školy', label(school.analysis), school.analysis),
      item('documents', 'Dokumenty školy – souhrnný stav', label(school.documents), school.documents),
      item('next-step', 'Další krok', school.nextStep),
      ...[...associatedIds].map(taskLink)
    ], `${snapshot} · Souhrnný stav dokumentů nevyjadřuje stav jednotlivých formulářů.`));
  }

  const schools = panel('schools', 'Šest škol', scope, schoolsData.map(school =>
    item(school.id, school.name,
      `Analýza: ${label(school.analysis)} · Dokumenty: ${label(school.documents)}. ${school.summary || ''}`,
      school.documents, { target: `school:${school.id}` })), snapshot);

  const timelineItems = [];
  for (const milestone of array(data.milestones)) {
    timelineItems.push(item(milestone.id, `${milestone.date} · ${milestone.title}`,
      `${milestone.kind === 'history' ? 'Historie' : 'Plán'} · ${milestone.summary || ''}`, milestone.status));
    timelineItems.push(...array(milestone.taskIds).map(id => ({ ...taskLink(id), id: `${milestone.id}-${id}` })));
  }
  for (const row of array(data.gantt?.rows)) {
    timelineItems.push(item(row.id, row.title, `${row.start} až ${row.end} · ${row.note || ''}`, row.status));
    timelineItems.push(...array(row.taskIds).map(id => ({ ...taskLink(id), id: `${row.id}-${id}` })));
  }
  const timeline = panel('timeline', 'Časová osa',
    `Interní cíl: ${project.internalDeadline || 'neuvedeno'} · Oficiální lhůta: ${project.officialDeadline || 'neuvedeno'}`,
    timelineItems, data.gantt?.note || 'Termíny samy nemění doložený stav.');

  const risksItems = [];
  for (const risk of array(data.risks)) {
    risksItems.push(item(risk.id, risk.title,
      `${label(risk.severity)} · Dopad: ${risk.impact || ''} Opatření: ${risk.mitigation || ''}`, risk.severity));
    risksItems.push(...array(risk.taskIds).map(id => ({ ...taskLink(id), id: `${risk.id}-${id}` })));
  }
  const risks = panel('risks', 'Rizika a opatření', scope, risksItems, snapshot);
  const workstreams = panel('workstreams', 'Oblasti připravenosti', 'Body z veřejného projektového přehledu',
    array(data.workstreams).map((stream, index) => item(`workstream-${index}`, stream.name,
      `${stream.earned}/${stream.max} bodů · ${stream.note || ''}`)),
    'Body jsou součástí manažerského odhadu projektu; nejsou procenty jednotlivých škol.');
  const tasks = panel('tasks', 'Všechny úkoly', `${tasksData.length} úkolů · ${scope}`,
    tasksData.map(task => taskLink(task.id)), snapshot);
  const home = panel('home', project.title || 'AI škola 360°', project.subtitle || scope, [
    item('project-status', 'Stav projektu', project.status),
    item('progress', `Připravenost ${project.progress ?? 'neuvedeno'}/100`, project.progressNote),
    item('dates', 'Termíny', `Interní cíl: ${project.internalDeadline || 'neuvedeno'} · Oficiální lhůta: ${project.officialDeadline || 'neuvedeno'}`),
    ...[schools, timeline, risks, workstreams, tasks].map(page =>
      item(`nav-${page.id}`, page.title, page.subtitle, 'info', { target: page.id })),
    ...schoolsData.map(school => item(`nav-school-${school.id}`, school.name, school.role, 'info', { target: `school:${school.id}` }))
  ], snapshot);
  for (const page of [home, schools, timeline, risks, workstreams, tasks]) pages.set(page.id, page);
  return { home, schools, timeline, risks, pages };
}
