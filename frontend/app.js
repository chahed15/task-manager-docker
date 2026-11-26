const API = '/api/tasks';
const form = document.getElementById('task-form');
const list = document.getElementById('task-list');
const empty = document.getElementById('empty');
const filter = document.getElementById('filter');
let tasks = [];

async function loadTasks(){
  try { const r=await fetch(API); if(!r.ok) throw new Error('API indisponible'); tasks=await r.json(); render(); }
  catch(e){ list.innerHTML='<p class="empty">Impossible de contacter le serveur. Vérifiez Docker.</p>'; }
}
function render(){
  document.getElementById('total').textContent=tasks.length;
  document.getElementById('done').textContent=tasks.filter(t=>t.completed).length;
  document.getElementById('todo').textContent=tasks.filter(t=>!t.completed).length;
  const shown=tasks.filter(t=>filter.value==='all'||(filter.value==='done'&&t.completed)||(filter.value==='todo'&&!t.completed));
  list.innerHTML=''; empty.classList.toggle('hidden',shown.length!==0);
  shown.forEach(t=>{
    const el=document.createElement('article'); el.className='task'+(t.completed?' completed':'');
    const check=document.createElement('input');check.type='checkbox';check.className='check';check.checked=t.completed;check.setAttribute('aria-label','Marquer comme terminée');check.onchange=()=>toggle(t.id);
    const content=document.createElement('div');content.className='content';
    const h=document.createElement('h3');h.textContent=t.title;content.append(h);
    if(t.description){const p=document.createElement('p');p.textContent=t.description;content.append(p)}
    const actions=document.createElement('div');actions.className='task-actions';
    const edit=document.createElement('button');edit.textContent='Modifier';edit.onclick=()=>editTask(t);
    const del=document.createElement('button');del.className='delete';del.textContent='Supprimer';del.onclick=()=>removeTask(t.id);
    actions.append(edit,del);el.append(check,content,actions);list.append(el);
  });
}
form.addEventListener('submit',async e=>{e.preventDefault();const title=document.getElementById('title').value.trim();const description=document.getElementById('description').value.trim();if(!title)return;const r=await fetch(API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,description})});if(r.ok){form.reset();await loadTasks()}else alert('Erreur lors de l’ajout');});
async function toggle(id){const r=await fetch(`${API}/${id}/toggle`,{method:'PATCH'});if(r.ok)loadTasks()}
async function editTask(t){const title=prompt('Nouveau titre :',t.title);if(title===null)return;if(!title.trim()){alert('Le titre est obligatoire');return;}const description=prompt('Nouvelle description :',t.description||'');if(description===null)return;const r=await fetch(`${API}/${t.id}`,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({title:title.trim(),description,completed:t.completed})});if(r.ok)loadTasks();else alert('Erreur de modification');}
async function removeTask(id){if(!confirm('Supprimer cette tâche ?'))return;const r=await fetch(`${API}/${id}`,{method:'DELETE'});if(r.ok)loadTasks()}
filter.addEventListener('change',render);loadTasks();
