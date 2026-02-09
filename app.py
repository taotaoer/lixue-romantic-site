# app.py
from flask import Flask, render_template, request, jsonify, send_from_directory, session
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from datetime import datetime
import os
from werkzeug.utils import secure_filename
import json

app = Flask(__name__)
CORS(app)

# 配置
app.config['SECRET_KEY'] = 'your-secret-key-here'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///messages.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['UPLOAD_FOLDER'] = 'uploads'
app.config['MUSIC_FOLDER'] = 'static/music'
app.config['ALLOWED_EXTENSIONS'] = {'png', 'jpg', 'jpeg', 'gif', 'mp3', 'mp4', 'mov', 'avi', 'webm'}
app.config['MAX_CONTENT_LENGTH'] = 50 * 1024 * 1024  # 50MB max

# 确保目录存在
os.makedirs(app.config['UPLOAD_FOLDER'], exist_ok=True)
os.makedirs(app.config['MUSIC_FOLDER'], exist_ok=True)

db = SQLAlchemy(app)


# 数据模型
class Message(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.now)
    sender = db.Column(db.String(50), default='神秘人')


class Photo(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    filename = db.Column(db.String(200), nullable=False)
    caption = db.Column(db.String(200))
    created_at = db.Column(db.DateTime, default=datetime.now)
    custom_date = db.Column(db.DateTime, nullable=True)  # 新增：用户自定义的时间
    media_type = db.Column(db.String(10), default='image')  # 'image' or 'video'
    display_order = db.Column(db.Integer, default=0)  # 显示顺序


# 创建数据库
with app.app_context():
    db.create_all()


def allowed_file(filename):
    return '.' in filename and \
        filename.rsplit('.', 1)[1].lower() in app.config['ALLOWED_EXTENSIONS']


def get_available_music():
    """获取可用的音乐文件列表"""
    music_files = []
    music_dir = app.config['MUSIC_FOLDER']

    if os.path.exists(music_dir):
        for file in os.listdir(music_dir):
            if file.endswith('.mp3'):
                # 根据文件名设置显示名称
                if file == '想念想念.mp3':
                    display_name = '想念想念'  # 自定义名称
                else:
                    display_name = os.path.splitext(file)[0].replace('_', ' ').title()

                music_files.append({
                    'filename': file,
                    'name': display_name,
                    'is_default': file == '想念想念.mp3'  # 标记为默认音乐
                })

    # 默认音乐列表（如果目录中没有音乐）
    if not music_files:
        music_files = [
            {'filename': 'bg_music.mp3', 'name': '默认背景音乐'},
            {'filename': 'love_song.mp3', 'name': '爱情之歌'},
            {'filename': 'romantic_piano.mp3', 'name': '浪漫钢琴曲'}
        ]
    # 确保默认音乐排第一
    music_files.sort(key=lambda x: not x.get('is_default', False))
    return music_files


def get_media_type(filename):
    """根据文件扩展名获取媒体类型"""
    video_extensions = {'mp4', 'mov', 'avi', 'webm'}
    ext = filename.rsplit('.', 1)[1].lower() if '.' in filename else ''
    return 'video' if ext in video_extensions else 'image'


@app.route('/')
def index():
    """主页面"""
    music_list = get_available_music()

    # 检查用户是否已经解锁了回忆功能
    memory_unlocked = session.get('memory_unlocked', False)

    return render_template('index.html',
                           name="李雪",
                           music_list=music_list,
                           memory_unlocked=memory_unlocked)


@app.route('/memories')
def memories():
    """回忆页面"""
    # 检查是否已解锁，如果没有解锁则重定向到主页
    if not session.get('memory_unlocked', False):
        return render_template('index.html',
                               name="李雪",
                               music_list=get_available_music(),
                               memory_unlocked=False)

    messages = Message.query.order_by(Message.created_at.desc()).limit(50).all()
    photos = Photo.query.order_by(Photo.display_order.asc(), Photo.created_at.desc()).all()
    music_list = get_available_music()
    return render_template('memories.html', messages=messages, photos=photos, music_list=music_list)


@app.route('/api/unlock_memory', methods=['POST'])
def unlock_memory():
    """解锁回忆功能API"""
    data = request.get_json()
    unlock_type = data.get('type', '')

    # 设置解锁状态
    session['memory_unlocked'] = True

    return jsonify({
        'success': True,
        'message': f'回忆功能已通过{unlock_type}解锁！',
        'unlocked': True
    })


@app.route('/api/check_memory_lock', methods=['GET'])
def check_memory_lock():
    """检查回忆功能是否已解锁"""
    return jsonify({
        'unlocked': session.get('memory_unlocked', False)
    })


@app.route('/api/messages', methods=['GET', 'POST', 'DELETE'])
def handle_messages():
    """消息API"""
    if request.method == 'POST':
        data = request.get_json()
        if not data or not data.get('content'):
            return jsonify({'error': '内容不能为空'}), 400

        message = Message(
            content=data.get('content'),
            sender=data.get('sender', '李雪')
        )
        db.session.add(message)
        db.session.commit()

        return jsonify({
            'id': message.id,
            'content': message.content,
            'sender': message.sender,
            'created_at': message.created_at.strftime('%Y-%m-%d %H:%M:%S')
        })

    elif request.method == 'DELETE':
        """删除留言API"""
        data = request.get_json()
        message_id = data.get('id')

        if not message_id:
            return jsonify({'error': '缺少留言ID'}), 400

        message = Message.query.get(message_id)
        if not message:
            return jsonify({'error': '留言不存在'}), 404

        # 删除留言
        db.session.delete(message)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': '留言删除成功'
        })

    # GET请求
    messages = Message.query.order_by(Message.created_at.desc()).limit(100).all()
    return jsonify([{
        'id': m.id,
        'content': m.content,
        'sender': m.sender,
        'created_at': m.created_at.strftime('%Y-%m-%d %H:%M:%S')
    } for m in messages])


@app.route('/api/photos', methods=['GET', 'POST', 'PUT', 'DELETE'])
def handle_photos():
    """照片/视频API"""
    if request.method == 'POST':
        if 'photo' not in request.files:
            return jsonify({'error': '没有文件'}), 400

        file = request.files['photo']
        if file.filename == '':
            return jsonify({'error': '没有选择文件'}), 400

        if file and allowed_file(file.filename):
            filename = secure_filename(file.filename)
            # 添加时间戳避免重名
            timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
            filename = f"{timestamp}_{filename}"

            # 获取媒体类型
            media_type = get_media_type(filename)

            filepath = os.path.join(app.config['UPLOAD_FOLDER'], filename)
            file.save(filepath)

            # 获取最大display_order
            max_order = db.session.query(db.func.max(Photo.display_order)).scalar() or 0

            # 处理自定义日期
            custom_date_str = request.form.get('custom_date', '')
            custom_date = None
            if custom_date_str:
                try:
                    custom_date = datetime.strptime(custom_date_str, '%Y-%m-%d')
                except ValueError:
                    pass  # 如果日期格式无效，使用None

            photo = Photo(
                filename=filename,
                caption=request.form.get('caption', ''),
                custom_date=custom_date,
                media_type=media_type,
                display_order=max_order + 1
            )
            db.session.add(photo)
            db.session.commit()

            return jsonify({
                'id': photo.id,
                'filename': filename,
                'caption': photo.caption,
                'custom_date': photo.custom_date.strftime('%Y-%m-%d') if photo.custom_date else None,
                'media_type': photo.media_type,
                'display_order': photo.display_order,
                'created_at': photo.created_at.strftime('%Y-%m-%d %H:%M:%S')
            })

    elif request.method == 'PUT':
        """更新照片/视频顺序、标题或自定义日期"""
        data = request.get_json()
        photo_id = data.get('id')

        if not photo_id:
            return jsonify({'error': '缺少ID'}), 400

        photo = Photo.query.get(photo_id)
        if not photo:
            return jsonify({'error': '照片/视频不存在'}), 404

        if 'display_order' in data:
            photo.display_order = data['display_order']

        if 'caption' in data:
            photo.caption = data['caption']

        if 'custom_date' in data:
            custom_date_str = data['custom_date']
            if custom_date_str:
                try:
                    photo.custom_date = datetime.strptime(custom_date_str, '%Y-%m-%d')
                except ValueError:
                    photo.custom_date = None
            else:
                photo.custom_date = None

        db.session.commit()

        return jsonify({
            'success': True,
            'message': '更新成功'
        })

    elif request.method == 'DELETE':
        """删除照片/视频"""
        data = request.get_json()
        photo_id = data.get('id')

        if not photo_id:
            return jsonify({'error': '缺少ID'}), 400

        photo = Photo.query.get(photo_id)
        if not photo:
            return jsonify({'error': '照片/视频不存在'}), 404

        # 删除文件
        filepath = os.path.join(app.config['UPLOAD_FOLDER'], photo.filename)
        if os.path.exists(filepath):
            os.remove(filepath)

        # 删除数据库记录
        db.session.delete(photo)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': '删除成功'
        })

    # GET请求 - 按显示顺序排序
    photos = Photo.query.order_by(Photo.display_order.asc(), Photo.created_at.desc()).all()
    return jsonify([{
        'id': p.id,
        'filename': p.filename,
        'caption': p.caption,
        'custom_date': p.custom_date.strftime('%Y-%m-%d') if p.custom_date else None,
        'media_type': p.media_type,
        'display_order': p.display_order,
        'created_at': p.created_at.strftime('%Y-%m-%d %H:%M:%S')
    } for p in photos])


@app.route('/uploads/<filename>')
def uploaded_file(filename):
    """访问上传的文件"""
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)


@app.route('/static/music/<filename>')
def serve_music(filename):
    """提供音乐文件"""
    return send_from_directory(app.config['MUSIC_FOLDER'], filename)


@app.route('/api/photos/reorder', methods=['POST'])
def reorder_photos():
    """重新排序照片/视频API"""
    data = request.get_json()
    new_order = data.get('order', [])

    if not new_order:
        return jsonify({'error': '缺少排序数据'}), 400

    try:
        for index, photo_id in enumerate(new_order):
            photo = Photo.query.get(photo_id)
            if photo:
                photo.display_order = index + 1

        db.session.commit()

        return jsonify({
            'success': True,
            'message': '排序更新成功'
        })
    except Exception as e:
        db.session.rollback()
        return jsonify({'error': str(e)}), 500


@app.route('/api/music/list')
def get_music_list():
    """获取音乐列表API"""
    music_list = get_available_music()
    return jsonify(music_list)


@app.route('/api/special', methods=['GET'])
def special_secret():
    """隐藏彩蛋API - 输入你们的特殊日期"""
    secret_key = request.args.get('key', '')

    secrets = {
        '20260117': '❤️ 这是我们的开始，愿未来每一天都有你 ❤️',
        'ilovelixue': '🎉 恭喜你发现隐藏彩蛋！李雪，我爱你！ 🎉',
        '5201314': '💝 5201314，爱你一生一世 💝',
    }

    message = secrets.get(secret_key, None)
    if message:
        # 输入正确密码时解锁回忆功能
        session['memory_unlocked'] = True
        return jsonify({
            'success': True,
            'message': message,
            'unlocked_memory': True
        })

    return jsonify({'success': False}), 404


@app.route('/api/stats')
def get_stats():
    """获取统计数据"""
    message_count = Message.query.count()
    photo_count = Photo.query.filter_by(media_type='image').count()  # 只统计图片
    video_count = Photo.query.filter_by(media_type='video').count()

    return jsonify({
        'messages': message_count,
        'photos': photo_count,  # 只返回图片数量
        'videos': video_count,
        'total_media': photo_count + video_count
    })


@app.errorhandler(404)
def not_found(error):
    return jsonify({'error': '页面未找到'}), 404


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 1314))
    app.run(host='0.0.0.0', port=port, debug=False)
