let dirHandle = null;
let radarChartInstance = null;

// Categories for Radar Chart
const categories = ["Creating", "Reviewing", "Connecting", "Presencing", "Contemplating"];
let categoryCounts = [0, 0, 0, 0, 0];

const DOM_ELEMENTS = {
    connectBtn: document.getElementById('connect-btn'),
    refreshBtn: document.getElementById('refresh-btn'),
    contentArea: document.getElementById('content-area'),
    welcomeMessage: document.getElementById('welcome-message'),
    dailyProgress: document.getElementById('daily-progress'),
    progressText: document.getElementById('progress-text'),
    tabBtns: document.querySelectorAll('.tab-btn'),
};

// Event Listeners
DOM_ELEMENTS.connectBtn.addEventListener('click', connectFolder);
DOM_ELEMENTS.refreshBtn.addEventListener('click', loadData);

DOM_ELEMENTS.tabBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
        DOM_ELEMENTS.tabBtns.forEach(b => b.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
        e.target.classList.add('active');
        document.getElementById(e.target.dataset.target).classList.add('active');
    });
});

document.querySelectorAll('.add-btn').forEach(btn => {
    btn.addEventListener('click', async (e) => {
        const input = e.target.closest('.add-task').querySelector('.task-input');
        const listDiv = e.target.closest('section, .tab-content').querySelector('.task-list');
        if (input.value.trim() && listDiv) {
            await addTask(listDiv.dataset.file, listDiv.dataset.section, input.value.trim());
            input.value = '';
            await loadData();
        }
    });
});

document.querySelectorAll('.task-input').forEach(input => {
    input.addEventListener('keypress', async (e) => {
        if (e.key === 'Enter' && e.target.value.trim()) {
            const listDiv = e.target.closest('section, .tab-content').querySelector('.task-list');
            if (listDiv) {
                await addTask(listDiv.dataset.file, listDiv.dataset.section, e.target.value.trim());
                e.target.value = '';
                await loadData();
            }
        }
    });
});

// Init Chart
function initChart() {
    const ctx = document.getElementById('radarChart').getContext('2d');
    radarChartInstance = new Chart(ctx, {
        type: 'radar',
        data: {
            labels: categories,
            datasets: [{
                label: 'Tác vụ hoàn thành',
                data: categoryCounts,
                backgroundColor: 'rgba(89, 126, 82, 0.2)',
                borderColor: 'rgba(89, 126, 82, 1)',
                pointBackgroundColor: 'rgba(89, 126, 82, 1)',
                pointBorderColor: '#fff',
                pointHoverBackgroundColor: '#fff',
                pointHoverBorderColor: 'rgba(89, 126, 82, 1)',
                borderWidth: 2
            }]
        },
        options: {
            scales: {
                r: {
                    angleLines: { color: 'rgba(0, 0, 0, 0.1)' },
                    grid: { color: 'rgba(0, 0, 0, 0.1)' },
                    pointLabels: {
                        font: { family: 'Inter', size: 10 },
                        color: '#6e8470'
                    },
                    ticks: { display: false, min: 0, stepSize: 1 }
                }
            },
            plugins: { legend: { display: false } },
            maintainAspectRatio: true
        }
    });
}
initChart();

// Core Functions
async function connectFolder() {
    try {
        dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
        DOM_ELEMENTS.connectBtn.innerHTML = '<i class="fa-solid fa-check"></i> Đã kết nối';
        DOM_ELEMENTS.connectBtn.classList.replace('primary-btn', 'secondary-btn');
        DOM_ELEMENTS.refreshBtn.disabled = false;
        DOM_ELEMENTS.welcomeMessage.classList.add('hidden');
        DOM_ELEMENTS.contentArea.classList.remove('hidden');
        await loadData();
    } catch (err) {
        console.error("Connection cancelled or failed", err);
    }
}

async function loadData() {
    if (!dirHandle) return;
    categoryCounts = [0, 0, 0, 0, 0];
    let totalTasks = 0;
    let completedTasks = 0;

    // Load Task Systems
    const taskSysFile = await getFileHandle('Task Systems.md');
    if (taskSysFile) {
        const content = await (await taskSysFile.getFile()).text();
        const lines = content.split('\n');
        
        renderList('focus-tasks', lines, '## 🎯 Tiêu Điểm Tựu Thành (Top 3 Priorities)');
        
        // Render Categories and count
        const cats = [
            { id: 'creating-tasks', name: '## ✍️ Creating (Sáng tạo, sản xuất)', idx: 0 },
            { id: 'reviewing-tasks', name: '## 🔍 Reviewing (Kiểm duyệt, phê duyệt)', idx: 1 },
            { id: 'connecting-tasks', name: '## 🔗 Connecting (Chuyển tiếp, kết nối)', idx: 2 },
            { id: 'presencing-tasks', name: '## 🗣️ Presencing (Hiện diện, tương tác)', idx: 3 },
            { id: 'contemplating-tasks', name: '## 🧘 Contemplating (Chiêm nghiệm)', idx: 4 }
        ];

        cats.forEach(c => {
            const { total, completed } = renderList(c.id, lines, c.name);
            categoryCounts[c.idx] = completed;
            totalTasks += total;
            completedTasks += completed;
        });

        // Add focus tasks to total
        const focusStats = renderList('focus-tasks', lines, '## 🎯 Tiêu Điểm Tựu Thành (Top 3 Priorities)');
        totalTasks += focusStats.total;
        completedTasks += focusStats.completed;
    }

    // Load Routine
    const routineFile = await getFileHandle('Routine.md');
    if (routineFile) {
        const content = await (await routineFile.getFile()).text();
        const lines = content.split('\n');
        const { total, completed } = renderRoutine(lines, '## 🌅 Hàng ngày (Daily)');
        totalTasks += total;
        completedTasks += completed;
    }

    // Load Notebook
    const notebookFile = await getFileHandle('Notebook.md');
    if (notebookFile) {
        const content = await (await notebookFile.getFile()).text();
        const lines = content.split('\n');
        renderList(document.querySelector('#ideas-list .task-list').id = 'tmp1', lines, '## 💡 Ý tưởng đột xuất (Ideas)');
        document.getElementById('tmp1').removeAttribute('id');
        renderList(document.querySelector('#urgent-today-list .task-list').id = 'tmp2', lines, '### 🚨 Gấp trong hôm nay');
        document.getElementById('tmp2').removeAttribute('id');
        renderList(document.querySelector('#urgent-tmr-list .task-list').id = 'tmp3', lines, '### 🌅 Gấp trong ngày mai');
        document.getElementById('tmp3').removeAttribute('id');
    }

    // Update Progress
    if (totalTasks > 0) {
        DOM_ELEMENTS.dailyProgress.style.width = `${(completedTasks / totalTasks) * 100}%`;
    } else {
        DOM_ELEMENTS.dailyProgress.style.width = '0%';
    }
    DOM_ELEMENTS.progressText.innerText = `${completedTasks} / ${totalTasks} hoàn thành`;

    // Update Chart
    radarChartInstance.data.datasets[0].data = categoryCounts;
    radarChartInstance.update();
}

async function getFileHandle(filename) {
    try {
        return await dirHandle.getFileHandle(filename);
    } catch (e) {
        return null;
    }
}

function renderList(elementId, lines, sectionName) {
    if(!elementId) return { total: 0, completed: 0 };
    const container = document.getElementById(elementId);
    if (!container) return { total: 0, completed: 0 };
    container.innerHTML = '';
    
    let inSection = false;
    let total = 0;
    let completed = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith('#') && inSection) break;
        if (line.trim() === sectionName) {
            inSection = true;
            continue;
        }
        
        if (inSection && line.trim().startsWith('- [')) {
            const isCompleted = line.includes('- [x] ');
            const text = line.replace('- [ ] ', '').replace('- [x] ', '').trim();
            
            total++;
            if (isCompleted) completed++;

            const div = document.createElement('div');
            div.className = 'task-item';
            div.innerHTML = `
                <input type="checkbox" class="task-checkbox" ${isCompleted ? 'checked' : ''} data-line="${i}" data-file="${container.dataset.file}">
                <span class="task-text">${text}</span>
            `;
            container.appendChild(div);

            div.querySelector('.task-checkbox').addEventListener('change', async (e) => {
                await toggleTask(e.target.dataset.file, parseInt(e.target.dataset.line), e.target.checked);
            });
        }
    }
    return { total, completed };
}

function renderRoutine(lines, sectionName) {
    const container = document.getElementById('routine-tasks');
    container.innerHTML = '';
    let inSection = false;
    let total = 0;
    let completed = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.startsWith('#') && inSection) break;
        if (line.trim() === sectionName) {
            inSection = true;
            continue;
        }
        
        if (inSection && line.trim().startsWith('- [')) {
            const isCompleted = line.includes('- [x] ');
            const text = line.replace('- [ ] ', '').replace('- [x] ', '').trim();
            
            total++;
            if (isCompleted) completed++;

            const div = document.createElement('div');
            div.className = 'routine-item';
            div.innerHTML = `
                <span>${text}</span>
                <div class="toggle-btn ${isCompleted ? 'active' : ''}" data-line="${i}" data-file="Routine.md"></div>
            `;
            container.appendChild(div);

            div.querySelector('.toggle-btn').addEventListener('click', async (e) => {
                const btn = e.target;
                const isNowActive = !btn.classList.contains('active');
                await toggleTask(btn.dataset.file, parseInt(btn.dataset.line), isNowActive);
                // Update UI immediately for snappiness
                btn.classList.toggle('active');
                await loadData();
            });
        }
    }
    return { total, completed };
}

async function toggleTask(filename, lineIdx, isCompleted) {
    const fileHandle = await getFileHandle(filename);
    if (!fileHandle) return;
    
    const file = await fileHandle.getFile();
    const content = await file.text();
    const lines = content.split('\n');
    
    if (isCompleted) {
        lines[lineIdx] = lines[lineIdx].replace('- [ ] ', '- [x] ');
    } else {
        lines[lineIdx] = lines[lineIdx].replace('- [x] ', '- [ ] ');
    }
    
    const writable = await fileHandle.createWritable();
    await writable.write(lines.join('\n'));
    await writable.close();
    
    // Only reload logic data if it's not a routine toggle to prevent double reloading
    if(!filename.includes('Routine')) {
        await loadData();
    }
}

async function addTask(filename, sectionName, taskText) {
    const fileHandle = await getFileHandle(filename);
    if (!fileHandle) return;
    
    const file = await fileHandle.getFile();
    const content = await file.text();
    const lines = content.split('\n');
    
    let insertIdx = -1;
    let inSection = false;
    
    for (let i = 0; i < lines.length; i++) {
        if (lines[i].trim() === sectionName) {
            inSection = true;
            continue;
        }
        if (inSection && lines[i].startsWith('#')) {
            insertIdx = i;
            break;
        }
    }
    
    if (inSection && insertIdx === -1) {
        insertIdx = lines.length;
    }
    
    if (insertIdx !== -1) {
        // If the line above is not empty and not a task/heading, maybe add empty line?
        lines.splice(insertIdx, 0, `- [ ] ${taskText}`);
        
        const writable = await fileHandle.createWritable();
        await writable.write(lines.join('\n'));
        await writable.close();
    }
}
