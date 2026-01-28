const today = new Date();
const todayFormatted = today.toLocaleDateString('id-ID', {
  weekday: 'long',
  year: 'numeric',
  month: 'long',
  day: 'numeric'
});
document.getElementById("todayDate").innerText = todayFormatted;

// Load data from localStorage
let data = JSON.parse(localStorage.getItem("plannerData")) || {
  date: today.toISOString().split("T")[0],
  todos: [],
  reminders: [],
  recap: {}
};

// Variables for delete confirmation
let itemToDelete = null;
let deleteType = null;
let chartView = 'donut'; // 'donut' or 'mini'

// Initialize theme
initializeTheme();

// Reset daily data
if (data.date !== today.toISOString().split("T")[0]) {
  saveRecap();
  data.date = today.toISOString().split("T")[0];
  data.todos = [];
  data.reminders = [];
  saveData();
}

/* THEME FUNCTIONS */
function initializeTheme() {
  const savedTheme = localStorage.getItem('plannerTheme') || 'dark';
  if (savedTheme === 'light') {
    document.body.classList.add('light-theme');
    document.getElementById('themeToggle').innerHTML = '<i class="fas fa-sun"></i> Mode Terang';
  }
}

function toggleTheme() {
  const body = document.body;
  const themeToggle = document.getElementById('themeToggle');
  
  if (body.classList.contains('light-theme')) {
    body.classList.remove('light-theme');
    localStorage.setItem('plannerTheme', 'dark');
    themeToggle.innerHTML = '<i class="fas fa-moon"></i> Mode Gelap';
  } else {
    body.classList.add('light-theme');
    localStorage.setItem('plannerTheme', 'light');
    themeToggle.innerHTML = '<i class="fas fa-sun"></i> Mode Terang';
  }
  
  // Update chart colors
  updateChartColors();
}

/* MODAL FUNCTIONS */
function openTodoModal() {
  document.getElementById("todoModal").style.display = "flex";
  document.getElementById("todoTime").value = "";
  document.getElementById("todoActivity").value = "";
  document.getElementById("todoActivity").focus();
}

function openReminderModal() {
  document.getElementById("reminderModal").style.display = "flex";
  document.getElementById("reminderActivity").value = "";
  document.getElementById("reminderActivity").focus();
}

function closeModal() {
  document.getElementById("todoModal").style.display = "none";
  document.getElementById("reminderModal").style.display = "none";
}

function showConfirmModal(type, index) {
  deleteType = type;
  itemToDelete = index;
  
  let message = "";
  if (type === 'todo') {
    const todo = data.todos[index];
    message = `Yakin ingin menghapus aktivitas "${todo.activity}"?`;
  } else if (type === 'reminder') {
    const reminder = data.reminders[index];
    message = `Yakin ingin menghapus reminder "${reminder}"?`;
  }
  
  document.getElementById("confirmMessage").textContent = message;
  document.getElementById("confirmModal").style.display = "flex";
}

function closeConfirmModal() {
  document.getElementById("confirmModal").style.display = "none";
  itemToDelete = null;
  deleteType = null;
}

// Confirm delete handler
document.getElementById("confirmDelete").addEventListener("click", function() {
  if (deleteType === 'todo' && itemToDelete !== null) {
    data.todos.splice(itemToDelete, 1);
  } else if (deleteType === 'reminder' && itemToDelete !== null) {
    data.reminders.splice(itemToDelete, 1);
  }
  
  saveData();
  render();
  closeConfirmModal();
});

/* TODO FUNCTIONS */
function addTodo() {
  const time = document.getElementById("todoTime").value;
  const activity = document.getElementById("todoActivity").value.trim();

  if (!activity) {
    alert("Aktivitas belum diisi");
    document.getElementById("todoActivity").focus();
    return;
  }

  data.todos.push({
    time: time || "-",
    activity: activity,
    done: false,
    createdAt: new Date().toISOString()
  });
  
  closeModal();
  saveData();
  render();
  
  // Show success animation
  showSuccessAnimation('todo');
}

function toggleTodo(i) {
  data.todos[i].done = !data.todos[i].done;
  data.todos[i].completedAt = data.todos[i].done ? new Date().toISOString() : null;
  saveData();
  render();
  
  // Show animation if completed
  if (data.todos[i].done) {
    showCompletionAnimation(i);
  }
}

function deleteTodo(i) {
  showConfirmModal('todo', i);
}

function showSuccessAnimation(type) {
  const button = type === 'todo' ? document.querySelector('.btn-add') : document.querySelector('.btn-add:nth-of-type(2)');
  const originalText = button.innerHTML;
  
  button.innerHTML = '<i class="fas fa-check"></i> Berhasil!';
  button.style.background = 'linear-gradient(135deg, #4caf50, #2e7d32)';
  
  setTimeout(() => {
    button.innerHTML = originalText;
    button.style.background = '';
  }, 1500);
}

function showCompletionAnimation(index) {
  const todoRow = document.querySelector(`#todoTable tr:nth-child(${index + 1})`);
  if (todoRow) {
    todoRow.style.animation = 'pulse 1s';
    setTimeout(() => {
      todoRow.style.animation = '';
    }, 1000);
  }
}

/* REMINDER FUNCTIONS */
function addReminder() {
  const activity = document.getElementById("reminderActivity").value.trim();
  
  if (!activity) {
    alert("Reminder belum diisi");
    document.getElementById("reminderActivity").focus();
    return;
  }

  data.reminders.push(activity);
  closeModal();
  saveData();
  render();
  showSuccessAnimation('reminder');
}

function deleteReminder(i) {
  showConfirmModal('reminder', i);
}

/* RENDER FUNCTIONS */
function render() {
  renderTodoTable();
  renderReminderTable();
  updateTodoProgress();
  updateChart();
  updateFooterStats();
}

function renderTodoTable() {
  const todoTable = document.getElementById("todoTable");
  
  if (data.todos.length === 0) {
    todoTable.innerHTML = `
      <tr>
        <td colspan="4" class="empty-state">
          <i class="fas fa-clipboard-list"></i>
          <p>Belum ada aktivitas hari ini.</p>
          <p style="font-size: 0.9rem;">Tambahkan aktivitas pertama Anda!</p>
        </td>
      </tr>
    `;
    return;
  }
  
  todoTable.innerHTML = "";
  
  // Sort todos: completed last, then by time
  const sortedTodos = [...data.todos].sort((a, b) => {
    // Completed items go last
    if (a.done && !b.done) return 1;
    if (!a.done && b.done) return -1;
    
    // Then sort by time
    if (a.time !== "-" && b.time === "-") return -1;
    if (a.time === "-" && b.time !== "-") return 1;
    if (a.time !== "-" && b.time !== "-") {
      return a.time.localeCompare(b.time);
    }
    
    // Then by creation time
    return new Date(a.createdAt) - new Date(b.createdAt);
  });
  
  sortedTodos.forEach((t, i) => {
    const originalIndex = data.todos.findIndex(todo => 
      todo.time === t.time && todo.activity === t.activity
    );
    
    const rowClass = t.done ? "todo-done" : "";
    
    todoTable.innerHTML += `
      <tr class="${rowClass}">
        <td>
          <input type="checkbox" class="todo-checkbox" ${t.done ? "checked" : ""} 
                 onchange="toggleTodo(${originalIndex})" title="${t.done ? 'Selesai' : 'Belum selesai'}">
        </td>
        <td><span class="todo-time">${t.time}</span></td>
        <td class="todo-activity">${t.activity}</td>
        <td>
          <button class="delete-btn" onclick="deleteTodo(${originalIndex})" title="Hapus">
            <i class="fas fa-trash"></i>
          </button>
        </td>
      </tr>
    `;
  });
}

function renderReminderTable() {
  const reminderTable = document.getElementById("reminderTable");
  
  if (data.reminders.length === 0) {
    reminderTable.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-bell-slash"></i>
        <p>Belum ada reminder.</p>
        <p style="font-size: 0.9rem;">Tambahkan pengingat untuk diri sendiri!</p>
      </div>
    `;
    return;
  }
  
  reminderTable.innerHTML = "";
  
  data.reminders.forEach((r, i) => {
    reminderTable.innerHTML += `
      <div class="reminder-item">
        <div class="reminder-text">
          <i class="fas fa-quote-left" style="color: var(--accent-red); margin-right: 8px;"></i>
          ${r}
        </div>
        <button class="delete-btn" onclick="deleteReminder(${i})" title="Hapus">
          <i class="fas fa-trash"></i>
        </button>
      </div>
    `;
  });
}

function updateTodoProgress() {
  const total = data.todos.length;
  const done = data.todos.filter(t => t.done).length;
  const progress = total > 0 ? Math.round(done / total * 100) : 0;
  
  document.getElementById("todoProgress").textContent = `${done}/${total} selesai (${progress}%)`;
  
  const progressBar = document.getElementById("todoProgressBar");
  progressBar.style.width = `${progress}%`;
  
  // Change color based on progress
  if (progress === 100) {
    progressBar.style.background = "linear-gradient(to right, #4caf50, #2e7d32)";
  } else if (progress >= 70) {
    progressBar.style.background = "linear-gradient(to right, #8bc34a, #4caf50)";
  } else if (progress >= 40) {
    progressBar.style.background = "linear-gradient(to right, #ff9800, #ffc107)";
  } else {
    progressBar.style.background = "linear-gradient(to right, var(--accent-red), var(--accent-light-red))";
  }
}

/* CHART FUNCTIONS */
function saveRecap() {
  const total = data.todos.length;
  const done = data.todos.filter(t => t.done).length;
  data.recap[data.date] = total ? Math.round(done / total * 100) : 0;
}

function updateChart() {
  saveRecap();
  saveData();

  // Calculate today's statistics
  const total = data.todos.length;
  const done = data.todos.filter(t => t.done).length;
  const pending = total - done;
  const progress = total > 0 ? Math.round(done / total * 100) : 0;
  
  // Update percentage in center
  document.getElementById("chartPercentage").textContent = `${progress}%`;
  
  // Update status
  let status = "Selesai";
  let statusColor = "#4caf50";
  
  if (progress === 0) {
    status = "Belum mulai";
    statusColor = "#ff5252";
  } else if (progress < 30) {
    status = "Perlu usaha";
    statusColor = "#ff9800";
  } else if (progress < 70) {
    status = "Sedang berjalan";
    statusColor = "#ffc107";
  } else if (progress < 100) {
    status = "Hampir selesai";
    statusColor = "#8bc34a";
  }
  
  document.getElementById("chartStatus").textContent = status;
  document.getElementById("chartStatus").style.color = statusColor;
  
  if (chartView === 'donut') {
    createDonutChart(done, pending, progress);
  } else {
    createMiniCharts();
  }
  
  // Update legends and stats
  updateChartLegends(done, pending, progress);
  updateAdditionalStats(done, pending, total);
  updateActivityTimeline();
  updateMiniCharts();
}

function createDonutChart(done, pending, progress) {
  // Data for donut chart
  const chartData = {
    labels: ['Selesai', 'Belum Selesai'],
    datasets: [{
      data: [done, pending],
      backgroundColor: [
        'rgba(76, 175, 80, 0.8)',    // Green for done
        'rgba(255, 82, 82, 0.8)',    // Red for pending
      ],
      borderColor: [
        'rgba(76, 175, 80, 1)',
        'rgba(255, 82, 82, 1)',
      ],
      borderWidth: 3,
      hoverOffset: 15,
      borderRadius: 10,
      spacing: 5,
      cutout: '65%'
    }]
  };
  
  const config = {
    type: 'doughnut',
    data: chartData,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const label = context.label || '';
              const value = context.parsed;
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = Math.round((value / total) * 100);
              return `${label}: ${value} item (${percentage}%)`;
            }
          },
          backgroundColor: 'rgba(0, 0, 0, 0.8)',
          titleColor: 'rgba(255, 255, 255, 0.9)',
          bodyColor: 'rgba(255, 255, 255, 0.8)',
          borderColor: 'rgba(255, 82, 82, 0.5)',
          borderWidth: 1,
          cornerRadius: 8
        }
      },
      animation: {
        animateScale: true,
        animateRotate: true,
        duration: 1500,
        easing: 'easeOutQuart'
      }
    }
  };
  
  // Destroy old chart if exists
  if (window.progressChart) {
    window.progressChart.destroy();
  }
  
  // Create new chart
  const ctx = document.getElementById('progressChart').getContext('2d');
  window.progressChart = new Chart(ctx, config);
}

function updateChartLegends(done, pending, progress) {
  const legendsContainer = document.getElementById('chartLegends');
  
  const legends = [
    { 
      label: 'Selesai', 
      value: done, 
      color: 'rgba(76, 175, 80, 0.8)',
      icon: '✓'
    },
    { 
      label: 'Belum Selesai', 
      value: pending, 
      color: 'rgba(255, 82, 82, 0.8)',
      icon: '⏳'
    }
  ];
  
  let legendsHTML = '';
  legends.forEach(legend => {
    legendsHTML += `
      <div class="legend-item">
        <div class="legend-color" style="background-color: ${legend.color}"></div>
        <div class="legend-text">
          ${legend.icon} ${legend.label}: 
          <span class="legend-value">${legend.value}</span>
        </div>
      </div>
    `;
  });
  
  legendsHTML += `
    <div class="legend-item">
      <div class="legend-color" style="background: linear-gradient(to right, rgba(76, 175, 80, 0.8), rgba(255, 82, 82, 0.8))"></div>
      <div class="legend-text">
        📊 Progress: 
        <span class="legend-value">${progress}%</span>
      </div>
    </div>
  `;
  
  legendsContainer.innerHTML = legendsHTML;
}

function updateAdditionalStats(done, pending, total) {
  const statsContainer = document.getElementById('additionalStats');
  
  // Calculate additional statistics
  const avgCompletionTime = total > 0 ? Math.round((done / total) * 8) : 0;
  const streakDays = calculateStreak();
  const bestDay = calculateBestDay();
  const completionRate = total > 0 ? Math.round((done / total) * 100) : 0;
  
  const stats = [
    { 
      icon: 'fas fa-calendar-check', 
      value: total, 
      label: 'Total Aktivitas',
      color: '#ff5252'
    },
    { 
      icon: 'fas fa-bolt', 
      value: streakDays, 
      label: 'Hari Beruntun',
      color: '#ff9800'
    },
    { 
      icon: 'fas fa-tachometer-alt', 
      value: `${completionRate}%`, 
      label: 'Tingkat Penyelesaian',
      color: '#4caf50'
    },
    { 
      icon: 'fas fa-trophy', 
      value: bestDay, 
      label: 'Rekor Tertinggi',
      color: '#9c27b0'
    }
  ];
  
  let statsHTML = '';
  stats.forEach(stat => {
    statsHTML += `
      <div class="stat-card">
        <i class="${stat.icon} stat-icon" style="color: ${stat.color}"></i>
        <span class="stat-value">${stat.value}</span>
        <span class="stat-label">${stat.label}</span>
      </div>
    `;
  });
  
  statsContainer.innerHTML = statsHTML;
}

function updateActivityTimeline() {
  const timelineContainer = document.getElementById('activityTimeline');
  
  if (data.todos.length === 0) {
    timelineContainer.innerHTML = '';
    return;
  }
  
  // Sort todos by time
  const sortedTodos = [...data.todos].sort((a, b) => {
    if (a.time === "-" && b.time !== "-") return 1;
    if (a.time !== "-" && b.time === "-") return -1;
    if (a.time === "-" && b.time === "-") return 0;
    return a.time.localeCompare(b.time);
  });
  
  let timelineHTML = '<h4><i class="fas fa-stream"></i> Timeline Hari Ini</h4>';
  
  sortedTodos.forEach((todo, index) => {
    const time = todo.time === "-" ? "Kapan saja" : todo.time;
    const statusColor = todo.done ? '#4caf50' : '#ff5252';
    const statusIcon = todo.done ? '✓' : '○';
    
    timelineHTML += `
      <div class="timeline-item" style="border-left-color: ${statusColor}">
        <span class="timeline-time">${time}</span>
        <div class="timeline-dot" style="background-color: ${statusColor}"></div>
        <div class="timeline-content">
          <span style="${todo.done ? 'text-decoration: line-through; color: var(--text-secondary)' : ''}">
            ${statusIcon} ${todo.activity}
          </span>
        </div>
      </div>
    `;
  });
  
  timelineContainer.innerHTML = timelineHTML;
}

function updateMiniCharts() {
  const miniChartsGrid = document.getElementById('miniChartsGrid');
  
  // Get last 7 days
  const last7Days = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dateString = date.toISOString().split('T')[0];
    const formattedDate = date.toLocaleDateString('id-ID', { weekday: 'short' });
    const dayNumber = date.getDate();
    
    last7Days.push({
      date: dateString,
      label: formattedDate,
      dayNumber: dayNumber,
      progress: data.recap[dateString] || 0,
      isToday: i === 0
    });
  }
  
  let miniChartsHTML = '';
  
  last7Days.forEach(day => {
    const todayClass = day.isToday ? 'today-mini-chart' : '';
    const opacity = day.isToday ? 1 : 0.7;
    
    miniChartsHTML += `
      <div class="mini-chart-item ${todayClass}">
        <div class="mini-chart-title">${day.label}</div>
        <div class="mini-chart-wrapper">
          <canvas id="miniChart-${day.date}" width="80" height="80"></canvas>
          <div class="mini-chart-percentage">${day.progress}%</div>
        </div>
        <div class="mini-chart-date">${day.dayNumber}</div>
      </div>
    `;
  });
  
  miniChartsGrid.innerHTML = miniChartsHTML;
  
  // Create mini charts
  last7Days.forEach(day => {
    const canvas = document.getElementById(`miniChart-${day.date}`);
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const progress = day.progress;
    
    // Use gradient for today's chart
    let backgroundColor;
    if (day.isToday) {
      const gradient = ctx.createLinearGradient(0, 0, 80, 80);
      gradient.addColorStop(0, 'rgba(255, 82, 82, 0.8)');
      gradient.addColorStop(1, 'rgba(76, 175, 80, 0.8)');
      backgroundColor = [gradient, 'rgba(255, 255, 255, 0.1)'];
    } else {
      backgroundColor = [
        `rgba(255, 82, 82, ${progress/100 + 0.3})`,
        'rgba(255, 255, 255, 0.1)'
      ];
    }
    
    new Chart(ctx, {
      type: 'doughnut',
      data: {
        datasets: [{
          data: [progress, 100 - progress],
          backgroundColor: backgroundColor,
          borderWidth: 0,
          cutout: '75%'
        }]
      },
      options: {
        responsive: false,
        plugins: {
          legend: { display: false },
          tooltip: { enabled: false }
        },
        animation: {
          duration: 1000
        }
      }
    });
  });
}

function calculateStreak() {
  const dates = Object.keys(data.recap).sort();
  if (dates.length === 0) return 0;
  
  let streak = 0;
  let currentDate = new Date();
  
  while (true) {
    const dateString = currentDate.toISOString().split('T')[0];
    if (data.recap[dateString] && data.recap[dateString] > 0) {
      streak++;
      currentDate.setDate(currentDate.getDate() - 1);
    } else {
      break;
    }
  }
  
  return streak;
}

function calculateBestDay() {
  const progressValues = Object.values(data.recap);
  if (progressValues.length === 0) return "0%";
  
  const maxProgress = Math.max(...progressValues);
  return `${maxProgress}%`;
}

function updateFooterStats() {
  const totalTodos = Object.values(data.recap).reduce((sum, progress) => {
    // Estimate number of todos based on progress (this is approximate)
    return sum + Math.round(progress / 10); // Assuming 10 todos = 100%
  }, 0);
  
  const streakDays = calculateStreak();
  const avgProgress = Object.values(data.recap).length > 0 
    ? Math.round(Object.values(data.recap).reduce((a, b) => a + b, 0) / Object.values(data.recap).length)
    : 0;
  
  document.getElementById('totalActivities').textContent = totalTodos;
  document.getElementById('streakDays').textContent = streakDays;
  document.getElementById('avgProgress').textContent = `${avgProgress}%`;
}

function toggleChartView() {
  chartView = chartView === 'donut' ? 'mini' : 'donut';
  updateChart();
  
  // Update button text
  const button = event.target.closest('button');
  if (button) {
    const icon = button.querySelector('i');
    if (chartView === 'donut') {
      icon.className = 'fas fa-exchange-alt';
      button.title = 'Tampilkan chart mini';
    } else {
      icon.className = 'fas fa-chart-pie';
      button.title = 'Tampilkan donut chart';
    }
  }
}

function updateChartColors() {
  if (window.progressChart) {
    const isLightTheme = document.body.classList.contains('light-theme');
    const chart = window.progressChart;
    
    if (isLightTheme) {
      chart.data.datasets[0].backgroundColor = [
        'rgba(56, 142, 60, 0.8)',
        'rgba(244, 67, 54, 0.8)'
      ];
      chart.data.datasets[0].borderColor = [
        'rgba(56, 142, 60, 1)',
        'rgba(244, 67, 54, 1)'
      ];
    } else {
      chart.data.datasets[0].backgroundColor = [
        'rgba(76, 175, 80, 0.8)',
        'rgba(255, 82, 82, 0.8)'
      ];
      chart.data.datasets[0].borderColor = [
        'rgba(76, 175, 80, 1)',
        'rgba(255, 82, 82, 1)'
      ];
    }
    
    chart.update();
  }
}

/* EXPORT FUNCTIONS */
function exportChart() {
  document.getElementById('exportModal').style.display = 'flex';
}

function closeExportModal() {
  document.getElementById('exportModal').style.display = 'none';
  document.getElementById('exportPreview').style.display = 'none';
  document.getElementById('exportPreview').innerHTML = '';
}

function exportAsJSON() {
  const exportData = {
    exportDate: new Date().toISOString(),
    data: data,
    stats: {
      totalTodos: data.todos.length,
      completedTodos: data.todos.filter(t => t.done).length,
      totalReminders: data.reminders.length,
      streak: calculateStreak(),
      bestDay: calculateBestDay()
    }
  };
  
  const jsonString = JSON.stringify(exportData, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `daily-planner-${today.toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  showExportPreview('Data berhasil di-export sebagai JSON!');
}

function exportAsCSV() {
  let csvContent = "Waktu,Aktivitas,Status\n";
  
  data.todos.forEach(todo => {
    const time = todo.time;
    const activity = `"${todo.activity}"`;
    const status = todo.done ? 'Selesai' : 'Belum selesai';
    
    csvContent += `${time},${activity},${status}\n`;
  });
  
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `daily-planner-${today.toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  
  showExportPreview('Data berhasil di-export sebagai CSV!');
}

function exportAsImage() {
  const canvas = document.getElementById('progressChart');
  if (!canvas) return;
  
  const image = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = image;
  a.download = `daily-planner-chart-${today.toISOString().split('T')[0]}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  
  showExportPreview('Chart berhasil di-export sebagai gambar PNG!');
}

function showExportPreview(message) {
  const preview = document.getElementById('exportPreview');
  preview.innerHTML = `<p style="color: #4caf50;"><i class="fas fa-check-circle"></i> ${message}</p>`;
  preview.style.display = 'block';
  
  setTimeout(() => {
    preview.style.display = 'none';
    closeExportModal();
  }, 2000);
}

function saveData() {
  localStorage.setItem("plannerData", JSON.stringify(data));
}

// Add keyboard shortcuts
document.addEventListener('keydown', function(e) {
  // Escape key closes modals
  if (e.key === 'Escape') {
    closeModal();
    closeConfirmModal();
    closeExportModal();
  }
  
  // Ctrl+Shift+T opens todo modal
  if (e.ctrlKey && e.shiftKey && e.key === 'T') {
    e.preventDefault();
    openTodoModal();
  }
  
  // Ctrl+Shift+R opens reminder modal
  if (e.ctrlKey && e.shiftKey && e.key === 'R') {
    e.preventDefault();
    openReminderModal();
  }
  
  // Ctrl+Shift+S saves data
  if (e.ctrlKey && e.shiftKey && e.key === 'S') {
    e.preventDefault();
    saveData();
    showExportPreview('Data berhasil disimpan!');
  }
});

// Add sample data if empty (for first-time users)
if (data.todos.length === 0 && data.reminders.length === 0 && Object.keys(data.recap).length === 0) {
  // Wait a bit for page to load
  setTimeout(() => {
    if (confirm("Selamat datang di Daily Planner! Ingin menambahkan contoh data untuk memulai?")) {
      // Add sample todos
      data.todos = [
        { time: "08:00", activity: "Sarapan dan persiapan hari", done: true, createdAt: new Date().toISOString() },
        { time: "09:00", activity: "Meeting dengan tim", done: false, createdAt: new Date().toISOString() },
        { time: "11:00", activity: "Mengerjakan laporan", done: false, createdAt: new Date().toISOString() },
        { time: "13:00", activity: "Makan siang dan istirahat", done: false, createdAt: new Date().toISOString() },
        { time: "15:00", activity: "Olahraga ringan", done: false, createdAt: new Date().toISOString() },
        { time: "17:00", activity: "Review pekerjaan hari ini", done: false, createdAt: new Date().toISOString() },
        { time: "20:00", activity: "Membaca buku", done: false, createdAt: new Date().toISOString() }
      ];
      
      // Add sample reminders
      data.reminders = [
        "Jangan lupa minum air 8 gelas hari ini!",
        "Periksa email penting sebelum jam 10 pagi",
        "Belanja bahan makanan untuk besok",
        "Hubungi orang tua di sore hari"
      ];
      
      // Add sample recap data for last 7 days
      const today = new Date();
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const dateString = date.toISOString().split('T')[0];
        
        // Random progress between 30-100%
        const progress = Math.floor(Math.random() * 71) + 30;
        data.recap[dateString] = progress;
      }
      
      saveData();
      render();
      
      // Show welcome message
      setTimeout(() => {
        alert("Contoh data telah ditambahkan! Anda dapat mulai menggunakan Daily Planner dengan menambahkan, menyelesaikan, atau menghapus aktivitas.");
      }, 500);
    }
  }, 1000);
}

// Add CSS for pulse animation
const style = document.createElement('style');
style.textContent = `
  @keyframes pulse {
    0% { transform: scale(1); }
    50% { transform: scale(1.02); }
    100% { transform: scale(1); }
  }
  
  .today-mini-chart {
    border: 2px solid var(--accent-red) !important;
    transform: scale(1.05);
  }
`;
document.head.appendChild(style);

// Initialize
render();