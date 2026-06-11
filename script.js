document.addEventListener('DOMContentLoaded', () => {
    const taskForm = document.getElementById('task-form');
    const taskInput = document.getElementById('task-input');
    const taskList = document.getElementById('task-list');
    const searchInput = document.getElementById('search-input');
    const emptyState = document.getElementById('empty-state');
    const themeToggle = document.getElementById('theme-toggle');
    
    const totalTasksEl = document.getElementById('total-tasks');
    const pendingTasksEl = document.getElementById('pending-tasks');
    const completedTasksEl = document.getElementById('completed-tasks');

    let tasks = JSON.parse(localStorage.getItem('taskflow_tasks')) || [];

    function saveToLocalStorage() {
        localStorage.setItem('taskflow_tasks', JSON.stringify(tasks));
        updateDashboard();
    }


    function updateDashboard() {
        const total = tasks.length;
        const completed = tasks.filter(task => task.completed).length;
        const pending = total - completed;

        totalTasksEl.textContent = total;
        pendingTasksEl.textContent = pending;
        completedTasksEl.textContent = completed;

        if (total === 0) {
            emptyState.style.display = 'flex';
            taskList.style.display = 'none';
        } else {
            emptyState.style.display = 'none';
            taskList.style.display = 'flex';
        }
    }

    /**
     * Renders a single task item to the UI interface
     * @param {Object} task Object mapping containing individual configuration data
     */
    function renderTaskElement(task) {
        const li = document.createElement('li');
        li.className = `task-item glass-card ${task.completed ? 'completed' : ''}`;
        li.setAttribute('data-id', task.id);

        li.innerHTML = `
            <div class="task-left">
                <div class="custom-checkbox" role="checkbox" aria-checked="${task.completed}">
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                </div>
                <span class="task-text" contenteditable="false">${task.text}</span>
            </div>
            <div class="task-actions">
                <button class="action-btn edit-btn" aria-label="Edit Task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
                </button>
                <button class="action-btn delete-btn" aria-label="Delete Task">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"></path><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"></path></svg>
                </button>
            </div>
        `;

        const checkbox = li.querySelector('.custom-checkbox');
        const taskText = li.querySelector('.task-text');
        const editBtn = li.querySelector('.edit-btn');
        const deleteBtn = li.querySelector('.delete-btn');

        checkbox.addEventListener('click', () => {
            task.completed = !task.completed;
            li.classList.toggle('completed', task.completed);
            checkbox.setAttribute('aria-checked', task.completed);
            saveToLocalStorage();
        });

        editBtn.addEventListener('click', () => {
            const isEditing = taskText.getAttribute('contenteditable') === 'true';
            
            if (!isEditing) {
                taskText.setAttribute('contenteditable', 'true');
                taskText.focus();
                
                const range = document.createRange();
                const sel = window.getSelection();
                range.selectNodeContents(taskText);
                range.collapse(false);
                sel.removeAllRanges();
                sel.addRange(range);
                
                editBtn.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"></path></svg>`;
                editBtn.classList.add('text-cyan');
            } else {
                saveInlineEdition(task, taskText, editBtn);
            }
        });

        taskText.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault(); // Lock multi-row breaks inside input bounds
                saveInlineEdition(task, taskText, editBtn);
            }
        });

        taskText.addEventListener('blur', () => {
            if (taskText.getAttribute('contenteditable') === 'true') {
                saveInlineEdition(task, taskText, editBtn);
            }
        });

        deleteBtn.addEventListener('click', () => {
            li.style.animation = 'fadeOut 0.25s cubic-bezier(0.4, 0, 0.2, 1) forwards';
            li.addEventListener('animationend', () => {
                tasks = tasks.filter(t => t.id !== task.id);
                li.remove();
                saveToLocalStorage();
            });
        });

        taskList.appendChild(li);
    }

    
    function saveInlineEdition(task, textElement, actionButton) {
        const cleanedText = textElement.textContent.trim();
        
        if (cleanedText !== '') {
            task.text = cleanedText;
            textElement.setAttribute('contenteditable', 'false');
            actionButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>`;
            actionButton.classList.remove('text-cyan');
            saveToLocalStorage();
        } else {
            textElement.textContent = task.text;
            textElement.setAttribute('contenteditable', 'false');
        }
    }


    taskForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = taskInput.value.trim();
        
        if (text === '') return;

        const newTask = {
            id: Date.now().toString(), // Generate reliable baseline unique timestamp keys
            text: text,
            completed: false
        };

        tasks.push(newTask);
        renderTaskElement(newTask);
        saveToLocalStorage();
        
        taskInput.value = '';
        taskInput.focus();
    });


    searchInput.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        const currentTaskElements = taskList.querySelectorAll('.task-item');

        currentTaskElements.forEach(el => {
            const taskId = el.getAttribute('data-id');
            const correspondingTask = tasks.find(t => t.id === taskId);
            
            if (correspondingTask) {
                const isMatch = correspondingTask.text.toLowerCase().includes(query);
                el.style.display = isMatch ? 'flex' : 'none';
            }
        });
    });

   
    const activeSavedTheme = localStorage.getItem('taskflow_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', activeSavedTheme);

    themeToggle.addEventListener('click', () => {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const targetsNextTheme = currentTheme === 'dark' ? 'light' : 'dark';
        
        document.documentElement.setAttribute('data-theme', targetsNextTheme);
        localStorage.setItem('taskflow_theme', targetsNextTheme);
    });

    tasks.forEach(task => renderTaskElement(task));
    updateDashboard();
});