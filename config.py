# config.py.txt
import os


class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY') or 'your-secret-key-change-this-in-production'
    SQLALCHEMY_DATABASE_URI = 'sqlite:///messages.db'
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    UPLOAD_FOLDER = 'uploads'
    MAX_CONTENT_LENGTH = 16 * 1024 * 1024  # 16MB
    ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'mp3'}

    # 会话配置
    SESSION_TYPE = 'filesystem'  # 可以使用'simple'、'filesystem'或'redis'等
    SESSION_PERMANENT = True
    PERMANENT_SESSION_LIFETIME = 86400  # 24小时