
// ==========================================
// SKILLER - MAIN APPLICATION
// Created by Ansh JAYASAWAL
// ==========================================

const STORAGE_KEY = "skillerData";

const today = () => {
    const d = new Date();
    return [
        d.getFullYear(),
        String(d.getMonth() + 1).padStart(2, "0"),
        String(d.getDate()).padStart(2, "0")
    ].join("-");
};

function loadData() {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
        if (saved && typeof saved === "object") return saved;
    } catch (error) {
        console.error("Could not load saved data:", error);
    }

    return {
        tasks: [],
        skills: [],
        achievements: [],
        dailyFocus: {},
        productiveDates: [],
        longestStreak: 0,
        taskGoal: 5,
        focusGoal: 120
    };
}

let data = loadData();

data.tasks = Array.isArray(data.tasks) ? data.tasks : [];
data.skills = Array.isArray(data.skills) ? data.skills : [];
data.achievements = Array.isArray(data.achievements) ? data.achievements : [];
data.dailyFocus = data.dailyFocus || {};
data.productiveDates = Array.isArray(data.productiveDates)
    ? data.productiveDates : [];

data.taskGoal = Number(data.taskGoal) || 5;
data.focusGoal = Number(data.focusGoal) || 120;
data.longestStreak = Number(data.longestStreak) || 0;

let timerSeconds = 1500;
let timerInterval = null;
let timerRunning = false;

const $ = id => document.getElementById(id);

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, c => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[c]);
}

function generateId() {
    return Date.now().toString(36) +
        Math.random().toString(36).slice(2, 8);
}

// ==========================================
// DATE AND STREAK SYSTEM
// ==========================================

function markProductiveDay() {
    const date = today();

    if (!data.productiveDates.includes(date)) {
        data.productiveDates.push(date);
    }

    updateStreak();
}

function updateStreak() {
    const dates = [...new Set(data.productiveDates)].sort();

    let current = 0;
    let longest = 0;
    let previous = null;

    dates.forEach(date => {
        const currentDate = new Date(date + "T12:00:00");

        if (previous) {
            const difference = Math.round(
                (currentDate - previous) / 86400000
            );

            if (difference === 1) {
                current++;
            } else {
                current = 1;
            }
        } else {
            current = 1;
        }

        longest = Math.max(longest, current);
        previous = currentDate;
    });

    data.longestStreak = Math.max(data.longestStreak, longest);

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    const yesterdayKey = [
        yesterday.getFullYear(),
        String(yesterday.getMonth() + 1).padStart(2, "0"),
        String(yesterday.getDate()).padStart(2, "0")
    ].join("-");

    if (data.productiveDates.includes(today())) {
        let streak = 0;
        let check = new Date();

        while (true) {
            const key = [
                check.getFullYear(),
                String(check.getMonth() + 1).padStart(2, "0"),
                String(check.getDate()).padStart(2, "0")
            ].join("-");

            if (!data.productiveDates.includes(key)) break;

            streak++;
            check.setDate(check.getDate() - 1);
        }

        window.currentStreak = streak;
    } else if (data.productiveDates.includes(yesterdayKey)) {
        let streak = 0;
        let check = new Date(yesterdayKey + "T12:00:00");

        while (true) {
            const key = [
                check.getFullYear(),
                String(check.getMonth() + 1).padStart(2, "0"),
                String(check.getDate()).padStart(2, "0")
            ].join("-");

            if (!data.productiveDates.includes(key)) break;

            streak++;
            check.setDate(check.getDate() - 1);
        }

        window.currentStreak = streak;
    } else {
        window.currentStreak = 0;
    }
}

// ==========================================
// TASK MANAGEMENT
// ==========================================

function addTask() {
    const input = $("taskInput");
    const name = input.value.trim();

    if (!name) {
        alert("Enter a task first.");
        return;
    }

    data.tasks.push({
        id: generateId(),
        name: name,
        date: today(),
        completed: false,
        completedDate: null
    });

    input.value = "";
    saveData();
    renderApp();
}

function toggleTask(id) {
    const task = data.tasks.find(t => t.id === id);
    if (!task) return;

    task.completed = !task.completed;
    task.completedDate = task.completed ? today() : null;

    if (task.completed) markProductiveDay();

    saveData();
    checkAchievements();
    renderApp();
}

function deleteTask(id) {
    data.tasks = data.tasks.filter(t => t.id !== id);
    saveData();
    renderApp();
}

function renderTasks() {
    const container = $("taskList");

    const tasks = data.tasks.filter(t => t.date === today());

    if (!tasks.length) {
        container.innerHTML =
            '<p class="empty-message">No tasks yet. Add your first task.</p>';
    } else {
        container.innerHTML = tasks.map(task => `
            <div class="task-item ${task.completed ? "completed" : ""}">
                <span>${escapeHTML(task.name)}</span>
                <div class="task-actions">
                    <button data-action="toggle-task"
                        data-id="${task.id}">
                        ${task.completed ? "Undo" : "Done"}
                    </button>
                    <button data-action="delete-task"
                        data-id="${task.id}">
                        Delete
                    </button>
                </div>
            </div>
        `).join("");
    }
}

// ==========================================
// SKILL TRACKER
// ==========================================

function addSkill() {
    const input = $("skillInput");
    const name = input.value.trim();

    if (!name) {
        alert("Enter a skill name.");
        return;
    }

    const exists = data.skills.some(
        s => s.name.toLowerCase() === name.toLowerCase()
    );

    if (exists) {
        alert("This skill already exists.");
        return;
    }

    const skill = {
        id: generateId(),
        name: name,
        progress: 0,
        goal: 100
    };

    data.skills.push(skill);
    SkillHistory.record(skill);

    input.value = "";

    saveData();
    checkAchievements();
    renderApp();
}

function updateSkill(id, amount) {
    const skill = data.skills.find(s => s.id === id);
    if (!skill) return;

    skill.progress = Math.min(
        100,
        Math.max(0, Number(skill.progress) + amount)
    );

    SkillHistory.record(skill);

    saveData();
    checkAchievements();
    renderApp();
}

function setSkillGoal(id) {
    const skill = data.skills.find(s => s.id === id);
    if (!skill) return;

    const answer = prompt(
        "Set a progress target for " + skill.name + " (1-100):",
        skill.goal
    );

    if (answer === null) return;

    const goal = Number(answer);

    if (!Number.isInteger(goal) || goal < 1 || goal > 100) {
        alert("Enter a whole number between 1 and 100.");
        return;
    }

    skill.goal = goal;

    saveData();
    renderApp();
}

function deleteSkill(id) {
    if (!confirm("Delete this skill and its individual goal?")) return;

    data.skills = data.skills.filter(s => s.id !== id);

    saveData();
    renderApp();
}

function renderSkills() {
    const container = $("skillList");

    if (!data.skills.length) {
        container.innerHTML =
            '<p class="empty-message">No skills added yet.</p>';
    } else {
        container.innerHTML = data.skills.map(skill => `
            <div class="skill-item">
                <h3>${escapeHTML(skill.name)}</h3>
                <p>Progress: ${skill.progress}%</p>

                <div class="progress-track">
                    <div class="progress-fill"
                        style="width:${skill.progress}%"></div>
                </div>

                <div class="skill-buttons">
                    <button data-action="update-skill"
                        data-id="${skill.id}" data-amount="1">+1%</button>
                    <button data-action="update-skill"
                        data-id="${skill.id}" data-amount="5">+5%</button>
                    <button data-action="update-skill"
                        data-id="${skill.id}" data-amount="-5">-5%</button>
                    <button data-action="delete-skill"
                        data-id="${skill.id}">Delete</button>
                </div>
            </div>
        `).join("");
    }
}

// ==========================================
// FOCUS TIMER
// ==========================================

function displayTimer() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    $("timerDisplay").textContent =
        String(minutes).padStart(2, "0") + ":" +
        String(seconds).padStart(2, "0");
}

function startTimer() {
    if (timerRunning) return;

    timerRunning = true;
    $("timerStatus").textContent = "Focus session running.";

    timerInterval = setInterval(() => {
        timerSeconds--;
        displayTimer();

        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;
            timerRunning = false;

            const date = today();

            data.dailyFocus[date] =
                Number(data.dailyFocus[date] || 0) + 25;

            markProductiveDay();
            timerSeconds = 1500;

            saveData();
            checkAchievements();
            renderApp();

            $("timerStatus").textContent =
                "Focus session completed! 25 minutes added.";
            alert("Focus session completed!");
        }
    }, 1000);
}

function pauseTimer() {
    if (timerInterval) clearInterval(timerInterval);

    timerInterval = null;
    timerRunning = false;

    $("timerStatus").textContent = "Timer paused.";
}

function resetTimer() {
    pauseTimer();
    timerSeconds = 1500;
    displayTimer();
    $("timerStatus").textContent = "Timer reset.";
}

// ==========================================
// ACHIEVEMENTS
// ==========================================

const achievementDefinitions = [
    {
        id: "first-step",
        name: "First Step",
        description: "Complete your first task.",
        icon: "🚀",
        check: () => data.tasks.some(t => t.completed)
    },
    {
        id: "task-master",
        name: "Task Master",
        description: "Complete 10 tasks.",
        icon: "🏆",
        check: () => data.tasks.filter(t => t.completed).length >= 10
    },
    {
        id: "skill-builder",
        name: "Skill Builder",
        description: "Add your first skill.",
        icon: "📚",
        check: () => data.skills.length >= 1
    },
    {
        id: "skill-champion",
        name: "Skill Champion",
        description: "Reach 100% in a skill.",
        icon: "⭐",
        check: () => data.skills.some(s => Number(s.progress) >= 100)
    },
    {
        id: "focused-mind",
        name: "Focused Mind",
        description: "Complete 25 focus minutes in one day.",
        icon: "🧠",
        check: () => Object.values(data.dailyFocus).some(v => v >= 25)
    },
    {
        id: "deep-focus",
        name: "Deep Focus",
        description: "Complete 120 focus minutes in one day.",
        icon: "🎯",
        check: () => Object.values(data.dailyFocus).some(v => v >= 120)
    },
    {
        id: "week-warrior",
        name: "Week Warrior",
        description: "Build a 7-day streak.",
        icon: "🔥",
        check: () => data.longestStreak >= 7
    },
    {
        id: "goal-achiever",
        name: "Goal Achiever",
        description: "Reach an individual skill goal.",
        icon: "🥇",
        check: () => data.skills.some(
            s => Number(s.progress) >= Number(s.goal)
        )
    }
];

function checkAchievements() {
    achievementDefinitions.forEach(achievement => {
        if (
            achievement.check() &&
            !data.achievements.includes(achievement.id)
        ) {
            data.achievements.push(achievement.id);
        }
    });

    saveData();
}

function renderAchievements() {
    const container = $("achievementList");

    container.innerHTML = achievementDefinitions.map(a => {
        const unlocked = data.achievements.includes(a.id);

        return `
            <div class="achievement-item ${unlocked ? "" : "locked"}">
                <span class="achievement-icon">${a.icon}</span>
                <div>
                    <strong>${a.name}</strong>
                    <p>${a.description}</p>
                    <small>${unlocked ? "Unlocked" : "Locked"}</small>
                </div>
            </div>
        `;
    }).join("");
}

// ==========================================
// WEEKLY PERFORMANCE
// ==========================================

function renderWeeklyPerformance() {
    const container = $("weeklyPerformance");
    const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let html = "";

    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);

        const key = [
            date.getFullYear(),
            String(date.getMonth() + 1).padStart(2, "0"),
            String(date.getDate()).padStart(2, "0")
        ].join("-");

        const minutes = Number(data.dailyFocus[key] || 0);
        const completed = data.tasks.filter(
            t => t.completedDate === key
        ).length;

        const width = Math.min(100, minutes / 120 * 100);

        html += `
            <div class="week-day">
                <strong>${days[date.getDay()]} - ${key}</strong>
                <p>${completed} tasks completed | ${minutes} focus minutes</p>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${width}%"></div>
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

// ==========================================
// DAILY GOALS
// ==========================================

function saveDailyGoals() {
    const taskGoal = Number($("taskGoalInput").value);
    const focusGoal = Number($("focusGoalInput").value);

    if (
        !Number.isInteger(taskGoal) || taskGoal < 1 ||
        !Number.isInteger(focusGoal) || focusGoal < 1
    ) {
        alert("Enter valid daily goals.");
        return;
    }

    data.taskGoal = taskGoal;
    data.focusGoal = focusGoal;

    saveData();
    renderApp();

    $("dailyGoalStatus").textContent = "Daily goals saved successfully.";
}

// ==========================================
// DASHBOARD
// ==========================================

function renderDashboard() {
    const tasks = data.tasks.filter(t => t.date === today());
    const completed = tasks.filter(t => t.completed).length;
    const focus = Number(data.dailyFocus[today()] || 0);

    $("taskStat").textContent = completed + "/" + tasks.length;
    $("focusStat").textContent = focus;
    $("streakStat").textContent =
        (window.currentStreak || 0) + " days";
    $("skillStat").textContent = data.skills.length;

    const taskPercent = Math.round(
        completed / data.taskGoal * 100
    );

    const focusPercent = Math.round(
        focus / data.focusGoal * 100
    );

    const dailyPercent = Math.round(
        (Math.min(100, taskPercent) +
        Math.min(100, focusPercent)) / 2
    );

    $("dailyProgress").style.width = dailyPercent + "%";
    $("dailyProgressText").textContent =
        dailyPercent + "% daily goal progress";

    $("dailySummary").textContent =
        completed + " of " + data.taskGoal +
        " target tasks completed. " +
        focus + " of " + data.focusGoal +
        " target focus minutes completed.";

    $("taskGoalInput").value = data.taskGoal;
    $("focusGoalInput").value = data.focusGoal;

    $("dailyGoalStatus").textContent =
        (completed >= data.taskGoal &&
        focus >= data.focusGoal)
            ? "All daily goals achieved!"
            : "Keep working towards your daily goals.";
}

// ==========================================
// MAIN RENDER FUNCTION
// ==========================================

function renderApp() {
    updateStreak();
    renderTasks();
    renderSkills();
    renderDashboard();
    renderWeeklyPerformance();
    renderAchievements();

    SkillAnalytics.render(data);
    SkillHistory.render();
    SkillGoals.render(data.skills);
}

// ==========================================
// BUTTON AND EVENT HANDLERS
// ==========================================

$("addTask").addEventListener("click", addTask);
$("addSkill").addEventListener("click", addSkill);

$("taskInput").addEventListener("keydown", e => {
    if (e.key === "Enter") addTask();
});

$("skillInput").addEventListener("keydown", e => {
    if (e.key === "Enter") addSkill();
});

$("startTimer").addEventListener("click", startTimer);
$("pauseTimer").addEventListener("click", pauseTimer);
$("resetTimer").addEventListener("click", resetTimer);

$("saveDailyGoals").addEventListener("click", saveDailyGoals);

document.addEventListener("click", e => {
    const button = e.target.closest("[data-action]");
    if (!button) return;

    const action = button.dataset.action;
    const id = button.dataset.id;

    if (action === "toggle-task") toggleTask(id);
    if (action === "delete-task") deleteTask(id);

    if (action === "update-skill") {
        updateSkill(id, Number(button.dataset.amount));
    }

    if (action === "delete-skill") deleteSkill(id);
    if (action === "set-skill-goal") setSkillGoal(id);
});

// ==========================================
// INITIALIZATION
// ==========================================

function initializeApp() {
    $("currentDate").textContent =
        new Date().toLocaleDateString(undefined, {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric"
        });

    updateStreak();
    checkAchievements();
    displayTimer();
    renderApp();
}

initializeApp();
