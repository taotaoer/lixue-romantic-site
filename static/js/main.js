// main.js
// 全局变量
let snowflakes = [];
let collectedSnow = 0;
let poemText = "今朝若是同淋雪,此生也算共白头";
let poemIndex = 0;

// 爱心生成器相关变量 - 在这里设置参数
let heartGeneratorActive = false;
let heartInterval = null;
let heartTimer = null; // 用于自动停止的计时器

// 爱心生成参数 - 开发者可在此修改
const HEART_CONFIG = {
    speed: 200,          // 生成间隔(毫秒) - 值越小生成越快
    duration: 10,         // 爱心持续时间(秒)
    totalHearts: 999,    // 总共生成数量(设为999，基本无限)
    autoStopTime: 60000 * 3 // 60秒后自动停止(毫秒)
};

// 页面加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    initSnow();
    animateSnow();
    startPoemAnimation();
    loadStats();
    setupEventListeners();
    initMusic(); // 初始化音乐

    // 检查回忆功能是否已解锁
    if (typeof checkMemoryUnlockStatus === 'function') {
        checkMemoryUnlockStatus();
    }

    // 自动播放音乐（需要用户交互）
    document.body.addEventListener('click', function initMusicAutoPlay() {
        if (!window.musicState.isPlaying) {
            toggleMusic();
            document.body.removeEventListener('click', initMusicAutoPlay);
        }
    });
});

// 切换爱心生成器状态
function toggleHeartGenerator() {
    const heartBtn = document.getElementById('heartGeneratorBtn');

    if (!heartGeneratorActive) {
        // 启动爱心生成器
        startHeartGenerator();
        heartBtn.innerHTML = '<i class="fas fa-pause"></i> 休息一下';
        heartBtn.classList.add('active');

        // 设置自动停止
        heartTimer = setTimeout(() => {
            if (heartGeneratorActive) {
                toggleHeartGenerator(); // 自动停止
                showNotification('💤 爱心生成器已自动停止，休息一下吧~', 'info');
            }
        }, HEART_CONFIG.autoStopTime);

    } else {
        // 停止爱心生成器
        stopHeartGenerator();
        heartBtn.innerHTML = '<i class="fas fa-heart"></i> 发送爱心';
        heartBtn.classList.remove('active');
    }
}

// 启动爱心生成器
function startHeartGenerator() {
    heartGeneratorActive = true;

    // 立即生成第一个爱心
    createRandomHeart();

    // 设置定时器持续生成
    heartInterval = setInterval(() => {
        if (heartGeneratorActive) {
            createRandomHeart();
        }
    }, HEART_CONFIG.speed);

    showNotification('❤️ 爱心正在一个个出现...', 'success');
}

// 停止爱心生成器
function stopHeartGenerator() {
    heartGeneratorActive = false;

    if (heartInterval) {
        clearInterval(heartInterval);
        heartInterval = null;
    }

    if (heartTimer) {
        clearTimeout(heartTimer);
        heartTimer = null;
    }

    showNotification('💤 爱心生成已暂停', 'info');
}

// 创建随机位置的爱心
function createRandomHeart() {
    // 随机生成位置，但避免在边缘
    const margin = 50;
    const x = margin + Math.random() * (window.innerWidth - 2 * margin);
    const y = margin + Math.random() * (window.innerHeight - 2 * margin);

    createHeart(x, y);
}

// 创建爱心（优化版）
function createHeart(cx, cy) {
    const heart = document.createElement('div');
    heart.className = 'heart-particle';
    heart.innerHTML = '❤️';

    heart.style.left = cx + 'px';
    heart.style.top = cy + 'px';

    // 随机大小 (20-35px)
    const size = Math.random() * 15 + 20;
    heart.style.fontSize = size + 'px';

    // 随机旋转角度
    const rotation = Math.random() * 360;
    heart.style.transform = `rotate(${rotation}deg)`;

    // 设置动画持续时间
    heart.style.animationDuration = HEART_CONFIG.duration + 's';

    // 随机颜色变化（从红色到粉色）
    const hue = Math.random() * 20 + 340; // 340-360 红色到粉色
    heart.style.filter = `hue-rotate(${hue}deg)`;

    // 随机透明度
    const opacity = Math.random() * 0.3 + 0.7; // 0.7-1.0
    heart.style.opacity = opacity;

    document.body.appendChild(heart);

    // 自动移除
    setTimeout(() => {
        if (heart.parentNode) {
            heart.remove();
        }
    }, HEART_CONFIG.duration * 1000);

    return heart;
}

// 初始化音乐
function initMusic() {
    const music = document.getElementById('bgMusic');
    if (!music) return;

    // 恢复保存的音乐状态
    music.volume = window.musicState.volume / 100;
    music.muted = window.musicState.isMuted;

    // 设置当前音乐
    changeMusicSource(window.musicState.currentMusic);

    // 恢复播放状态
    if (window.musicState.isPlaying) {
        music.play().catch(e => console.log("音乐播放失败:", e));
    }

    updateMusicUI();
    setupMusicSelector();
}

// 初始化雪花
function initSnow() {
    const canvas = document.getElementById('snowCanvas');
    if (!canvas) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    // 设置canvas样式
    canvas.style.pointerEvents = 'auto';
    canvas.style.zIndex = '1';

    const ctx = canvas.getContext('2d');

    // 创建雪花
    snowflakes = [];
    for (let i = 0; i < 200; i++) {
        snowflakes.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            radius: Math.random() * 6 + 2,
            speed: Math.random() * 1 + 0.5,
            opacity: Math.random() * 0.5 + 0.5,
            wobble: Math.random() * 2 - 1
        });
    }

    // 添加点击事件
    canvas.addEventListener('click', handleCanvasClick);
    canvas.style.pointerEvents = 'auto';

    // 设置智能点击处理器
    setupSmartClickHandler();
}

// 动画循环
function animateSnow() {
    const canvas = document.getElementById('snowCanvas');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    snowflakes.forEach(flake => {
        // 更新位置
        flake.y += flake.speed;
        flake.x += Math.sin(flake.y * 0.01) * flake.wobble;

        // 边界检查
        if (flake.y > canvas.height) {
            flake.y = 0;
            flake.x = Math.random() * canvas.width;
        }
        if (flake.x > canvas.width) flake.x = 0;
        if (flake.x < 0) flake.x = canvas.width;

        // 绘制雪花
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        // 添加光晕效果
        ctx.shadowColor = 'rgba(255, 255, 255, 0.8)';
        ctx.shadowBlur = 5;
        ctx.shadowOffsetX = 0;
        ctx.shadowOffsetY = 0;

        ctx.fillStyle = `rgba(255, 255, 255, ${flake.opacity})`;
        ctx.fill();

        // 重置阴影
        ctx.shadowBlur = 0;
    });

    requestAnimationFrame(animateSnow);
}

// 处理画布点击（收集雪花）
function handleCanvasClick(event) {
    // 阻止事件冒泡，避免触发其他点击事件
    event.stopPropagation();
    const rect = event.target.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    let collected = false;

    snowflakes.forEach(flake => {
        const distance = Math.sqrt(
            Math.pow(x - flake.x, 2) + Math.pow(y - flake.y, 2)
        );

        if (distance < flake.radius * 4) {
            flake.y = -10; // 移除雪花
            collected = true;
        }
    });

    if (collected) {
        collectedSnow++;
        document.getElementById('snowCount').textContent = collectedSnow;

        // 创建收集特效
        createSnowflakeParticle(x, y);

        // 检查是否触发解锁事件
        if (collectedSnow === 7) {
            // 解锁回忆功能
            if (typeof unlockMemory === 'function') {
                unlockMemory('收集雪花');
            }
            showNotification('🎉 恭喜！你收集了7片雪花！回忆功能已解锁！');
        } else if (collectedSnow % 7 === 0 && collectedSnow > 7) {
            createHeart(x, y);
            showNotification(`收集了${collectedSnow}片雪花！`);
        }
    }
}

// 创建雪花粒子特效
function createSnowflakeParticle(x, y) {
    const particle = document.createElement('div');
    particle.className = 'snowflake-particle';
    particle.innerHTML = '❄️';
    particle.style.left = x + 'px';
    particle.style.top = y + 'px';

    document.body.appendChild(particle);

    setTimeout(() => {
        particle.remove();
    }, 2000);
}

// 诗句逐字显示
function startPoemAnimation() {
    const poemElement = document.getElementById('poem');
    if (!poemElement) return;

    function typeWriter() {
        if (poemIndex < poemText.length) {
            const char = poemText.charAt(poemIndex);
            poemElement.innerHTML += char === ',' ? '<br>' : char;
            poemIndex++;
            setTimeout(typeWriter, 150);
        }
    }

    typeWriter();
}

// 发送留言
async function sendMessage() {
    const content = document.getElementById('messageInput').value;
    const sender = document.getElementById('senderName').value || '神秘人';

    if (!content.trim()) {
        showMessageStatus('请输入留言内容', 'error');
        return;
    }

    try {
        const response = await fetch('/api/messages', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                content: content,
                sender: sender
            })
        });

        if (response.ok) {
            const data = await response.json();
            showMessageStatus('留言已保存！❤️', 'success');
            document.getElementById('messageInput').value = '';
            document.getElementById('senderName').value = '';

            // 只在主页显示爱心，不重复加载留言
            if (!window.location.pathname.includes('memories')) {
                createHeart(window.innerWidth / 2, window.innerHeight / 2);
            }
        } else {
            showMessageStatus('发送失败，请重试', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessageStatus('网络错误，请检查连接', 'error');
    }
}

// 显示隐藏彩蛋输入框
function showSecretInput() {
    document.getElementById('secretModal').style.display = 'block';
}

function closeSecretModal() {
    document.getElementById('secretModal').style.display = 'none';
}

// 检查秘密代码
async function checkSecret() {
    const key = document.getElementById('secretKey').value;
    if (!key) return;

    try {
        const response = await fetch(`/api/special?key=${encodeURIComponent(key)}`);
        const data = await response.json();

        const resultDiv = document.getElementById('secretResult');
        if (data.success) {
            resultDiv.innerHTML = `
                <div class="secret-success">
                    <i class="fas fa-gift"></i>
                    <p>${data.message}</p>
                    ${data.unlocked_memory ? '<p class="unlock-success">🎉 回忆功能已解锁！</p>' : ''}
                </div>
            `;

            // 如果解锁了回忆功能
            if (data.unlocked_memory && typeof unlockMemory === 'function') {
                unlockMemory('输入密码');
            }

            // 创建多个爱心特效
            for (let i = 0; i < 5; i++) {
                setTimeout(() => createRandomHeart(), i * 200);
            }

            // 关闭模态框
            setTimeout(() => {
                closeSecretModal();
            }, 3000);
        } else {
            resultDiv.innerHTML = `
                <div class="secret-error">
                    <i class="fas fa-lock"></i>
                    <p>这不是正确的秘密代码哦～</p>
                    <p class="hint-text">✨ 提示：可以尝试输入"20260117"、"ilovelixue"或"5201314" ✨</p>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

// 加载统计数据
async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();

        // 更新回忆页面的统计数据
        if (document.getElementById('messageCount')) {
            document.getElementById('messageCount').textContent = data.messages;
            document.getElementById('photoCount').textContent = data.photos;
            document.getElementById('firstDate').textContent = data.first_date;
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

// 音乐控制功能
function toggleMusic() {
    const music = document.getElementById('bgMusic');

    if (music.paused) {
        music.play().then(() => {
            window.musicState.isPlaying = true;
            localStorage.setItem('musicPlaying', 'true');
            updateMusicUI();
        }).catch(e => {
            console.log("音乐播放失败:", e);
            showMessageStatus('音乐播放失败，请点击页面后重试', 'error');
        });
    } else {
        music.pause();
        window.musicState.isPlaying = false;
        localStorage.setItem('musicPlaying', 'false');
        updateMusicUI();
    }
}

function toggleMute() {
    const music = document.getElementById('bgMusic');
    const button = document.querySelector('#muteToggle i');

    music.muted = !music.muted;
    window.musicState.isMuted = music.muted;
    localStorage.setItem('musicMuted', music.muted);

    button.className = music.muted ? 'fas fa-volume-mute' : 'fas fa-volume-up';
}

function changeMusicSource(filename) {
    const music = document.getElementById('bgMusic');
    const musicSource = music.querySelector('source');

    // 更新音乐源
    musicSource.src = `/static/music/${filename}`;
    music.load();

    // 如果之前正在播放，则继续播放
    if (window.musicState.isPlaying) {
        music.play().catch(e => console.log("音乐切换后播放失败:", e));
    }

    // 保存当前音乐选择
    window.musicState.currentMusic = filename;
    localStorage.setItem('currentMusic', filename);

    // 更新UI
    updateCurrentMusicDisplay(filename);
}

function setupMusicSelector() {
    const toggleBtn = document.getElementById('musicSelectToggle');
    const selector = document.getElementById('musicSelector');
    const musicItems = document.querySelectorAll('.music-item');
    const volumeSlider = document.getElementById('volumeSlider');

    if (!toggleBtn || !selector) return;

    // 切换音乐选择器显示/隐藏
    toggleBtn.addEventListener('click', function() {
        selector.style.display = selector.style.display === 'none' ? 'block' : 'none';
    });

    // 音乐项点击事件
    musicItems.forEach(item => {
        item.addEventListener('click', function() {
            const filename = this.getAttribute('data-filename');

            // 移除其他项的活动状态
            musicItems.forEach(i => i.classList.remove('active'));

            // 设置当前项为活动状态
            this.classList.add('active');

            // 切换音乐
            changeMusicSource(filename);

            // 显示通知
            const musicName = this.querySelector('span').textContent;
            showNotification(`切换到音乐：${musicName}`);
        });
    });

    // 音量控制
    if (volumeSlider) {
        volumeSlider.value = window.musicState.volume;
        volumeSlider.addEventListener('input', function() {
            const music = document.getElementById('bgMusic');
            const volume = this.value;

            music.volume = volume / 100;
            window.musicState.volume = volume;
            localStorage.setItem('musicVolume', volume);

            // 更新显示
            const volumeValue = document.getElementById('volumeValue');
            if (volumeValue) {
                volumeValue.textContent = volume;
            }
        });
    }

    // 初始化当前音乐显示
    updateCurrentMusicDisplay(window.musicState.currentMusic);
}

function updateCurrentMusicDisplay(filename) {
    const currentMusicElement = document.getElementById('currentMusic');
    if (!currentMusicElement) return;

    // 从音乐项中获取音乐名称
    const musicItems = document.querySelectorAll('.music-item');
    let musicName = '未知音乐';

    musicItems.forEach(item => {
        if (item.getAttribute('data-filename') === filename) {
            musicName = item.querySelector('span').textContent;
        }
    });

    currentMusicElement.textContent = `当前：${musicName}`;
}

function updateMusicUI() {
    const music = document.getElementById('bgMusic');
    const status = document.getElementById('musicStatus');
    const muteButton = document.querySelector('#muteToggle i');

    if (status) {
        status.textContent = window.musicState.isPlaying ? '关闭音乐' : '开启音乐';
    }

    if (muteButton) {
        muteButton.className = music.muted ? 'fas fa-volume-mute' : 'fas fa-volume-up';
    }
}

// 显示通知
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
        <span>${message}</span>
    `;

    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 20px;
        background: ${type === 'success' ? '#d4edda' : type === 'error' ? '#f8d7da' : '#fff3cd'};
        color: ${type === 'success' ? '#155724' : type === 'error' ? '#721c24' : '#856404'};
        padding: 15px 25px;
        border-radius: 10px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 1000;
        animation: slideIn 0.3s ease;
        border-left: 4px solid ${type === 'success' ? '#28a745' : type === 'error' ? '#dc3545' : '#ffc107'};
        max-width: 300px;
        word-wrap: break-word;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// 显示消息状态
function showMessageStatus(message, type) {
    const statusDiv = document.getElementById('messageStatus');
    statusDiv.innerHTML = `
        <div class="status-${type}">
            ${type === 'success' ? '✅' : '❌'} ${message}
        </div>
    `;

    setTimeout(() => {
        statusDiv.innerHTML = '';
    }, 3000);
}

// 设置事件监听器
function setupEventListeners() {
    // 音乐控制按钮
    const musicToggle = document.getElementById('musicToggle');
    const muteToggle = document.getElementById('muteToggle');

    if (musicToggle) {
        musicToggle.addEventListener('click', toggleMusic);
    }
    if (muteToggle) {
        muteToggle.addEventListener('click', toggleMute);
    }

    // 窗口大小改变时重置画布
    window.addEventListener('resize', function() {
        const canvas = document.getElementById('snowCanvas');
        if (canvas) {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
    });
}

function setupSmartClickHandler() {
    const canvas = document.getElementById('snowCanvas');
    if (!canvas) return;

    canvas.addEventListener('click', function(event) {
        // 获取点击位置
        const x = event.clientX;
        const y = event.clientY;

        // 检查点击的是否是可交互元素
        const elementsAtPoint = document.elementsFromPoint(x, y);

        // 定义需要穿透的元素标签
        const interactiveTags = ['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT', 'A', 'IMG'];
        const interactiveClasses = ['btn', 'message-box', 'upload-section', 'photo-item', 'back-btn', 'music-control-panel', 'music-selector'];

        // 检查是否有可交互元素在点击位置
        let shouldHandleSnowflake = true;

        for (let element of elementsAtPoint) {
            // 如果点击的是可交互元素，不处理雪花点击
            if (
                interactiveTags.includes(element.tagName) ||
                interactiveClasses.some(cls => element.classList.contains(cls)) ||
                element.closest('.btn') ||
                element.closest('input') ||
                element.closest('textarea') ||
                element.closest('button') ||
                element.closest('a') ||
                element.closest('.music-control-panel')
            ) {
                shouldHandleSnowflake = false;
                break;
            }
        }

        // 只有点击空白区域或雪花时才处理
        if (shouldHandleSnowflake) {
            handleCanvasClick(event);
        }
    });
}

// 添加CSS动画
if (!document.getElementById('main-js-styles')) {
    const style = document.createElement('style');
    style.id = 'main-js-styles';
    style.textContent = `
        @keyframes slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
        }
        
        @keyframes slideOut {
            from { transform: translateX(0); opacity: 1; }
            to { transform: translateX(100%); opacity: 0; }
        }
        
        .status-success {
            color: #2ecc71;
            padding: 10px;
            background: #ecf9f3;
            border-radius: 5px;
            margin-top: 10px;
        }
        
        .status-error {
            color: #e74c3c;
            padding: 10px;
            background: #fdedec;
            border-radius: 5px;
            margin-top: 10px;
        }
        
        .secret-success {
            color: #2ecc71;
            padding: 15px;
            background: #ecf9f3;
            border-radius: 10px;
            margin-top: 15px;
        }
        
        .secret-error {
            color: #e74c3c;
            padding: 15px;
            background: #fdedec;
            border-radius: 10px;
            margin-top: 15px;
        }
        
        .hint-text {
            color: #7f8c8d;
            font-size: 0.9em;
            margin: 5px 0;
        }
        
        .unlock-success {
            color: #27ae60;
            font-weight: bold;
            margin-top: 10px;
        }
        
        .notification-success {
            background: #d4edda !important;
            color: #155724 !important;
            border-left-color: #28a745 !important;
        }
        
        .notification-error {
            background: #f8d7da !important;
            color: #721c24 !important;
            border-left-color: #dc3545 !important;
        }
        
        .notification-info {
            background: #fff3cd !important;
            color: #856404 !important;
            border-left-color: #ffc107 !important;
        }
        
        /* 爱心按钮活动状态 */
        .love-btn.active {
            background: linear-gradient(45deg, #27ae60, #2ecc71);
            animation: pulse-active 2s infinite;
            position: relative;
        }
        
        @keyframes pulse-active {
            0%, 100% { 
                box-shadow: 0 5px 15px rgba(39, 174, 96, 0.4); 
                transform: scale(1);
            }
            50% { 
                box-shadow: 0 5px 25px rgba(39, 174, 96, 0.7); 
                transform: scale(1.03);
            }
        }
    `;
    document.head.appendChild(style);
}

// 导出全局函数，供其他JS文件使用
window.initMusic = initMusic;
window.toggleMusic = toggleMusic;
window.toggleMute = toggleMute;
window.changeMusicSource = changeMusicSource;
window.setupMusicSelector = setupMusicSelector;
window.updateCurrentMusicDisplay = updateCurrentMusicDisplay;
window.updateMusicUI = updateMusicUI;
window.showNotification = showNotification;
window.showMessageStatus = showMessageStatus;
window.createHeart = createHeart;
window.createRandomHeart = createRandomHeart;
