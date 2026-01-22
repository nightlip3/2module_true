// Получаем элементы DOM
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const timeElement = document.getElementById('time');
const startScreen = document.getElementById('startScreen');
const endScreen = document.getElementById('endScreen');
const startButton = document.getElementById('startButton');
const restartButton = document.getElementById('restartButton');
const finalScoreElement = document.getElementById('finalScore');
const birdsShotElement = document.getElementById('birdsShot');

// Игровые переменные
let score = 0;
let gameTime = 120; // 2 минуты в секундах
let gameRunning = false;
let gameOver = false;
let lastTime = 0;

// Охотник (улучшенная модель человека)
const hunter = {
    x: canvas.width / 2 - 25,
    y: canvas.height - 100,
    width: 50,
    height: 90,
    speed: 7,
    bodyColor: '#4A752C', // Цвет куртки
    pantsColor: '#2F4F4F', // Цвет брюк
    skinColor: '#FFDAB9', // Цвет кожи
    hatColor: '#8B4513', // Цвет шляпы
    gunColor: '#696969', // Цвет ружья
    legPosition: 0, // Для анимации ходьбы
    direction: 1
};

// Массивы для объектов
let birds = [];
let bullets = [];
let particles = [];

// Типы птиц с разными характеристиками
const birdTypes = [
    { color: '#FF6347', width: 30, height: 20, speed: 3, score: 1 }, // Маленькая птица
    { color: '#32CD32', width: 40, height: 30, speed: 2, score: 1 }, // Средняя птица
    { color: '#1E90FF', width: 50, height: 40, speed: 1, score: 1 }  // Большая птица
];

// Управление
const keys = {
    left: false, // A
    right: false, // D
    space: false // Пробел
};

// Инициализация игры
function init() {
    // Обработчики событий для клавиатуры
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    
    // Кнопки начала игры и перезапуска
    startButton.addEventListener('click', startGame);
    restartButton.addEventListener('click', restartGame);
    
    // Создаем несколько птиц в начале
    for (let i = 0; i < 5; i++) {
        setTimeout(() => createBird(), i * 500);
    }
}

// Обработчики клавиш
function handleKeyDown(e) {
    if (e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') keys.left = true;
    if (e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') keys.right = true;
    if (e.key === ' ' && !keys.space) {
        keys.space = true;
        if (gameRunning) shoot();
    }
}

function handleKeyUp(e) {
    if (e.key === 'a' || e.key === 'A' || e.key === 'ф' || e.key === 'Ф') keys.left = false;
    if (e.key === 'd' || e.key === 'D' || e.key === 'в' || e.key === 'В') keys.right = false;
    if (e.key === ' ') keys.space = false;
}

// Запуск игры
function startGame() {
    startScreen.classList.add('hidden');
    gameRunning = true;
    gameOver = false;
    score = 0;
    gameTime = 120;
    birds = [];
    bullets = [];
    particles = [];
    hunter.x = canvas.width / 2 - 25;
    hunter.legPosition = 0;
    updateScore();
    updateTimer();
    lastTime = performance.now();
    gameLoop();
}

// Перезапуск игры
function restartGame() {
    endScreen.classList.add('hidden');
    startGame();
}

// Игровой цикл
function gameLoop(currentTime = 0) {
    if (!gameRunning) return;
    
    const deltaTime = (currentTime - lastTime) / 1000; // В секундах
    lastTime = currentTime;
    
    update(deltaTime);
    render();
    
    if (gameTime <= 0) {
        endGame();
        return;
    }
    
    requestAnimationFrame(gameLoop);
}

// Обновление игрового состояния
function update(deltaTime) {
    // Анимация ходьбы охотника
    if (keys.left || keys.right) {
        hunter.legPosition += 0.3 * hunter.direction;
        if (hunter.legPosition > 1 || hunter.legPosition < -1) {
            hunter.direction *= -1;
        }
    } else {
        hunter.legPosition = 0;
    }
    
    // Обновление охотника
    if (keys.left && hunter.x > 0) {
        hunter.x -= hunter.speed;
    }
    if (keys.right && hunter.x < canvas.width - hunter.width) {
        hunter.x += hunter.speed;
    }
    
    // Обновление птиц
    for (let i = birds.length - 1; i >= 0; i--) {
        const bird = birds[i];
        bird.x += bird.speed;
        
        // Удаление птиц, вылетевших за экран
        if (bird.x > canvas.width) {
            birds.splice(i, 1);
        }
    }
    
    // Создание новых птиц (случайно)
    if (Math.random() < 0.03) {
        createBird();
    }
    
    // Обновление пуль
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        bullet.y -= bullet.speed;
        
        // Анимация пули (пульсация)
        bullet.pulse += 0.2;
        bullet.size = 6 + Math.sin(bullet.pulse) * 2;
        
        // Удаление пуль, вылетевших за экран
        if (bullet.y < 0) {
            bullets.splice(i, 1);
        }
        
        // Проверка столкновения пуль с птицами
        for (let j = birds.length - 1; j >= 0; j--) {
            const bird = birds[j];
            if (checkCollision(bullet, bird)) {
                // Создание эффекта попадания
                createHitEffect(bird.x + bird.width/2, bird.y + bird.height/2, bird.color);
                
                // Увеличение счета
                score += bird.score;
                updateScore();
                
                // Удаление птицы и пули
                birds.splice(j, 1);
                bullets.splice(i, 1);
                break;
            }
        }
    }
    
    // Обновление частиц
    for (let i = particles.length - 1; i >= 0; i--) {
        const particle = particles[i];
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life--;
        
        if (particle.life <= 0) {
            particles.splice(i, 1);
        }
    }
    
    // Обновление таймера
    gameTime -= deltaTime;
    updateTimer();
}

// Отрисовка игровых объектов
function render() {
    // Очистка холста
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Рисуем фон (небо и землю)
    // Небо
    ctx.fillStyle = '#87CEEB';
    ctx.fillRect(0, 0, canvas.width, canvas.height - 40);
    
    // Земля
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(0, canvas.height - 40, canvas.width, 40);
    
    // Трава
    ctx.fillStyle = '#4A752C';
    ctx.fillRect(0, canvas.height - 40, canvas.width, 10);
    
    // Рисуем облака
    drawClouds();
    
    // Рисуем птиц
    for (const bird of birds) {
        drawBird(bird);
    }
    
    // Рисуем охотника
    drawHunter();
    
    // Рисуем пули
    for (const bullet of bullets) {
        drawBullet(bullet);
    }
    
    // Рисуем частицы
    for (const particle of particles) {
        drawParticle(particle);
    }
}

// Рисуем охотника (улучшенная модель человека)
function drawHunter() {
    const h = hunter;
    
    // Ноги (брюки и ботинки)
    drawLeg(h.x + 15, h.y + h.height - 40, h.legPosition, h.pantsColor);
    drawLeg(h.x + h.width - 25, h.y + h.height - 40, -h.legPosition, h.pantsColor);
    
    // Тело (куртка)
    ctx.fillStyle = h.bodyColor;
    ctx.fillRect(h.x + 10, h.y + 20, h.width - 20, h.height - 40);
    
    // Руки
    ctx.fillStyle = h.skinColor;
    // Левая рука
    ctx.fillRect(h.x - 5, h.y + 30, 15, 40);
    // Правая рука (держит ружье)
    ctx.fillRect(h.x + h.width - 10, h.y + 30, 15, 40);
    
    // Голова
    ctx.fillStyle = h.skinColor;
    ctx.beginPath();
    ctx.arc(h.x + h.width/2, h.y, 20, 0, Math.PI * 2);
    ctx.fill();
    
    // Шляпа
    ctx.fillStyle = h.hatColor;
    ctx.fillRect(h.x + h.width/2 - 25, h.y - 25, 50, 15);
    ctx.beginPath();
    ctx.ellipse(h.x + h.width/2, h.y - 15, 20, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Ружье
    drawGun(h.x + h.width, h.y + 40);
    
    // Лицо
    drawFace(h.x + h.width/2, h.y);
}

// Рисуем ногу
function drawLeg(x, y, offset, pantsColor) {
    // Брюки
    ctx.fillStyle = pantsColor;
    ctx.fillRect(x, y, 20, 30);
    
    // Ботинки
    ctx.fillStyle = '#2F4F4F';
    ctx.fillRect(x - 5, y + 25, 30, 15);
    
    // Анимация ходьбы
    if (offset !== 0) {
        ctx.save();
        ctx.translate(x + 10, y + 30);
        ctx.rotate(offset * 0.3);
        ctx.fillStyle = pantsColor;
        ctx.fillRect(-10, -15, 20, 30);
        ctx.fillStyle = '#2F4F4F';
        ctx.fillRect(-15, 10, 30, 15);
        ctx.restore();
    }
}

// Рисуем ружье
function drawGun(x, y) {
    // Ствол
    ctx.fillStyle = hunter.gunColor;
    ctx.fillRect(x, y - 5, 40, 10);
    
    // Приклад
    ctx.fillStyle = '#8B4513';
    ctx.fillRect(x - 15, y - 10, 15, 20);
    
    // Спусковой крючок
    ctx.fillStyle = '#FFD700';
    ctx.beginPath();
    ctx.arc(x - 5, y + 3, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Прицел
    ctx.fillStyle = '#FF0000';
    ctx.beginPath();
    ctx.arc(x + 35, y, 2, 0, Math.PI * 2);
    ctx.fill();
}

// Рисуем лицо
function drawFace(x, y) {
    // Глаза
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(x - 8, y - 5, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 8, y - 5, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(x - 8, y - 5, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 8, y - 5, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Нос
    ctx.fillStyle = '#FFB6C1';
    ctx.beginPath();
    ctx.arc(x, y + 2, 3, 0, Math.PI * 2);
    ctx.fill();
    
    // Рот (улыбка)
    ctx.strokeStyle = '#8B0000';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y + 8, 6, 0.2, Math.PI - 0.2);
    ctx.stroke();
    
    // Борода (если нужно сделать охотника более взрослым)
    ctx.fillStyle = '#A9A9A9';
    ctx.beginPath();
    ctx.ellipse(x, y + 10, 12, 8, 0, 0, Math.PI * 2);
    ctx.fill();
}

// Создание птицы
function createBird() {
    const type = birdTypes[Math.floor(Math.random() * birdTypes.length)];
    const bird = {
        x: -type.width,
        y: 20 + Math.random() * (canvas.height / 2),
        width: type.width,
        height: type.height,
        color: type.color,
        speed: type.speed + Math.random() * 0.5,
        score: type.score,
        wingPosition: 0,
        wingDirection: 1
    };
    birds.push(bird);
}

// Рисуем птицу
function drawBird(bird) {
    // Тело птицы
    ctx.fillStyle = bird.color;
    ctx.beginPath();
    ctx.ellipse(bird.x + bird.width/2, bird.y + bird.height/2, bird.width/2, bird.height/2, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Крылья (анимация)
    bird.wingPosition += 0.2 * bird.wingDirection;
    if (bird.wingPosition > 1 || bird.wingPosition < -1) {
        bird.wingDirection *= -1;
    }
    
    ctx.fillStyle = bird.color;
    ctx.beginPath();
    ctx.ellipse(bird.x + bird.width/2, bird.y + bird.height/2, bird.width/3, bird.height/3, Math.PI/4 * bird.wingPosition, 0, Math.PI * 2);
    ctx.fill();
    
    // Глаз
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(bird.x + bird.width - 10, bird.y + 8, 4, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'black';
    ctx.beginPath();
    ctx.arc(bird.x + bird.width - 10, bird.y + 8, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Клюв
    ctx.fillStyle = '#FFA500';
    ctx.beginPath();
    ctx.moveTo(bird.x + bird.width, bird.y + 10);
    ctx.lineTo(bird.x + bird.width + 10, bird.y + 10);
    ctx.lineTo(bird.x + bird.width, bird.y + 15);
    ctx.fill();
}

// Стрельба
function shoot() {
    const bullet = {
        x: hunter.x + hunter.width + 35, // Стреляет из конца ствола
        y: hunter.y + 38,
        width: 12, // Увеличенная ширина
        height: 6, // Увеличенная высота
        speed: 15,
        color: '#FF4500', // Ярко-оранжевый цвет
        trailColor: '#FFD700', // Золотой для следа
        glowColor: '#FFFF00', // Ярко-желтый для свечения
        pulse: 0, // Для пульсации
        size: 8 // Начальный размер
    };
    bullets.push(bullet);
    
    // Эффект выстрела
    createMuzzleFlash(hunter.x + hunter.width + 35, hunter.y + 38);
    
    
}

// Эффект вспышки выстрела
function createMuzzleFlash(x, y) {
    for (let i = 0; i < 10; i++) {
        const particle = {
            x: x,
            y: y,
            size: Math.random() * 6 + 3,
            color: '#FFA500',
            vx: Math.random() * 5 - 2.5,
            vy: Math.random() * 3 - 1.5,
            life: Math.random() * 20 + 15
        };
        particles.push(particle);
    }
}

// Рисуем пулю (улучшенная версия)
function drawBullet(bullet) {
    // Сохраняем состояние контекста
    ctx.save();
    
    // Основная пуля с градиентом
    const gradient = ctx.createRadialGradient(
        bullet.x + bullet.width/2, bullet.y + bullet.height/2, 0,
        bullet.x + bullet.width/2, bullet.y + bullet.height/2, bullet.size
    );
    gradient.addColorStop(0, '#FFFFFF'); // Белый центр
    gradient.addColorStop(0.5, bullet.color); // Основной цвет
    gradient.addColorStop(1, '#FF0000'); // Красный край
    
    // Яркое свечение
    ctx.shadowColor = bullet.glowColor;
    ctx.shadowBlur = 15;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    
    // Рисуем пулю
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(
        bullet.x + bullet.width/2, 
        bullet.y + bullet.height/2, 
        bullet.size, 
        bullet.size * 0.7, 
        0, 0, Math.PI * 2
    );
    ctx.fill();
    
    // Яркое ядро пули
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(bullet.x + bullet.width/2, bullet.y + bullet.height/2, bullet.size * 0.5, 0, Math.PI * 2);
    ctx.fill();
    
    // Восстанавливаем контекст
    ctx.restore();
    
    // Длинный след от пули
    drawBulletTrail(bullet);
}

// Рисуем след от пули
function drawBulletTrail(bullet) {
    ctx.save();
    
    // Градиент для следа
    const trailLength = 30;
    const gradient = ctx.createLinearGradient(
        bullet.x - trailLength, bullet.y + bullet.height/2,
        bullet.x, bullet.y + bullet.height/2
    );
    gradient.addColorStop(0, 'rgba(255, 215, 0, 0)'); // Прозрачное начало
    gradient.addColorStop(0.3, 'rgba(255, 215, 0, 0.4)'); // Полупрозрачная середина
    gradient.addColorStop(1, 'rgba(255, 215, 0, 0.8)'); // Яркий конец
    
    // Свечение следа
    ctx.shadowColor = '#FFD700';
    ctx.shadowBlur = 10;
    
    // Рисуем след
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bullet.x - trailLength, bullet.y + bullet.height/2);
    ctx.lineTo(bullet.x, bullet.y + bullet.height/2);
    ctx.stroke();
    
    // Точечки в следе
    for (let i = 0; i < 5; i++) {
        const posX = bullet.x - (trailLength * i / 5);
        ctx.beginPath();
        ctx.arc(posX, bullet.y + bullet.height/2, 1 + Math.random(), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + Math.random() * 0.3})`;
        ctx.fill();
    }
    
    ctx.restore();
}

// Проверка столкновений
function checkCollision(obj1, obj2) {
    return obj1.x < obj2.x + obj2.width &&
           obj1.x + obj1.width > obj2.x &&
           obj1.y < obj2.y + obj2.height &&
           obj1.y + obj1.height > obj2.y;
}

// Создание эффекта попадания
function createHitEffect(x, y, color) {
    // Яркая вспышка при попадании
    for (let i = 0; i < 20; i++) {
        const particle = {
            x: x,
            y: y,
            size: Math.random() * 8 + 3,
            color: '#FFFF00', // Ярко-желтые частицы
            vx: Math.random() * 8 - 4,
            vy: Math.random() * 8 - 4,
            life: Math.random() * 25 + 20
        };
        particles.push(particle);
    }
    
    // Частицы цвета птицы
    for (let i = 0; i < 15; i++) {
        const particle = {
            x: x,
            y: y,
            size: Math.random() * 6 + 2,
            color: color,
            vx: Math.random() * 6 - 3,
            vy: Math.random() * 6 - 3,
            life: Math.random() * 30 + 20
        };
        particles.push(particle);
    }
    
    // Перья при попадании
    for (let i = 0; i < 8; i++) {
        const feather = {
            x: x,
            y: y,
            size: Math.random() * 4 + 2,
            color: color,
            vx: Math.random() * 5 - 2.5,
            vy: Math.random() * 3 + 1,
            life: Math.random() * 50 + 40,
            type: 'feather',
            rotation: Math.random() * Math.PI * 2
        };
        particles.push(feather);
    }
}

// Рисуем частицы
function drawParticle(particle) {
    ctx.save();
    ctx.globalAlpha = particle.life / 50;
    
    if (particle.type === 'feather') {
        // Рисуем перо с вращением
        ctx.translate(particle.x, particle.y);
        ctx.rotate(particle.rotation);
        
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(particle.size * 2, -particle.size);
        ctx.lineTo(particle.size * 4, 0);
        ctx.lineTo(particle.size * 2, particle.size);
        ctx.closePath();
        ctx.fill();
    } else {
        // Яркие частицы с свечением
        ctx.shadowColor = particle.color;
        ctx.shadowBlur = 8;
        
        ctx.fillStyle = particle.color;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
    }
    
    ctx.restore();
}

// Рисуем облака
function drawClouds() {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    
    // Статические облака на заднем плане
    ctx.beginPath();
    ctx.arc(100, 80, 30, 0, Math.PI * 2);
    ctx.arc(140, 70, 40, 0, Math.PI * 2);
    ctx.arc(180, 80, 30, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(500, 120, 25, 0, Math.PI * 2);
    ctx.arc(540, 110, 35, 0, Math.PI * 2);
    ctx.arc(580, 120, 25, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.beginPath();
    ctx.arc(300, 150, 20, 0, Math.PI * 2);
    ctx.arc(340, 140, 30, 0, Math.PI * 2);
    ctx.arc(380, 150, 20, 0, Math.PI * 2);
    ctx.fill();
}

// Обновление счета
function updateScore() {
    scoreElement.textContent = score;
}

// Обновление таймера
function updateTimer() {
    const minutes = Math.floor(gameTime / 60);
    let seconds = Math.floor(gameTime % 60);
    if (seconds < 10) seconds = '0' + seconds;
    timeElement.textContent = `${minutes}:${seconds}`;
    
    // Меняем цвет при малом времени
    if (gameTime < 30) {
        timeElement.style.color = '#FF4500';
        if (gameTime < 10) {
            timeElement.style.animation = 'blink 1s infinite';
        }
    } else {
        timeElement.style.color = '';
        timeElement.style.animation = '';
    }
}

// Завершение игры
function endGame() {
    gameRunning = false;
    gameOver = true;
    finalScoreElement.textContent = score;
    birdsShotElement.textContent = score; // Каждая птица = 1 очко
    endScreen.classList.remove('hidden');
}

// Запускаем инициализацию при загрузке страницы
window.onload = init;

// Добавляем CSS анимацию для мигания
const style = document.createElement('style');
style.textContent = `
    @keyframes blink {
        0%, 100% { opacity: 1; }
        50% { opacity: 0.5; }
    }
    
    @keyframes pulse {
        0%, 100% { transform: scale(1); }
        50% { transform: scale(1.05); }
    }
    
    .score-container, .time-container {
        animation: pulse 2s infinite;
    }
`;
document.head.appendChild(style);