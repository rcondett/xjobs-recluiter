import os
from dotenv import load_dotenv

# Cargar variables de entorno
load_dotenv()

class Config:
    """Configuración de la aplicación"""
    
    # Flask
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    DEBUG = os.getenv('FLASK_ENV', 'production') == 'development'
    
    # Servidor
    HOST = os.getenv('HOST', '0.0.0.0')
    PORT = int(os.getenv('PORT', 5000))
    
    # Archivos
    UPLOAD_FOLDER = os.getenv('UPLOAD_FOLDER', 'uploads')
    MAX_CONTENT_LENGTH = int(os.getenv('MAX_UPLOAD_SIZE', 524288000))  # 500MB
    ALLOWED_EXTENSIONS = {'pdf', 'docx', 'doc', 'png', 'jpg', 'jpeg'}
    
    # OpenAI
    OPENAI_API_KEY = os.getenv('OPENAI_API_KEY')
    OPENAI_MODEL = 'gpt-4o-mini'
    
    # Base de datos
    DATABASE_NAME = os.getenv('DATABASE_NAME', 'cv_database.db')
    
    # Tesseract (opcional, si necesitas especificar la ruta)
    TESSERACT_CMD = os.getenv('TESSERACT_CMD', None)
    
    # Configuración de procesamiento
    MAX_FILES_PER_BATCH = 300
    TIMEOUT_PER_FILE = 60  # segundos
    
    @staticmethod
    def init_app(app):
        """Inicializar configuración en la aplicación"""
        # Crear carpeta de uploads si no existe
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
        
        # Validar API Key
        if not Config.OPENAI_API_KEY:
            print("⚠️  ADVERTENCIA: OPENAI_API_KEY no está configurada")
            print("   Por favor, configura tu API Key en el archivo .env")
        
        # Configurar Tesseract si es necesario
        if Config.TESSERACT_CMD:
            import pytesseract
            pytesseract.pytesseract.tesseract_cmd = Config.TESSERACT_CMD

class DevelopmentConfig(Config):
    """Configuración para desarrollo"""
    DEBUG = True
    TESTING = False

class ProductionConfig(Config):
    """Configuración para producción"""
    DEBUG = False
    TESTING = False
    
    # Configuraciones adicionales de seguridad para producción
    SESSION_COOKIE_SECURE = True
    SESSION_COOKIE_HTTPONLY = True
    SESSION_COOKIE_SAMESITE = 'Lax'

class TestingConfig(Config):
    """Configuración para testing"""
    TESTING = True
    DEBUG = True
    DATABASE_NAME = 'test_cv_database.db'

# Diccionario de configuraciones
config = {
    'development': DevelopmentConfig,
    'production': ProductionConfig,
    'testing': TestingConfig,
    'default': ProductionConfig
}