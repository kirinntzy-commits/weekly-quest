class WeeklyQuestLog {
    constructor() {
        this.currentWeek = this.getCurrentWeek();
        this.currentYear = new Date().getFullYear();
        this.selectedDay = null;
        this.editingQuest = null; // Для редактирования существующего квеста
        this.currentPage = 'calendar-page';
        this.quests = this.loadFromStorage('quests') || {};
        this.archive = this.loadFromStorage('archive') || {};
        this.settings = this.loadFromStorage('settings') || {
            dailyQuest: "Complete important tasks first!",
            questLimit: 8,
            autoComplete: 'on',
            dailyReminder: true,
            weekEndAlert: true,
            theme: 'pink',
            enablePetals: true
        };
        
        this.init();
    }
    
    init() {
        this.createFallingPetals();
        this.setupEventListeners();
        this.updateTodayDate();
        this.renderWeekCalendar();
        this.updateProductivity();
        this.loadSettings();
        this.checkWeekCompletion();
    }
    
    // Создание падающих лепестков - ИСПРАВЛЕНО
    createFallingPetals() {
        const container = document.querySelector('.falling-petals');
        if (!this.settings.enablePetals) {
            container.innerHTML = '';
            return;
        }
        
        container.innerHTML = '';
        const petalCount = 30;
        
        for (let i = 0; i < petalCount; i++) {
            const petal = document.createElement('div');
            petal.className = 'petal';
            
            // Случайный тип лепестка
            const flowerTypes = ['flower1', 'flower2', 'flower3', 'flower4'];
            const flowerType = flowerTypes[Math.floor(Math.random() * flowerTypes.length)];
            petal.classList.add(flowerType);
            
            // Случайные свойства
            const duration = 15 + Math.random() * 20;
            const delay = Math.random() * 30;
            const startX = Math.random() * 100;
            const endX = Math.random() * 60 - 30;
            
            petal.style.cssText = `
                left: ${startX}%;
                animation: petalFall ${duration}s linear ${delay}s infinite;
                animation-delay: ${delay}s;
                transform-origin: center;
            `;
            
            container.appendChild(petal);
        }
    }
    
    getCurrentWeek() {
        const now = new Date();
        const start = new Date(now);
        start.setDate(now.getDate() - now.getDay() + (now.getDay() === 0 ? -6 : 1));
        
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        
        return { start, end };
    }
    
    formatDate(date) {
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}.${month}.${year}`;
    }
    
    getWeekDates(weekOffset = 0) {
        const start = new Date(this.currentWeek.start);
        start.setDate(start.getDate() + (weekOffset * 7));
        
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        
        return { start, end };
    }
    
    renderWeekCalendar() {
        const weekGrid = document.querySelector('.week-grid');
        weekGrid.innerHTML = '';
        
        const days = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];
        const currentDate = new Date(this.currentWeek.start);
        
        // Обновляем отображение недели
        document.getElementById('current-week-display').textContent = 
            `Week: ${this.formatDate(this.currentWeek.start)} - ${this.formatDate(this.currentWeek.end)}`;
        
        days.forEach((dayName, index) => {
            const dayDate = new Date(currentDate);
            dayDate.setDate(currentDate.getDate() + index);
            const dateKey = this.formatDate(dayDate);
            
            const dayColumn = document.createElement('div');
            dayColumn.className = 'day-column';
            dayColumn.dataset.date = dateKey;
            
            const dayHeader = document.createElement('div');
            dayHeader.className = 'day-header';
            
            const dayNameEl = document.createElement('div');
            dayNameEl.className = 'day-name';
            dayNameEl.textContent = dayName;
            
            const dayDateEl = document.createElement('div');
            dayDateEl.className = 'day-date';
            dayDateEl.textContent = dateKey;
            
            dayHeader.appendChild(dayNameEl);
            dayHeader.appendChild(dayDateEl);
            dayColumn.appendChild(dayHeader);
            
            const questsContainer = document.createElement('div');
            questsContainer.className = 'quests-container';
            
            if (this.quests[dateKey]) {
                this.quests[dateKey].forEach((quest, questIndex) => {
                    const questElement = this.createQuestElement(quest, dateKey, questIndex);
                    questsContainer.appendChild(questElement);
                });
            }
            
            dayColumn.appendChild(questsContainer);
            
            const addButton = document.createElement('button');
            addButton.className = 'add-quest-btn';
            addButton.innerHTML = '<i class="fas fa-plus"></i> ADD QUEST';
            addButton.addEventListener('click', () => this.openQuestModal(dateKey));
            
            dayColumn.appendChild(addButton);
            weekGrid.appendChild(dayColumn);
        });
        
        this.updateProductivity();
    }
    
    createQuestElement(quest, dateKey, questIndex) {
        const questEl = document.createElement('div');
        questEl.className = `quest-item ${quest.status.replace(' ', '-')}`;
        
        const statusText = quest.status.toUpperCase();
        const statusClass = `status-${quest.status.replace(' ', '-')}`;
        
        questEl.innerHTML = `
            <div class="quest-header">
                <div class="quest-title-text">${quest.title}</div>
                <div class="quest-priority priority-${quest.priority}">${quest.priority.toUpperCase()}</div>
            </div>
            ${quest.description ? `<div class="quest-description">${quest.description}</div>` : ''}
            <div class="quest-footer">
                ${quest.time ? `<div class="quest-time"><i class="far fa-clock"></i> ${quest.time}</div>` : '<div></div>'}
                <div class="quest-actions">
                    <button class="quest-status-btn ${statusClass}">
                        ${this.getStatusIcon(quest.status)} ${statusText}
                    </button>
                    <button class="quest-action-btn edit-quest" data-date="${dateKey}" data-index="${questIndex}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="quest-action-btn delete-quest" data-date="${dateKey}" data-index="${questIndex}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        
        const statusBtn = questEl.querySelector('.quest-status-btn');
        statusBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.toggleQuestStatus(dateKey, questIndex);
        });
        
        const editBtn = questEl.querySelector('.edit-quest');
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.editQuest(dateKey, questIndex);
        });
        
        const deleteBtn = questEl.querySelector('.delete-quest');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteQuest(dateKey, questIndex);
        });
        
        return questEl;
    }
    
    getStatusIcon(status) {
        switch(status) {
            case 'not started': return '⬜';
            case 'in progress': return '🟨';
            case 'done': return '🟩';
            case 'not done': return '🟥';
            default: return '⬜';
        }
    }
    
    openQuestModal(dateKey = null, quest = null) {
        this.selectedDay = dateKey;
        this.editingQuest = quest;
        
        const modal = document.getElementById('quest-modal');
        const modalTitle = modal.querySelector('h3');
        const titleInput = document.getElementById('quest-title');
        const descInput = document.getElementById('quest-desc');
        const timeInput = document.getElementById('quest-time');
        
        if (quest) {
            // Режим редактирования
            modalTitle.innerHTML = '<i class="fas fa-edit"></i> EDIT QUEST';
            titleInput.value = quest.title;
            descInput.value = quest.description || '';
            timeInput.value = quest.time || '';
            
            // Устанавливаем приоритет
            document.querySelectorAll('.priority-option').forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.priority === quest.priority) {
                    btn.classList.add('active');
                }
            });
        } else {
            // Режим создания
            modalTitle.innerHTML = '<i class="fas fa-plus-square"></i> ADD NEW QUEST';
            titleInput.value = '';
            descInput.value = '';
            timeInput.value = '';
            
            // Сброс приоритета к среднему
            document.querySelectorAll('.priority-option').forEach(btn => {
                btn.classList.remove('active');
                if (btn.dataset.priority === 'medium') {
                    btn.classList.add('active');
                }
            });
        }
        
        modal.classList.add('active');
    }
    
    saveQuest() {
        const title = document.getElementById('quest-title').value.trim();
        if (!title) {
            this.showAlert('Please enter quest title!');
            return;
        }
        
        const questData = {
            id: this.editingQuest ? this.editingQuest.id : Date.now(),
            title: title,
            description: document.getElementById('quest-desc').value.trim(),
            priority: document.querySelector('.priority-option.active').dataset.priority,
            time: document.getElementById('quest-time').value.trim(),
            status: this.editingQuest ? this.editingQuest.status : 'not started',
            createdAt: this.editingQuest ? this.editingQuest.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        if (!this.selectedDay) {
            this.selectedDay = this.formatDate(new Date());
        }
        
        if (!this.quests[this.selectedDay]) {
            this.quests[this.selectedDay] = [];
        }
        
        // Проверка лимита задач
        const currentQuests = this.quests[this.selectedDay].length;
        const isEditing = this.editingQuest;
        
        if (!isEditing && currentQuests >= this.settings.questLimit) {
            this.showAlert(`Daily quest limit reached (${this.settings.questLimit} quests)`);
            return;
        }
        
        if (isEditing) {
            // Обновляем существующий квест
            const questIndex = this.quests[this.selectedDay].findIndex(q => q.id === this.editingQuest.id);
            if (questIndex !== -1) {
                this.quests[this.selectedDay][questIndex] = questData;
            }
        } else {
            // Добавляем новый квест
            this.quests[this.selectedDay].push(questData);
        }
        
        this.saveToStorage('quests', this.quests);
        
        this.closeModal('quest-modal');
        this.renderWeekCalendar();
        this.updateProductivity();
        
        this.editingQuest = null;
    }
    
    editQuest(dateKey, questIndex) {
        const quest = this.quests[dateKey][questIndex];
        this.openQuestModal(dateKey, quest);
    }
    
    toggleQuestStatus(dateKey, questIndex) {
        const quest = this.quests[dateKey][questIndex];
        const statuses = ['not started', 'in progress', 'done', 'not done'];
        const currentIndex = statuses.indexOf(quest.status);
        const nextIndex = (currentIndex + 1) % statuses.length;
        
        quest.status = statuses[nextIndex];
        quest.updatedAt = new Date().toISOString();
        
        this.saveToStorage('quests', this.quests);
        this.renderWeekCalendar();
        this.updateProductivity();
    }
    
    deleteQuest(dateKey, questIndex) {
        if (confirm('Are you sure you want to delete this quest?')) {
            this.quests[dateKey].splice(questIndex, 1);
            
            if (this.quests[dateKey].length === 0) {
                delete this.quests[dateKey];
            }
            
            this.saveToStorage('quests', this.quests);
            this.renderWeekCalendar();
            this.updateProductivity();
        }
    }
    
    updateProductivity() {
        let totalQuests = 0;
        let completedQuests = 0;
        
        const startDate = new Date(this.currentWeek.start);
        const endDate = new Date(this.currentWeek.end);
        
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateKey = this.formatDate(d);
            if (this.quests[dateKey]) {
                totalQuests += this.quests[dateKey].length;
                completedQuests += this.quests[dateKey].filter(q => q.status === 'done').length;
            }
        }
        
        const productivity = totalQuests > 0 ? Math.round((completedQuests / totalQuests) * 100) : 0;
        document.getElementById('productivity-score').textContent = `${productivity}%`;
        
        // Обновляем подсказку
        const hints = [
            "Start with most important quest!",
            "Break big quests into smaller ones",
            "Complete 3 quests per day for best results",
            "Mark quests as done when completed",
            "Use priority to organize your quests",
            "Update quest status as you progress",
            "Review your daily quest every morning",
            "Set realistic time estimates"
        ];
        document.getElementById('daily-hint').textContent = hints[Math.floor(Math.random() * hints.length)];
    }
    
    switchPage(pageId) {
        document.querySelectorAll('.page').forEach(page => {
            page.classList.remove('active');
        });
        
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.classList.remove('active');
        });
        
        const page = document.getElementById(pageId);
        if (page) {
            page.classList.add('active');
            this.currentPage = pageId;
            
            document.querySelectorAll(`.nav-btn[data-page="${pageId}"]`).forEach(btn => {
                btn.classList.add('active');
            });
            
            if (pageId === 'archive-page') {
                this.renderArchive();
            }
            
            if (pageId === 'report-page') {
                this.generateReport();
            }
        }
    }
    
    generateReport() {
        document.getElementById('report-week-period').textContent = 
            `${this.formatDate(this.currentWeek.start)} - ${this.formatDate(this.currentWeek.end)}`;
        
        let totalQuests = 0;
        let completedQuests = 0;
        let incompleteQuests = 0;
        const reportQuests = [];
        
        const startDate = new Date(this.currentWeek.start);
        const endDate = new Date(this.currentWeek.end);
        
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateKey = this.formatDate(d);
            if (this.quests[dateKey]) {
                this.quests[dateKey].forEach(quest => {
                    totalQuests++;
                    reportQuests.push({
                        ...quest,
                        date: dateKey
                    });
                    
                    if (quest.status === 'done') {
                        completedQuests++;
                    } else {
                        incompleteQuests++;
                    }
                });
            }
        }
        
        document.getElementById('total-quests').textContent = totalQuests;
        document.getElementById('completed-quests').textContent = completedQuests;
        document.getElementById('incomplete-quests').textContent = incompleteQuests;
        
        const completionRate = totalQuests > 0 ? Math.round((completedQuests / totalQuests) * 100) : 0;
        document.getElementById('completion-rate').textContent = `${completionRate}%`;
        document.getElementById('progress-fill').style.width = `${completionRate}%`;
        
        const questsList = document.getElementById('report-quests-list');
        questsList.innerHTML = '';
        
        reportQuests.sort((a, b) => {
            const statusOrder = ['done', 'in progress', 'not started', 'not done'];
            return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
        });
        
        reportQuests.forEach(quest => {
            const questEl = document.createElement('div');
            questEl.className = `report-quest-item ${quest.status.replace(' ', '-')}`;
            
            questEl.innerHTML = `
                <div class="report-quest-content">
                    <div class="report-quest-title">${quest.title}</div>
                    <div class="report-quest-meta">
                        ${quest.date} • ${quest.priority.toUpperCase()} PRIORITY
                        ${quest.time ? ` • ${quest.time}` : ''}
                    </div>
                </div>
                <div class="report-quest-status status-${quest.status.replace(' ', '-')}">
                    ${this.getStatusIcon(quest.status)} ${quest.status.toUpperCase()}
                </div>
            `;
            
            questsList.appendChild(questEl);
        });
    }
    
    saveToArchive() {
        const weekKey = `${this.currentWeek.start.getFullYear()}-${this.currentWeek.start.getMonth() + 1}-${this.currentWeek.start.getDate()}`;
        const year = this.currentWeek.start.getFullYear();
        const month = this.currentWeek.start.getMonth() + 1;
        const monthName = this.currentWeek.start.toLocaleDateString('en-US', { month: 'long' }).toUpperCase();
        
        if (!this.archive[year]) {
            this.archive[year] = {};
        }
        
        if (!this.archive[year][month]) {
            this.archive[year][month] = {
                name: monthName,
                weeks: {}
            };
        }
        
        const weekData = {
            period: `${this.formatDate(this.currentWeek.start)} - ${this.formatDate(this.currentWeek.end)}`,
            quests: {},
            stats: {
                total: 0,
                completed: 0,
                incomplete: 0
            }
        };
        
        const startDate = new Date(this.currentWeek.start);
        const endDate = new Date(this.currentWeek.end);
        
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            const dateKey = this.formatDate(d);
            if (this.quests[dateKey]) {
                weekData.quests[dateKey] = this.quests[dateKey];
                
                this.quests[dateKey].forEach(quest => {
                    weekData.stats.total++;
                    if (quest.status === 'done') weekData.stats.completed++;
                    else weekData.stats.incomplete++;
                });
            }
        }
        
        this.archive[year][month].weeks[weekKey] = weekData;
        this.saveToStorage('archive', this.archive);
        
        this.showAlert('Weekly report saved to archive!');
    }
    
    renderArchive() {
        const archiveContent = document.getElementById('archive-content');
        archiveContent.innerHTML = '';
        
        document.getElementById('current-year').textContent = this.currentYear;
        
        if (!this.archive[this.currentYear] || Object.keys(this.archive[this.currentYear]).length === 0) {
            archiveContent.innerHTML = '<div style="text-align: center; padding: 40px; color: #ff85a2; font-size: 11px;">NO ARCHIVED REPORTS FOR THIS YEAR YET</div>';
            return;
        }
        
        const months = Object.keys(this.archive[this.currentYear])
            .map(m => parseInt(m))
            .sort((a, b) => b - a);
        
        months.forEach(monthNum => {
            const monthData = this.archive[this.currentYear][monthNum];
            const monthSection = document.createElement('div');
            monthSection.className = 'month-section';
            
            let totalWeeks = 0;
            let totalQuests = 0;
            let totalCompleted = 0;
            
            Object.values(monthData.weeks).forEach(week => {
                totalWeeks++;
                totalQuests += week.stats.total;
                totalCompleted += week.stats.completed;
            });
            
            const productivity = totalQuests > 0 ? Math.round((totalCompleted / totalQuests) * 100) : 0;
            
            monthSection.innerHTML = `
                <div class="month-title">
                    <span>${monthData.name} ${this.currentYear}</span>
                    <span>${productivity}% PRODUCTIVE • ${totalWeeks} WEEKS</span>
                </div>
                <div class="weeks-list" id="weeks-${monthNum}"></div>
            `;
            
            archiveContent.appendChild(monthSection);
            
            const weeksList = document.getElementById(`weeks-${monthNum}`);
            const weeks = Object.entries(monthData.weeks)
                .sort(([a], [b]) => b.localeCompare(a));
            
            weeks.forEach(([weekKey, week]) => {
                const weekEl = document.createElement('div');
                weekEl.className = 'week-archive-item';
                weekEl.dataset.weekKey = weekKey;
                
                const completionRate = week.stats.total > 0 ? 
                    Math.round((week.stats.completed / week.stats.total) * 100) : 0;
                
                weekEl.innerHTML = `
                    <div class="week-period">${week.period}</div>
                    <div class="week-stats">
                        <span><i class="fas fa-tasks"></i> ${week.stats.total} QUESTS</span>
                        <span><i class="fas fa-check-circle"></i> ${completionRate}% COMPLETED</span>
                    </div>
                `;
                
                weeksList.appendChild(weekEl);
                
                weekEl.addEventListener('click', () => {
                    this.viewWeekFromArchive(weekKey, week);
                });
            });
        });
    }
    
    viewWeekFromArchive(weekKey, weekData) {
        document.getElementById('view-week-title').textContent = weekData.period;
        
        const viewContent = document.getElementById('week-view-content');
        viewContent.innerHTML = '';
        
        const statsHTML = `
            <div class="stats-grid">
                <div class="stat-box">
                    <div class="stat-number">${weekData.stats.total}</div>
                    <div class="stat-label">TOTAL QUESTS</div>
                </div>
                <div class="stat-box completed">
                    <div class="stat-number">${weekData.stats.completed}</div>
                    <div class="stat-label">COMPLETED</div>
                </div>
                <div class="stat-box incomplete">
                    <div class="stat-number">${weekData.stats.incomplete}</div>
                    <div class="stat-label">INCOMPLETE</div>
                </div>
            </div>
        `;
        
        viewContent.innerHTML += statsHTML;
        
        Object.keys(weekData.quests).forEach(dateKey => {
            const daySection = document.createElement('div');
            daySection.className = 'day-section';
            daySection.style.marginBottom = '25px';
            daySection.innerHTML = `<h3 style="color: #ff6b9d; margin-bottom: 15px; font-size: 13px;">${dateKey}</h3>`;
            
            const questsList = document.createElement('div');
            questsList.className = 'quests-list';
            
            weekData.quests[dateKey].forEach(quest => {
                const questEl = document.createElement('div');
                questEl.className = `report-quest-item ${quest.status.replace(' ', '-')}`;
                questEl.innerHTML = `
                    <div class="report-quest-content">
                        <div class="report-quest-title">${quest.title}</div>
                        <div class="report-quest-meta">
                            ${quest.priority.toUpperCase()} PRIORITY
                            ${quest.time ? ` • ${quest.time}` : ''}
                        </div>
                    </div>
                    <div class="report-quest-status status-${quest.status.replace(' ', '-')}">
                        ${this.getStatusIcon(quest.status)} ${quest.status.toUpperCase()}
                    </div>
                `;
                questsList.appendChild(questEl);
            });
            
            daySection.appendChild(questsList);
            viewContent.appendChild(daySection);
        });
        
        this.switchPage('week-view-page');
    }
    
    moveToNextWeek() {
        this.currentWeek = this.getWeekDates(1);
        this.renderWeekCalendar();
    }
    
    moveToPrevWeek() {
        this.currentWeek = this.getWeekDates(-1);
        this.renderWeekCalendar();
    }
    
    checkWeekCompletion() {
        if (this.settings.autoComplete !== 'on') return;
        
        const now = new Date();
        if (now > this.currentWeek.end) {
            let hasUnfinished = false;
            const startDate = new Date(this.currentWeek.start);
            const endDate = new Date(this.currentWeek.end);
            
            for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                const dateKey = this.formatDate(d);
                if (this.quests[dateKey]) {
                    this.quests[dateKey].forEach(quest => {
                        if (quest.status === 'not started' || quest.status === 'in progress') {
                            quest.status = 'not done';
                            hasUnfinished = true;
                        }
                    });
                }
            }
            
            if (hasUnfinished) {
                this.saveToStorage('quests', this.quests);
                
                if (this.settings.weekEndAlert) {
                    setTimeout(() => {
                        this.showWeekEndNotification();
                    }, 1000);
                }
            }
        }
    }
    
    showWeekEndNotification() {
        const notification = document.getElementById('week-end-notification');
        notification.classList.add('active');
    }
    
    startNewWeek() {
        this.saveToArchive();
        this.currentWeek = this.getCurrentWeek();
        this.quests = {};
        this.saveToStorage('quests', this.quests);
        this.renderWeekCalendar();
        this.closeNotification();
        this.showAlert('New week started! Previous week saved to archive.');
    }
    
    updateTodayDate() {
        const today = new Date();
        document.getElementById('today-date').textContent = `Today: ${this.formatDate(today)}`;
    }
    
    loadSettings() {
        const dailyQuest = document.getElementById('daily-quest');
        if (dailyQuest) {
            dailyQuest.value = this.settings.dailyQuest;
            dailyQuest.addEventListener('change', () => {
                this.settings.dailyQuest = dailyQuest.value;
                this.saveToStorage('settings', this.settings);
            });
        }
        
        if (document.getElementById('quest-limit')) {
            document.getElementById('quest-limit').value = this.settings.questLimit;
            document.getElementById('auto-week').value = this.settings.autoComplete;
            document.getElementById('daily-reminder').checked = this.settings.dailyReminder;
            document.getElementById('week-end-alert').checked = this.settings.weekEndAlert;
            document.getElementById('theme').value = this.settings.theme;
            document.getElementById('enable-petals').checked = this.settings.enablePetals;
        }
    }
    
    saveSettings() {
        this.settings.questLimit = parseInt(document.getElementById('quest-limit').value) || 8;
        this.settings.autoComplete = document.getElementById('auto-week').value;
        this.settings.dailyReminder = document.getElementById('daily-reminder').checked;
        this.settings.weekEndAlert = document.getElementById('week-end-alert').checked;
        this.settings.theme = document.getElementById('theme').value;
        this.settings.enablePetals = document.getElementById('enable-petals').checked;
        
        this.saveToStorage('settings', this.settings);
        
        // Пересоздаем лепестки если настройка изменилась
        this.createFallingPetals();
        
        this.showAlert('Settings saved successfully!');
    }
    
    resetData() {
        if (confirm('ARE YOU SURE? THIS WILL DELETE ALL QUEST DATA!')) {
            this.quests = {};
            this.archive = {};
            this.saveToStorage('quests', this.quests);
            this.saveToStorage('archive', this.archive);
            
            this.renderWeekCalendar();
            this.updateProductivity();
            this.showAlert('All quest data has been reset!');
        }
    }
    
    closeModal(modalId) {
        const modal = document.getElementById(modalId);
        modal.classList.remove('active');
        this.editingQuest = null;
    }
    
    closeNotification() {
        const notification = document.getElementById('week-end-notification');
        notification.classList.remove('active');
    }
    
    showAlert(message) {
        alert(message);
    }
    
    setupEventListeners() {
        // Навигация по неделям
        document.getElementById('prev-week-btn').addEventListener('click', () => this.moveToPrevWeek());
        document.getElementById('next-week-btn').addEventListener('click', () => this.moveToNextWeek());
        
        // Навигация по страницам
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const pageId = e.currentTarget.dataset.page;
                this.switchPage(pageId);
            });
        });
        
        // Кнопки вверху
        document.getElementById('new-week-top-btn').addEventListener('click', () => {
            if (confirm('START NEW WEEK? CURRENT WEEK WILL BE ARCHIVED.')) {
                this.startNewWeek();
            }
        });
        
        document.getElementById('generate-report-top-btn').addEventListener('click', () => {
            this.generateReport();
            this.switchPage('report-page');
        });
        
        // Модальное окно квеста
        document.getElementById('save-quest').addEventListener('click', () => this.saveQuest());
        document.getElementById('cancel-quest').addEventListener('click', () => this.closeModal('quest-modal'));
        document.getElementById('close-quest-modal').addEventListener('click', () => this.closeModal('quest-modal'));
        
        // Кнопки приоритета
        document.querySelectorAll('.priority-option').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.priority-option').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
            });
        });
        
        // Уведомление о завершении недели
        document.getElementById('view-report-notif').addEventListener('click', () => {
            this.closeNotification();
            this.generateReport();
            this.switchPage('report-page');
        });
        
        document.getElementById('new-week-notif').addEventListener('click', () => this.startNewWeek());
        
        // Навигация по годам в архиве
        document.getElementById('prev-year-btn').addEventListener('click', () => {
            this.currentYear--;
            this.renderArchive();
        });
        
        document.getElementById('next-year-btn').addEventListener('click', () => {
            this.currentYear++;
            this.renderArchive();
        });
        
        // Поиск по дате
        document.getElementById('search-btn').addEventListener('click', () => {
            const start = document.getElementById('search-start').value;
            const end = document.getElementById('search-end').value;
            
            if (start && end) {
                const startDate = new Date(start);
                const day = startDate.getDay();
                const diff = startDate.getDate() - day + (day === 0 ? -6 : 1);
                startDate.setDate(diff);
                
                const endDate = new Date(startDate);
                endDate.setDate(startDate.getDate() + 6);
                
                this.currentWeek = { start: startDate, end: endDate };
                this.renderWeekCalendar();
                this.switchPage('calendar-page');
            }
        });
        
        // Кнопка "Назад" из архива
        document.getElementById('back-to-archive').addEventListener('click', () => {
            this.switchPage('archive-page');
        });
        
        // Настройки
        document.getElementById('save-settings').addEventListener('click', () => this.saveSettings());
        document.getElementById('reset-data').addEventListener('click', () => this.resetData());
        
        // Закрытие модальных окон по клику на фон
        document.querySelectorAll('.modal-backdrop, .notification-backdrop').forEach(backdrop => {
            backdrop.addEventListener('click', (e) => {
                if (e.target === backdrop) {
                    const modal = e.target.closest('.modal, .notification');
                    modal.classList.remove('active');
                    if (modal.id === 'quest-modal') {
                        this.editingQuest = null;
                    }
                }
            });
        });
        
        // Обработка клавиши Escape
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                const activeModal = document.querySelector('.modal.active');
                if (activeModal) {
                    activeModal.classList.remove('active');
                    if (activeModal.id === 'quest-modal') {
                        this.editingQuest = null;
                    }
                }
                
                const activeNotification = document.querySelector('.notification.active');
                if (activeNotification) {
                    activeNotification.classList.remove('active');
                }
            }
        });
    }
    
    loadFromStorage(key) {
        const data = localStorage.getItem(`weekly-quest-${key}`);
        return data ? JSON.parse(data) : null;
    }
    
    saveToStorage(key, data) {
        localStorage.setItem(`weekly-quest-${key}`, JSON.stringify(data));
    }
}

// Инициализация при загрузке страницы
document.addEventListener('DOMContentLoaded', () => {
    window.questLog = new WeeklyQuestLog();
});