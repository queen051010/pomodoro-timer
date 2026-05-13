// Timer States
const STATES = {
  WORK: 'work',
  SHORT_BREAK: 'short-break',
  LONG_BREAK: 'long-break'
};

// Default Timer Configuration (in minutes)
const DEFAULT_CONFIG = {
  [STATES.WORK]: 25,
  [STATES.SHORT_BREAK]: 5,
  [STATES.LONG_BREAK]: 15
};

// State Messages
const STATE_MESSAGES = {
  [STATES.WORK]: '把一段时间留给真正重要的事',
  [STATES.SHORT_BREAK]: '稍作休息，让思绪沉淀',
  [STATES.LONG_BREAK]: '好好休息，恢复精力'
};

// Load/Save configuration
function loadConfig() {
  const saved = localStorage.getItem('timerConfig');
  return saved ? JSON.parse(saved) : { ...DEFAULT_CONFIG };
}

function saveConfig(config) {
  localStorage.setItem('timerConfig', JSON.stringify(config));
}

// Global State
let timerConfig = loadConfig();
let currentState = STATES.WORK;
let timeLeft = timerConfig[STATES.WORK] * 60;
let totalTime = timerConfig[STATES.WORK] * 60;
let timerInterval = null;
let isRunning = false;
let completedPomodoros = 0;
let soundEnabled = true;
let notificationPermission = false;
let tasks = [];

// DOM Elements - cached
let minutesDisplay;
let secondsDisplay;
let timerMessage;
let pomodoroCount;
let progressInfo;
let startBtn;
let pauseBtn;
let resetBtn;
let progressBar;
let notificationSound;
let soundBtn;
let soundText;
let notificationBtn;
let notificationText;
let modeTabs;
let taskHeader;
let taskToggle;
let taskContent;
let taskInput;
let taskAddBtn;
let taskList;
let taskCount;
let settingsToggle;
let settingsContent;
let workDurationInput;
let shortBreakDurationInput;
let longBreakDurationInput;

// Initialize DOM elements
function initDOM() {
  minutesDisplay = document.getElementById('minutes');
  secondsDisplay = document.getElementById('seconds');
  timerMessage = document.getElementById('timerMessage');
  pomodoroCount = document.getElementById('pomodoroCount');
  progressInfo = document.getElementById('progressInfo');
  startBtn = document.getElementById('startBtn');
  pauseBtn = document.getElementById('pauseBtn');
  resetBtn = document.getElementById('resetBtn');
  progressBar = document.getElementById('progressBar');
  notificationSound = document.getElementById('notificationSound');
  soundBtn = document.getElementById('soundBtn');
  soundText = document.getElementById('soundText');
  notificationBtn = document.getElementById('notificationBtn');
  notificationText = document.getElementById('notificationText');
  modeTabs = document.querySelectorAll('.mode-tab');
  taskHeader = document.getElementById('taskHeader');
  taskToggle = document.getElementById('taskToggle');
  taskContent = document.getElementById('taskContent');
  taskInput = document.getElementById('taskInput');
  taskAddBtn = document.getElementById('taskAddBtn');
  taskList = document.getElementById('taskList');
  taskCount = document.getElementById('taskCount');
  settingsToggle = document.getElementById('settingsToggle');
  settingsContent = document.getElementById('settingsContent');
  workDurationInput = document.getElementById('workDuration');
  shortBreakDurationInput = document.getElementById('shortBreakDuration');
  longBreakDurationInput = document.getElementById('longBreakDuration');

  console.log('DOM elements initialized');
}

// Timer Functions
function startTimer() {
  console.log('Start timer clicked');
  if (!isRunning) {
    isRunning = true;
    startBtn.disabled = true;
    pauseBtn.disabled = false;

    timerInterval = setInterval(() => {
      timeLeft--;
      updateDisplay();
      updateProgressBar();

      if (timeLeft <= 0) {
        timerComplete();
      }
    }, 1000);
  }
}

function pauseTimer() {
  console.log('Pause timer clicked');
  isRunning = false;
  clearInterval(timerInterval);
  startBtn.disabled = false;
  pauseBtn.disabled = true;
}

function resetTimer() {
  console.log('Reset timer clicked');
  pauseTimer();
  timeLeft = timerConfig[currentState] * 60;
  totalTime = timeLeft;
  updateDisplay();
  updateProgressBar();
}

function skipToNext() {
  pauseTimer();
  switchToNextState();
}

function timerComplete() {
  pauseTimer();

  if (soundEnabled) {
    playNotification();
  }

  if (currentState === STATES.WORK) {
    completedPomodoros++;
    saveTodayCount();
    updatePomodoroCount();
    updateProgressInfo();
  }

  const nextState = getNextState();
  showNotification(nextState);

  if (currentState === STATES.LONG_BREAK) {
    completedPomodoros = 0;
    updateProgressInfo();
  }

  switchToNextState();
}

function switchToNextState() {
  currentState = getNextState();
  switchMode(currentState);
}

function switchMode(mode) {
  currentState = mode;
  timeLeft = timerConfig[currentState] * 60;
  totalTime = timeLeft;

  modeTabs.forEach(tab => {
    tab.classList.toggle('active', tab.dataset.mode === mode);
  });

  updateProgressBarClass();
  updateDisplay();
  updateProgressBar();
  updateMessage();
}

function getNextState() {
  if (currentState === STATES.WORK) {
    return (completedPomodoros % 4 === 0) ? STATES.LONG_BREAK : STATES.SHORT_BREAK;
  }
  return STATES.WORK;
}

function updateDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  minutesDisplay.textContent = String(minutes).padStart(2, '0');
  secondsDisplay.textContent = String(seconds).padStart(2, '0');
}

function updateMessage() {
  timerMessage.textContent = STATE_MESSAGES[currentState];
}

function updateProgressBar() {
  const progress = ((totalTime - timeLeft) / totalTime) * 100;
  progressBar.style.width = `${progress}%`;
}

function updateProgressBarClass() {
  progressBar.className = 'progress-bar';
  if (currentState === STATES.SHORT_BREAK) {
    progressBar.classList.add('short-break');
  } else if (currentState === STATES.LONG_BREAK) {
    progressBar.classList.add('long-break');
  }
}

function updateProgressInfo() {
  const current = completedPomodoros % 4;
  progressInfo.textContent = `番茄进度 ${current}/4 · 每4个进入长休息`;
}

function updatePomodoroCount() {
  pomodoroCount.textContent = getTodayCount();
}

function playNotification() {
  notificationSound.play().catch(err => {
    console.log('Audio play failed:', err);
  });
}

function showNotification(nextState) {
  if (!notificationPermission) return;

  const title = 'Focus Timer';
  let body = '';

  if (currentState === STATES.WORK) {
    body = `完成一个专注时段\n接下来${nextState === STATES.LONG_BREAK ? '长休息' : '短休息'}`;
  } else {
    body = `休息结束\n准备开始专注`;
  }

  if (window.electronAPI && window.electronAPI.showNotification) {
    window.electronAPI.showNotification(title, body);
  }
}

// Today's count with localStorage
function getTodayCount() {
  const data = localStorage.getItem('pomodoroData');
  if (!data) return 0;

  const { date, count } = JSON.parse(data);
  const today = new Date().toDateString();

  if (date === today) {
    return count;
  }
  return 0;
}

function saveTodayCount() {
  const today = new Date().toDateString();
  const currentCount = getTodayCount() + 1;

  localStorage.setItem('pomodoroData', JSON.stringify({
    date: today,
    count: currentCount
  }));
}

function loadTodayCount() {
  updatePomodoroCount();
}

// Task Management
function loadTasks() {
  const saved = localStorage.getItem('tasks');
  tasks = saved ? JSON.parse(saved) : [];
  renderTasks();
}

function saveTasks() {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function addTask() {
  const text = taskInput.value.trim();
  if (!text) return;

  tasks.push({
    id: Date.now(),
    text: text,
    completed: false
  });

  taskInput.value = '';
  saveTasks();
  renderTasks();
}

function toggleTask(id) {
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks();
    renderTasks();
  }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

function renderTasks() {
  taskList.innerHTML = '';

  tasks.forEach(task => {
    const item = document.createElement('div');
    item.className = 'task-item';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.addEventListener('change', () => toggleTask(task.id));

    const text = document.createElement('span');
    text.className = 'task-text';
    if (task.completed) text.classList.add('completed');
    text.textContent = task.text;

    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'task-delete';
    deleteBtn.textContent = '✕';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    item.appendChild(checkbox);
    item.appendChild(text);
    item.appendChild(deleteBtn);
    taskList.appendChild(item);
  });

  const uncompletedCount = tasks.filter(t => !t.completed).length;
  taskCount.textContent = uncompletedCount;
}

function toggleTaskSection() {
  const isExpanded = taskContent.classList.contains('expanded');
  taskContent.classList.toggle('expanded');
  taskToggle.textContent = isExpanded ? '∨' : '∧';
}

// Settings Management
function initSettings() {
  workDurationInput.value = timerConfig[STATES.WORK];
  shortBreakDurationInput.value = timerConfig[STATES.SHORT_BREAK];
  longBreakDurationInput.value = timerConfig[STATES.LONG_BREAK];
}

function updateTimerConfig() {
  timerConfig[STATES.WORK] = parseInt(workDurationInput.value) || 25;
  timerConfig[STATES.SHORT_BREAK] = parseInt(shortBreakDurationInput.value) || 5;
  timerConfig[STATES.LONG_BREAK] = parseInt(longBreakDurationInput.value) || 15;

  saveConfig(timerConfig);
  resetTimer();
}

function toggleSettings() {
  const isExpanded = settingsContent.classList.contains('expanded');
  settingsContent.classList.toggle('expanded');
  settingsToggle.textContent = isExpanded ? '设置 ∨' : '设置 ∧';
}

// Sound toggle
function toggleSound() {
  soundEnabled = !soundEnabled;
  soundBtn.classList.toggle('active', soundEnabled);
  soundText.textContent = soundEnabled ? '声音' : '静音';
}

// Notification permission
async function requestNotificationPermission() {
  if (!('Notification' in window)) {
    notificationText.textContent = '不支持';
    return;
  }

  if (Notification.permission === 'granted') {
    notificationPermission = true;
    notificationBtn.classList.add('active');
    notificationText.textContent = '已开启';
  } else if (Notification.permission !== 'denied') {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      notificationPermission = true;
      notificationBtn.classList.add('active');
      notificationText.textContent = '已开启';
    } else {
      notificationText.textContent = '未开启';
    }
  } else {
    notificationText.textContent = '已拒绝';
  }
}

// Keyboard shortcuts
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (isRunning) {
        pauseTimer();
      } else {
        startTimer();
      }
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      resetTimer();
    } else if (e.key === 's' || e.key === 'S') {
      e.preventDefault();
      skipToNext();
    }
  });
}

// Main initialization
function init() {
  console.log('Initializing app...');

  // Initialize DOM
  initDOM();

  // Initialize data
  loadTodayCount();
  updateDisplay();
  updateProgressBar();
  updateMessage();
  updateProgressInfo();
  loadTasks();
  initSettings();
  requestNotificationPermission();

  // Bind events
  console.log('Binding events...');
  startBtn.onclick = startTimer;
  pauseBtn.onclick = pauseTimer;
  resetBtn.onclick = resetTimer;

  modeTabs.forEach(tab => {
    tab.onclick = () => {
      if (!isRunning) {
        switchMode(tab.dataset.mode);
      }
    };
  });

  taskHeader.onclick = toggleTaskSection;
  taskAddBtn.onclick = addTask;
  taskInput.onkeypress = (e) => {
    if (e.key === 'Enter') addTask();
  };

  settingsToggle.onclick = toggleSettings;
  workDurationInput.onchange = updateTimerConfig;
  shortBreakDurationInput.onchange = updateTimerConfig;
  longBreakDurationInput.onchange = updateTimerConfig;

  soundBtn.onclick = toggleSound;
  notificationBtn.onclick = requestNotificationPermission;

  setupKeyboardShortcuts();

  console.log('App initialized successfully!');
}

// Run init when script loads (script is at bottom of body)
init();
