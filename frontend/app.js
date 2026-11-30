const API = '/api/tasks';

const form = document.getElementById('task-form');
const list = document.getElementById('task-list');
const empty = document.getElementById('empty');
const filter = document.getElementById('filter');
const search = document.getElementById('search');

const refreshBtn = document.getElementById('refresh-btn');

let tasks = [];
let tasksChart = null;
let barChart = null;
let isLoading = false;


// Charger les tâches depuis FastAPI
async function loadTasks() {
  if (isLoading) return;

  isLoading = true;
  refreshBtn.classList.add('loading');

  try {
    const response = await fetch(API);

    if (!response.ok) {
      throw new Error('Erreur API');
    }

    tasks = await response.json();

    render();
    updateCharts();

  } catch (error) {
    empty.textContent =
      'Impossible de contacter le serveur. Vérifiez Docker.';
    empty.classList.remove('hidden');

  } finally {
    isLoading = false;
    refreshBtn.classList.remove('loading');
  }
}


// Mettre à jour les statistiques
function updateStats() {
  const total = tasks.length;
  const done = tasks.filter(task => task.completed).length;
  const todo = total - done;

  const percentage = total === 0
    ? 0
    : Math.round((done / total) * 100);

  document.getElementById('total').textContent = total;
  document.getElementById('done').textContent = done;
  document.getElementById('todo').textContent = todo;
  document.getElementById('percentage').textContent = percentage + '%';

  document.getElementById('progress-label').textContent =
    percentage + '%';

  document.getElementById('progress-bar').style.width =
    percentage + '%';

  document.getElementById('task-counter').textContent =
    total + (total > 1 ? ' tâches' : ' tâche');
}


// Afficher la liste des tâches
function render() {
  updateStats();

  const searchText = search.value.trim().toLowerCase();

  const shown = tasks.filter(task => {
    const matchesFilter =
      filter.value === 'all' ||
      (filter.value === 'done' && task.completed) ||
      (filter.value === 'todo' && !task.completed);

    const matchesSearch =
      task.title.toLowerCase().includes(searchText) ||
      (task.description || '').toLowerCase().includes(searchText);

    return matchesFilter && matchesSearch;
  });

  list.innerHTML = '';

  empty.classList.toggle('hidden', shown.length !== 0);

  if (shown.length === 0) {
    empty.textContent = tasks.length === 0
      ? 'Aucune tâche pour le moment. Ajoutez-en une !'
      : 'Aucune tâche ne correspond à votre recherche.';
  }

  shown.forEach(task => {
    const element = document.createElement('article');
    element.className = 'task' +
      (task.completed ? ' completed' : '');

    const check = document.createElement('input');
    check.type = 'checkbox';
    check.className = 'check';
    check.checked = task.completed;
    check.setAttribute('aria-label', 'Marquer comme terminée');
    check.onchange = () => toggleTask(task.id);

    const content = document.createElement('div');
    content.className = 'content';

    const title = document.createElement('h3');
    title.textContent = task.title;
    content.append(title);

    if (task.description) {
      const description = document.createElement('p');
      description.textContent = task.description;
      content.append(description);
    }

    const status = document.createElement('span');
    status.className = 'task-status ' +
      (task.completed ? 'status-done' : 'status-todo');

    status.textContent = task.completed
      ? 'Terminée'
      : 'À faire';

    content.append(status);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const edit = document.createElement('button');
    edit.textContent = 'Modifier';
    edit.className = 'edit-btn';
    edit.onclick = () => editTask(task);

    const remove = document.createElement('button');
    remove.textContent = 'Supprimer';
    remove.className = 'delete';
    remove.onclick = () => removeTask(task.id);

    actions.append(edit, remove);
    element.append(check, content, actions);
    list.append(element);
  });
}


// Initialiser et actualiser les graphiques
function updateCharts() {
  if (typeof Chart === 'undefined') {
    console.warn('Chart.js ne peut pas être chargé.');
    return;
  }

  const done = tasks.filter(task => task.completed).length;
  const todo = tasks.length - done;

  // Graphique Doughnut
  if (!tasksChart) {
    tasksChart = new Chart(
      document.getElementById('tasksChart'),
      {
        type: 'doughnut',

        data: {
          labels: ['Terminées', 'À faire'],

          datasets: [{
            data: [done, todo],
            backgroundColor: ['#a51d50', '#f2a6c4'],
            borderColor: '#ffffff',
            borderWidth: 4,
            hoverOffset: 8
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              position: 'bottom',
              labels: {
                usePointStyle: true,
                padding: 20
              }
            }
          }
        }
      }
    );

  } else {
    tasksChart.data.datasets[0].data = [done, todo];
    tasksChart.update();
  }


  // Graphique Bar
  if (!barChart) {
    barChart = new Chart(
      document.getElementById('barChart'),
      {
        type: 'bar',

        data: {
          labels: ['Total', 'Terminées', 'À faire'],

          datasets: [{
            label: 'Nombre de tâches',
            data: [tasks.length, done, todo],
            backgroundColor: ['#a51d50', '#d94b80', '#f2a6c4'],
            borderRadius: 8,
            maxBarThickness: 55
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          scales: {
            y: {
              beginAtZero: true,
              ticks: {
                precision: 0
              }
            }
          },

          plugins: {
            legend: {
              display: false
            }
          }
        }
      }
    );

  } else {
    barChart.data.datasets[0].data = [
      tasks.length,
      done,
      todo
    ];

    barChart.update();
  }
}


// Ajouter une tâche
form.addEventListener('submit', async event => {
  event.preventDefault();

  const title = document.getElementById('title').value.trim();
  const description =
    document.getElementById('description').value.trim();

  if (!title) return;

  try {
    const response = await fetch(API, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ title, description })
    });

    if (!response.ok) {
      throw new Error('Erreur ajout');
    }

    form.reset();
    await loadTasks();

  } catch (error) {
    alert('Erreur lors de l’ajout de la tâche.');
  }
});


// Terminer ou réactiver une tâche
async function toggleTask(id) {
  try {
    const response = await fetch(`${API}/${id}/toggle`, {
      method: 'PATCH'
    });

    if (!response.ok) throw new Error();

    await loadTasks();

  } catch (error) {
    alert('Impossible de modifier le statut.');
  }
}


// Modifier une tâche
async function editTask(task) {
  const title = prompt('Nouveau titre :', task.title);

  if (title === null) return;

  if (!title.trim()) {
    alert('Le titre est obligatoire.');
    return;
  }

  const description = prompt(
    'Nouvelle description :',
    task.description || ''
  );

  if (description === null) return;

  try {
    const response = await fetch(`${API}/${task.id}`, {
      method: 'PUT',

      headers: {
        'Content-Type': 'application/json'
      },

      body: JSON.stringify({
        title: title.trim(),
        description,
        completed: task.completed
      })
    });

    if (!response.ok) throw new Error();

    await loadTasks();

  } catch (error) {
    alert('Erreur lors de la modification.');
  }
}


// Supprimer une tâche
async function removeTask(id) {
  if (!confirm('Voulez-vous vraiment supprimer cette tâche ?')) {
    return;
  }

  try {
    const response = await fetch(`${API}/${id}`, {
      method: 'DELETE'
    });

    if (!response.ok) throw new Error();

    await loadTasks();

  } catch (error) {
    alert('Erreur lors de la suppression.');
  }
}


// Recherche instantanée
search.addEventListener('input', render);


// Filtrage des tâches
filter.addEventListener('change', render);


// Actualisation manuelle
refreshBtn.addEventListener('click', loadTasks);


// Chargement initial
loadTasks();


// Actualisation automatique toutes les 10 secondes
setInterval(loadTasks, 10000);
