// memories.js - 优化编辑模式版本

let isEditMode = false;
let sortableInstance = null;
let currentMediaId = null;
let originalOrder = [];
let hasChanges = false;
let currentMessageId = null;

document.addEventListener('DOMContentLoaded', function() {
    loadStats();
    setupUploadForm();
    setupGalleryControls();
    initDatePickers();
    setupMessageDeletion();
});

function initDatePickers() {
    if (typeof flatpickr !== 'undefined') {
        flatpickr("#customDate", {
            dateFormat: "Y-m-d",
            locale: "zh",
            maxDate: "today",
            theme: "dark"
        });

        flatpickr("#editCustomDate", {
            dateFormat: "Y-m-d",
            locale: "zh",
            maxDate: "today",
            theme: "dark"
        });
    }
}

function setupUploadForm() {
    const form = document.getElementById('uploadForm');
    if (!form) return;

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const fileInput = document.getElementById('mediaInput');
        const captionInput = document.getElementById('mediaCaption');
        const dateInput = document.getElementById('customDate');

        if (!fileInput.files[0]) {
            showUploadStatus('请选择一个文件', 'error');
            return;
        }

        const file = fileInput.files[0];
        if (file.size > 50 * 1024 * 1024) {
            showUploadStatus('文件大小不能超过50MB', 'error');
            return;
        }

        const formData = new FormData();
        formData.append('photo', file);
        formData.append('caption', captionInput.value);
        formData.append('custom_date', dateInput.value);

        showUploadStatus('正在上传，请稍候...', 'info');

        try {
            const response = await fetch('/api/photos', {
                method: 'POST',
                body: formData
            });

            if (response.ok) {
                const data = await response.json();
                showUploadStatus('上传成功！', 'success');

                addMediaToGallery(data);

                fileInput.value = '';
                captionInput.value = '';
                dateInput.value = '';

                loadStats();

                showSuccessAnimation();
            } else {
                const errorData = await response.json();
                showUploadStatus(`上传失败：${errorData.error || '未知错误'}`, 'error');
            }
        } catch (error) {
            console.error('Error:', error);
            showUploadStatus('网络错误，请检查连接', 'error');
        }
    });
}

function setupGalleryControls() {
    const editBtn = document.getElementById('toggleEditMode');
    const saveBtn = document.getElementById('saveLayout');
    const exitBtn = document.getElementById('exitEdit');
    const editHint = document.getElementById('editHint');

    if (!editBtn) return;

    editBtn.addEventListener('click', toggleEditMode);
    saveBtn.addEventListener('click', saveLayout);
    exitBtn.addEventListener('click', exitEditMode);

    const container = document.getElementById('photosContainer');
    if (container) {
        sortableInstance = Sortable.create(container, {
            animation: 200,
            ghostClass: 'sortable-ghost',
            chosenClass: 'sortable-chosen',
            dragClass: 'sortable-drag',
            disabled: true,
            onEnd: function() {
                hasChanges = true;
                updateSaveButton();
            }
        });

        updateOriginalOrder();
    }

    container.addEventListener('click', function(e) {
        const editBtn = e.target.closest('.edit-caption-btn');
        const deleteBtn = e.target.closest('.delete-media-btn');
        const video = e.target.closest('video');
        const playBtn = e.target.closest('.play-btn');

        if (isEditMode) {
            if (editBtn) {
                const mediaId = editBtn.dataset.id;
                openEditModal(mediaId);
                return;
            } else if (deleteBtn) {
                const mediaId = deleteBtn.dataset.id;
                openDeleteModal(mediaId);
                return;
            }
        }

        if (video) {
            if (video.paused) {
                video.play();
            } else {
                video.pause();
            }
        } else if (playBtn) {
            const video = playBtn.closest('.video-container').querySelector('video');
            video.play();
            playBtn.style.opacity = '0';
        }
    });
}

function setupMessageDeletion() {
    const messagesContainer = document.getElementById('messagesContainer');
    if (!messagesContainer) return;

    messagesContainer.addEventListener('click', function(e) {
        const deleteBtn = e.target.closest('.delete-message-btn');
        if (deleteBtn) {
            e.stopPropagation();
            const messageId = deleteBtn.dataset.id;
            openDeleteMessageModal(messageId);
        }
    });
}

function openDeleteMessageModal(messageId) {
    currentMessageId = messageId;
    document.getElementById('deleteMessageModal').style.display = 'block';
}

function closeDeleteMessageModal() {
    document.getElementById('deleteMessageModal').style.display = 'none';
    currentMessageId = null;
}

async function confirmDeleteMessage() {
    if (!currentMessageId) return;

    try {
        const response = await fetch('/api/messages', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: parseInt(currentMessageId)
            })
        });

        if (response.ok) {
            const messageBubble = document.querySelector(`.message-bubble[data-id="${currentMessageId}"]`);
            if (messageBubble) {
                messageBubble.style.transform = 'scale(0)';
                messageBubble.style.opacity = '0';
                setTimeout(() => {
                    if (messageBubble.parentNode) {
                        messageBubble.remove();
                    }
                }, 300);
            }

            const container = document.getElementById('messagesContainer');
            const messageBubbles = container.querySelectorAll('.message-bubble');

            if (messageBubbles.length === 0) {
                container.innerHTML = `
                    <div class="empty-messages">
                        <i class="fas fa-comment-slash"></i>
                        <p>还没有留言，快来说点什么吧</p>
                    </div>
                `;
            }

            showNotification('留言删除成功！', 'success');
            closeDeleteMessageModal();
            loadStats();
        } else {
            showNotification('删除失败，请重试', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('网络错误，请检查连接', 'error');
    }
}

function updateOriginalOrder() {
    const container = document.getElementById('photosContainer');
    if (!container) return;

    const mediaCards = container.querySelectorAll('.media-card');
    originalOrder = Array.from(mediaCards).map(card => card.dataset.id);
}

function updateSaveButton() {
    const saveBtn = document.getElementById('saveLayout');
    if (saveBtn) {
        saveBtn.disabled = !hasChanges;
        saveBtn.innerHTML = hasChanges ?
            '<i class="fas fa-save"></i> 保存更改' :
            '<i class="fas fa-check"></i> 已保存';
    }
}

function toggleEditMode() {
    const editBtn = document.getElementById('toggleEditMode');
    const saveBtn = document.getElementById('saveLayout');
    const exitBtn = document.getElementById('exitEdit');
    const editHint = document.getElementById('editHint');

    // 进入编辑模式
    isEditMode = true;
    hasChanges = false;

    // 隐藏"编辑模式"按钮，显示"保存更改"和"退出编辑"按钮
    editBtn.style.display = 'none';
    saveBtn.style.display = 'inline-flex';
    exitBtn.style.display = 'inline-flex';
    editHint.style.display = 'flex';

    // 启用拖拽
    if (sortableInstance) {
        sortableInstance.option('disabled', false);
    }

    // 显示编辑控制按钮
    const mediaCards = document.querySelectorAll('.media-card');
    mediaCards.forEach(card => {
        card.classList.add('editable');
        const overlay = card.querySelector('.media-overlay');
        if (overlay) {
            overlay.style.display = 'flex';
        }
    });

    // 启用留言删除功能
    const messageBubbles = document.querySelectorAll('.message-bubble');
    messageBubbles.forEach(bubble => {
        bubble.classList.add('editable');
    });

    // 保存初始顺序
    updateOriginalOrder();

    showNotification('已进入编辑模式，可以拖拽排序和删除留言', 'info');
}

function exitEditMode() {
    const editBtn = document.getElementById('toggleEditMode');
    const saveBtn = document.getElementById('saveLayout');
    const exitBtn = document.getElementById('exitEdit');
    const editHint = document.getElementById('editHint');

    // 如果有未保存的更改，提示用户
    if (hasChanges) {
        if (!confirm('有未保存的更改，确定要退出吗？')) {
            return;
        }
        restoreOriginalOrder();
    }

    // 恢复原始状态
    editBtn.style.display = 'inline-flex';
    saveBtn.style.display = 'none';
    exitBtn.style.display = 'none';
    editHint.style.display = 'none';

    // 隐藏编辑控制按钮
    const mediaCards = document.querySelectorAll('.media-card');
    mediaCards.forEach(card => {
        card.classList.remove('editable');
        const overlay = card.querySelector('.media-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    });

    // 禁用留言删除功能
    const messageBubbles = document.querySelectorAll('.message-bubble');
    messageBubbles.forEach(bubble => {
        bubble.classList.remove('editable');
    });

    // 禁用拖拽
    if (sortableInstance) {
        sortableInstance.option('disabled', true);
    }

    isEditMode = false;
    hasChanges = false;
    updateSaveButton();

    showNotification('已退出编辑模式', 'info');
}

function restoreOriginalOrder() {
    const container = document.getElementById('photosContainer');
    if (!container || originalOrder.length === 0) return;

    const cards = {};
    Array.from(container.children).forEach(card => {
        cards[card.dataset.id] = card;
    });

    container.innerHTML = '';
    originalOrder.forEach(id => {
        if (cards[id]) {
            container.appendChild(cards[id]);
        }
    });
}

async function saveLayout() {
    if (!hasChanges) {
        showNotification('没有需要保存的更改', 'info');
        return;
    }

    const container = document.getElementById('photosContainer');
    if (!container) return;

    const mediaCards = container.querySelectorAll('.media-card');
    const order = Array.from(mediaCards).map(card => parseInt(card.dataset.id));

    try {
        const response = await fetch('/api/photos/reorder', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ order: order })
        });

        if (response.ok) {
            hasChanges = false;
            updateOriginalOrder();
            updateSaveButton();
            showNotification('布局保存成功！', 'success');

            // 保存成功后询问是否退出编辑模式
            if (confirm('保存成功！是否退出编辑模式？')) {
                exitEditMode();
            }
        } else {
            showNotification('保存失败，请重试', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('网络错误，请检查连接', 'error');
    }
}

function addMediaToGallery(media) {
    const container = document.getElementById('photosContainer');
    const emptyGallery = container.querySelector('.empty-gallery');

    if (emptyGallery) {
        emptyGallery.remove();
    }

    const mediaCard = document.createElement('div');
    mediaCard.className = 'media-card';
    mediaCard.dataset.id = media.id;
    mediaCard.dataset.order = media.display_order;

    if (isEditMode) {
        mediaCard.classList.add('editable');
    }

    const isVideo = media.media_type === 'video';
    const mediaContent = isVideo ?
        `<div class="video-container">
            <video class="media-content" controls preload="metadata">
                <source src="/uploads/${media.filename}" type="video/mp4">
                您的浏览器不支持视频播放。
            </video>
            <div class="play-btn">
                <i class="fas fa-play"></i>
            </div>
         </div>
         <div class="media-badge video-badge">
             <i class="fas fa-video"></i>
         </div>` :
        `<div class="image-container">
            <img class="media-content" 
                 src="/uploads/${media.filename}" 
                 alt="${media.caption || '我们的回忆'}"
                 loading="lazy">
            <div class="image-overlay"></div>
         </div>
         <div class="media-badge photo-badge">
             <i class="fas fa-image"></i>
         </div>`;

    const displayDate = media.custom_date ?
        formatDate(media.custom_date) :
        formatDate(media.created_at);

    const uploadDate = formatDate(media.created_at, 'upload');

    const overlayStyle = isEditMode ? 'display: flex;' : 'display: none;';

    mediaCard.innerHTML = `
        <div class="media-wrapper">
            ${mediaContent}
            <div class="media-overlay" style="${overlayStyle}">
                <button class="edit-caption-btn" data-id="${media.id}" title="编辑">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="delete-media-btn" data-id="${media.id}" title="删除">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
        <div class="media-info">
            ${media.caption ? `<p class="media-caption">${media.caption}</p>` : ''}
            <div class="media-meta">
                <div class="media-date">
                    <i class="fas fa-calendar"></i>
                    <span>${displayDate}</span>
                </div>
                <small class="upload-time">上传于${uploadDate}</small>
            </div>
        </div>
    `;

    container.appendChild(mediaCard);
}

function formatDate(dateString, type = 'display') {
    if (!dateString) return '未知日期';

    try {
        const date = new Date(dateString);
        if (type === 'upload') {
            return `${date.getMonth() + 1}月${date.getDate()}日`;
        } else {
            return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
        }
    } catch (e) {
        return dateString;
    }
}

function openEditModal(mediaId) {
    currentMediaId = mediaId;
    const mediaCard = document.querySelector(`.media-card[data-id="${mediaId}"]`);
    const caption = mediaCard.querySelector('.media-caption')?.textContent || '';
    const dateSpan = mediaCard.querySelector('.media-date span');
    const dateText = dateSpan?.textContent || '';

    document.getElementById('editCaptionText').value = caption;

    let dateValue = '';
    if (dateText) {
        const match = dateText.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
        if (match) {
            const year = match[1];
            const month = match[2].padStart(2, '0');
            const day = match[3].padStart(2, '0');
            dateValue = `${year}-${month}-${day}`;
        }
    }

    document.getElementById('editCustomDate').value = dateValue;
    document.getElementById('editModal').style.display = 'block';
}

async function saveEdit() {
    const caption = document.getElementById('editCaptionText').value;
    const customDate = document.getElementById('editCustomDate').value;
    const editStatus = document.getElementById('editStatus');

    if (!currentMediaId) {
        editStatus.innerHTML = '<div class="upload-error">错误：未找到媒体ID</div>';
        return;
    }

    try {
        const response = await fetch('/api/photos', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: parseInt(currentMediaId),
                caption: caption,
                custom_date: customDate || null
            })
        });

        if (response.ok) {
            const mediaCard = document.querySelector(`.media-card[data-id="${currentMediaId}"]`);
            let captionElement = mediaCard.querySelector('.media-caption');

            if (caption && captionElement) {
                captionElement.textContent = caption;
            } else if (caption) {
                const mediaInfo = mediaCard.querySelector('.media-info');
                captionElement = document.createElement('p');
                captionElement.className = 'media-caption';
                captionElement.textContent = caption;
                mediaInfo.insertBefore(captionElement, mediaInfo.querySelector('.media-meta'));
            } else if (captionElement && !caption) {
                captionElement.remove();
            }

            const dateElement = mediaCard.querySelector('.media-date span');
            if (dateElement) {
                if (customDate) {
                    const date = new Date(customDate);
                    dateElement.textContent = `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
                } else {
                    const now = new Date();
                    dateElement.textContent = `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
                }
            }

            editStatus.innerHTML = '<div class="upload-success">更新成功！</div>';
            setTimeout(() => {
                closeEditModal();
            }, 1500);
        } else {
            editStatus.innerHTML = '<div class="upload-error">更新失败，请重试</div>';
        }
    } catch (error) {
        console.error('Error:', error);
        editStatus.innerHTML = '<div class="upload-error">网络错误，请检查连接</div>';
    }
}

function openDeleteModal(mediaId) {
    currentMediaId = mediaId;
    document.getElementById('deleteModal').style.display = 'block';
}

async function confirmDelete() {
    if (!currentMediaId) return;

    try {
        const response = await fetch('/api/photos', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                id: parseInt(currentMediaId)
            })
        });

        if (response.ok) {
            const mediaCard = document.querySelector(`.media-card[data-id="${currentMediaId}"]`);
            if (mediaCard) {
                mediaCard.style.transform = 'scale(0)';
                mediaCard.style.opacity = '0';
                setTimeout(() => {
                    if (mediaCard.parentNode) {
                        mediaCard.remove();
                    }
                }, 300);
            }

            const container = document.getElementById('photosContainer');
            if (container.children.length === 0) {
                container.innerHTML = `
                    <div class="empty-gallery">
                        <div class="empty-icon">
                            <i class="fas fa-images"></i>
                        </div>
                        <h4>还没有回忆</h4>
                        <p>上传第一张照片或视频，开始记录我们的故事</p>
                    </div>
                `;
            }

            showNotification('删除成功！', 'success');
            closeDeleteModal();
            loadStats();
            hasChanges = true;
            updateSaveButton();
        } else {
            showNotification('删除失败，请重试', 'error');
        }
    } catch (error) {
        console.error('Error:', error);
        showNotification('网络错误，请检查连接', 'error');
    }
}

function showUploadStatus(message, type) {
    const statusDiv = document.getElementById('uploadStatus');
    if (!statusDiv) return;

    const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : '⏳';
    const className = type === 'success' ? 'upload-success' : type === 'error' ? 'upload-error' : 'upload-info';

    statusDiv.innerHTML = `
        <div class="${className}">
            ${icon} ${message}
        </div>
    `;

    setTimeout(() => {
        statusDiv.innerHTML = '';
    }, 3000);
}

async function loadStats() {
    try {
        const response = await fetch('/api/stats');
        const data = await response.json();

        if (document.getElementById('messageCount')) {
            document.getElementById('messageCount').textContent = data.messages || '0';
            document.getElementById('photoCount').textContent = data.photos || '0';
        }
    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function showNotification(message, type = 'info') {
    const notificationId = 'notification-' + Date.now();

    const existing = document.getElementById(notificationId);
    if (existing) {
        existing.remove();
    }

    const notification = document.createElement('div');
    notification.id = notificationId;
    notification.className = 'notification';

    const icons = {
        'success': 'check-circle',
        'error': 'exclamation-circle',
        'info': 'info-circle'
    };

    const colors = {
        'success': { bg: 'rgba(39, 174, 96, 0.15)', border: 'rgba(46, 204, 113, 0.3)', text: '#2ecc71' },
        'error': { bg: 'rgba(231, 76, 60, 0.15)', border: 'rgba(231, 76, 60, 0.3)', text: '#e74c3c' },
        'info': { bg: 'rgba(52, 152, 219, 0.15)', border: 'rgba(52, 152, 219, 0.3)', text: '#3498db' }
    };

    const color = colors[type] || colors.info;

    notification.innerHTML = `
        <i class="fas fa-${icons[type] || 'info-circle'}"></i>
        <span>${message}</span>
    `;

    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 30px;
        background: ${color.bg};
        backdrop-filter: blur(10px);
        color: ${color.text};
        padding: 15px 25px;
        border-radius: 12px;
        border: 1px solid ${color.border};
        z-index: 1000;
        animation: slideIn 0.3s ease;
        max-width: 350px;
        word-wrap: break-word;
        display: flex;
        align-items: center;
        gap: 12px;
        font-weight: 500;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.remove();
            }
        }, 300);
    }, 3000);
}

function showSuccessAnimation() {
    const successIcon = document.createElement('div');
    successIcon.innerHTML = '✨';
    successIcon.className = 'success-animation-icon';
    document.body.appendChild(successIcon);

    setTimeout(() => {
        if (successIcon.parentNode) {
            successIcon.parentNode.removeChild(successIcon);
        }
    }, 600);
}

window.closeEditModal = function() {
    document.getElementById('editModal').style.display = 'none';
    document.getElementById('editStatus').innerHTML = '';
};

window.closeDeleteModal = function() {
    document.getElementById('deleteModal').style.display = 'none';
};

window.closeDeleteMessageModal = closeDeleteMessageModal;
window.confirmDeleteMessage = confirmDeleteMessage;

document.addEventListener('DOMContentLoaded', function() {
    if (!window.messagesLoaded) {
        window.messagesLoaded = true;
        loadStats();
    }
});