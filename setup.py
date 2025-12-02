import os
import sys
import subprocess
import shutil

def print_header(text):
    """Imprime un encabezado formateado"""
    print("\n" + "="*60)
    print(f"  {text}")
    print("="*60 + "\n")

def check_python_version():
    """Verifica la versión de Python"""
    print_header("Verificando versión de Python")
    
    version = sys.version_info
    print(f"Python {version.major}.{version.minor}.{version.micro}")
    
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print("❌ Error: Se requiere Python 3.8 o superior")
        sys.exit(1)
    
    print("✅ Versión de Python compatible")

def create_directory_structure():
    """Crea la estructura de directorios"""
    print_header("Creando estructura de directorios")
    
    directories = [
        'templates',
        'static',
        'uploads',
        'instance'
    ]
    
    for directory in directories:
        if not os.path.exists(directory):
            os.makedirs(directory)
            print(f"✅ Creado: {directory}/")
        else:
            print(f"✓ Ya existe: {directory}/")

def check_tesseract():
    """Verifica si Tesseract está instalado"""
    print_header("Verificando Tesseract OCR")
    
    try:
        result = subprocess.run(['tesseract', '--version'], 
                              capture_output=True, 
                              text=True)
        print("✅ Tesseract encontrado:")
        print(result.stdout.split('\n')[0])
    except FileNotFoundError:
        print("❌ Tesseract no encontrado")
        print("\nPor favor, instala Tesseract OCR:")
        print("\nWindows:")
        print("  https://github.com/UB-Mannheim/tesseract/wiki")
        print("\nLinux (Ubuntu/Debian):")
        print("  sudo apt-get install tesseract-ocr tesseract-ocr-spa tesseract-ocr-eng")
        print("\nMac:")
        print("  brew install tesseract tesseract-lang")
        return False
    
    return True

def create_env_file():
    """Crea el archivo .env si no existe"""
    print_header("Configurando archivo .env")
    
    if os.path.exists('.env'):
        print("✓ Archivo .env ya existe")
        return
    
    if os.path.exists('.env.example'):
        shutil.copy('.env.example', '.env')
        print("✅ Archivo .env creado desde .env.example")
        print("\n⚠️  IMPORTANTE: Edita el archivo .env y configura tu OPENAI_API_KEY")
    else:
        # Crear .env básico
        with open('.env', 'w') as f:
            f.write("# Configuración del Sistema de Análisis de CVs\n\n")
            f.write("# OpenAI API Key (REQUERIDO)\n")
            f.write("OPENAI_API_KEY=tu_api_key_aqui\n\n")
            f.write("# Flask\n")
            f.write("FLASK_ENV=production\n")
            f.write("SECRET_KEY=cambia-esta-clave-secreta\n\n")
            f.write("# Servidor\n")
            f.write("HOST=0.0.0.0\n")
            f.write("PORT=5000\n")
        
        print("✅ Archivo .env creado")
        print("\n⚠️  IMPORTANTE: Edita el archivo .env y configura tu OPENAI_API_KEY")

def install_dependencies():
    """Instala las dependencias de Python"""
    print_header("Instalando dependencias de Python")
    
    if not os.path.exists('requirements.txt'):
        print("❌ Error: No se encontró requirements.txt")
        return False
    
    try:
        print("Instalando paquetes... (esto puede tomar varios minutos)")
        subprocess.check_call([sys.executable, '-m', 'pip', 'install', '-r', 'requirements.txt'])
        print("✅ Dependencias instaladas correctamente")
        return True
    except subprocess.CalledProcessError:
        print("❌ Error al instalar dependencias")
        return False

def initialize_database():
    """Inicializa la base de datos"""
    print_header("Inicializando base de datos")
    
    try:
        import sqlite3
        
        conn = sqlite3.connect('cv_database.db')
        c = conn.cursor()
        
        c.execute('''CREATE TABLE IF NOT EXISTS candidates
                     (id INTEGER PRIMARY KEY AUTOINCREMENT,
                      nombre TEXT,
                      apellido TEXT,
                      categoria TEXT,
                      nivel_academico REAL,
                      estabilidad_laboral REAL,
                      experiencia_laboral REAL,
                      skills_score REAL,
                      score_total REAL,
                      email TEXT,
                      telefono TEXT,
                      texto_completo TEXT,
                      analisis_ats TEXT,
                      fecha_carga TIMESTAMP,
                      nombre_archivo TEXT)''')
        
        conn.commit()
        conn.close()
        
        print("✅ Base de datos inicializada correctamente")
        return True
    except Exception as e:
        print(f"❌ Error al inicializar base de datos: {e}")
        return False

def verify_files():
    """Verifica que todos los archivos necesarios existan"""
    print_header("Verificando archivos del proyecto")
    
    required_files = {
        'app.py': 'Aplicación principal',
        'requirements.txt': 'Dependencias',
        'templates/index.html': 'Template HTML',
        'static/app.js': 'JavaScript'
    }
    
    all_present = True
    for file, description in required_files.items():
        if os.path.exists(file):
            print(f"✅ {description}: {file}")
        else:
            print(f"❌ Falta {description}: {file}")
            all_present = False
    
    return all_present

def print_next_steps():
    """Imprime los próximos pasos"""
    print_header("Configuración completada")
    
    print("📝 Próximos pasos:\n")
    print("1. Edita el archivo .env y configura tu OPENAI_API_KEY:")
    print("   OPENAI_API_KEY=sk-tu-clave-aqui")
    print("\n2. Si no tienes una API Key de OpenAI:")
    print("   - Ve a https://platform.openai.com/api-keys")
    print("   - Crea una nueva API Key")
    print("   - Asegúrate de tener créditos en tu cuenta")
    print("\n3. Inicia la aplicación:")
    print("   python app.py")
    print("\n4. Abre tu navegador en:")
    print("   http://localhost:5000")
    print("\n5. ¡Comienza a analizar CVs!")
    
    print("\n" + "="*60)
    print("  Para más información, consulta el README.md")
    print("="*60 + "\n")

def main():
    """Función principal"""
    print("\n" + "🚀 "*20)
    print("  SISTEMA DE ANÁLISIS DE CVs - CONFIGURACIÓN INICIAL")
    print("🚀 "*20)
    
    # Verificaciones y configuración
    check_python_version()
    create_directory_structure()
    
    tesseract_ok = check_tesseract()
    if not tesseract_ok:
        print("\n⚠️  Advertencia: Tesseract no está instalado.")
        print("   El OCR para imágenes no funcionará hasta que lo instales.")
        response = input("\n¿Deseas continuar de todos modos? (s/n): ")
        if response.lower() != 's':
            print("Configuración cancelada.")
            sys.exit(1)
    
    create_env_file()
    
    # Verificar archivos
    if not verify_files():
        print("\n❌ Error: Faltan archivos del proyecto")
        print("   Asegúrate de tener todos los archivos necesarios")
        sys.exit(1)
    
    # Instalar dependencias
    if not install_dependencies():
        print("\n❌ Error en la instalación de dependencias")
        sys.exit(1)
    
    # Inicializar base de datos
    if not initialize_database():
        print("\n⚠️  Advertencia: No se pudo inicializar la base de datos")
    
    # Próximos pasos
    print_next_steps()

if __name__ == '__main__':
    try:
        main()
    except KeyboardInterrupt:
        print("\n\nConfiguración cancelada por el usuario.")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error inesperado: {e}")
        sys.exit(1)