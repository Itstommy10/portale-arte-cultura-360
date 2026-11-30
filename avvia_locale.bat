@echo off
chcp 65001 >nul
title Portale Arte e Cultura 360 - Avvio locale

echo ============================================
echo  PORTALE ARTE E CULTURA 360 - AVVIO LOCALE
echo ============================================
echo.

set "PROJECT_DIR=%~dp0"
cd /d "%PROJECT_DIR%"

echo [1/6] Controllo Python...
python --version >nul 2>&1
if errorlevel 1 (
    echo ERRORE: Python non trovato. Installa Python da https://python.org
    pause
    exit /b 1
)
echo OK - Python trovato

echo.
echo [2/6] Controllo MySQL...
set "MYSQL_BIN=mysql"
where mysql >nul 2>&1
if %ERRORLEVEL% neq 0 (
    if exist "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" (
        set "MYSQL_BIN=C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
        echo OK - MySQL 8.0 trovato in Program Files
    ) else if exist "C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe" (
        set "MYSQL_BIN=C:\Program Files\MySQL\MySQL Server 8.4\bin\mysql.exe"
        echo OK - MySQL 8.4 trovato in Program Files
    ) else if exist "C:\Program Files\MySQL\MySQL Server 9.0\bin\mysql.exe" (
        set "MYSQL_BIN=C:\Program Files\MySQL\MySQL Server 9.0\bin\mysql.exe"
        echo OK - MySQL 9.0 trovato in Program Files
    ) else if exist "C:\xampp\mysql\bin\mysql.exe" (
        set "MYSQL_BIN=C:\xampp\mysql\bin\mysql.exe"
        echo OK - MySQL trovato in XAMPP
    ) else (
        echo ATTENZIONE: MySQL non trovato nel PATH. Assicurati che sia installato.
    )
) else (
    echo OK - MySQL trovato nel PATH
)

echo.
echo [3/6] Controllo file .env...
if not exist ".env" (
    echo File .env non trovato. Creo da .env.example...
    if exist ".env.example" (
        copy ".env.example" ".env" >nul
        echo Creato .env da esempio. MODIFICALO con le tue credenziali MySQL!
        echo.
        notepad ".env"
    ) else (
        echo ERRORE: .env.example non trovato
        pause
        exit /b 1
    )
) else (
    echo OK - .env presente
)

echo.
echo [4/6] Installazione dipendenze Python...
pip install -r requirements.txt -q
if errorlevel 1 (
    echo ERRORE: Installazione dipendenze fallita
    pause
    exit /b 1
)
echo OK - Dipendenze installate

echo.
echo [5/6] Controllo database...
python -c "import sys, os; sys.path.insert(0, os.path.join(os.getcwd(), 'backend')); from config import Config; import mysql.connector; conn = mysql.connector.connect(host=Config.DB_HOST, port=Config.DB_PORT, user=Config.DB_USER, password=Config.DB_PASSWORD, database=Config.DB_NAME); cur = conn.cursor(); cur.execute('SELECT 1 FROM utenti LIMIT 1'); cur.fetchall(); conn.close()" >nul 2>&1
if %ERRORLEVEL% neq 0 (
    echo.
    echo Database/tabelle mancanti. Creazione...
    
    :: Leggi password da .env
    set "DB_PASS="
    for /f "tokens=2 delims==" %%A in ('findstr /r /c:"^DB_PASSWORD=" ".env" 2^>nul') do set "DB_PASS=%%A"
    if not defined DB_PASS set "DB_PASS=root123"
    
    echo Eseguo schema SQL usando %MYSQL_BIN%...
    "%MYSQL_BIN%" -u root -p%DB_PASS% < setup_mysql.sql
    if %ERRORLEVEL% neq 0 (
        echo ERRORE: Impossibile creare database. Controlla credenziali in .env e che MySQL sia avviato.
        pause
        exit /b 1
    )
    echo OK - Schema creato
    
    echo Inserimento dati di prova...
    cd backend
    python dati_prova.py
    cd ..
    echo OK - Dati di prova inseriti
) else (
    echo OK - Database e tabelle presenti
)

echo.
echo [6/6] Avvio server Flask...
echo.
echo ============================================
echo  SERVER IN ESECUZIONE SU http://localhost:5000
echo  Premi CTRL+C per fermare
echo ============================================
echo.

cd backend
python app.py
