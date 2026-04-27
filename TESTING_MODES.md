# Режимы запуска интеграционных тестов

Тесты поддерживают два режима работы:

## 1. Локальный режим (по умолчанию)
Тесты автоматически поднимают приложение в памяти и тестируют его.

```bash
dotnet test Backend.sln
```

Тесты используют `WebApplicationFactory<Program>` для создания in-memory экземпляра приложения.

---

## 2. Режим удаленного сервера
Тесты подключаются к развернутому инстансу приложения и тестируют его через HTTP.

### Подготовка к запуску:

1. **Запустить приложение на определенном порту:**
```bash
dotnet run --urls "http://localhost:5000"
```
Или если приложение уже развернуто на production/staging сервере.

2. **Установить переменную окружения и запустить тесты:**

**Windows (PowerShell):**
```powershell
$env:INTEGRATION_TEST_URL = "http://localhost:5000"
dotnet test Backend.sln
```

**Windows (Command Prompt):**
```cmd
set INTEGRATION_TEST_URL=http://localhost:5000
dotnet test Backend.sln
```

**Linux/macOS:**
```bash
export INTEGRATION_TEST_URL=http://localhost:5000
dotnet test Backend.sln
```

### Примеры с разными хостами:

**Локальный сервер на порту 5000:**
```powershell
$env:INTEGRATION_TEST_URL = "http://localhost:5000"
dotnet test Backend.sln
```

**Локальный сервер на кастомном порту:**
```powershell
$env:INTEGRATION_TEST_URL = "http://localhost:8080"
dotnet test Backend.sln
```

**Production сервер:**
```powershell
$env:INTEGRATION_TEST_URL = "https://api.example.com"
dotnet test Backend.sln
```

**Staging сервер:**
```powershell
$env:INTEGRATION_TEST_URL = "https://staging-api.example.com"
dotnet test Backend.sln
```

---

## Что происходит в каждом режиме?

### Локальный режим:
- ✅ Тесты создают/очищают БД перед и после каждого теста
- ✅ Полная изоляция тестов
- ✅ Быстрый запуск, нет сетевых задержек
- ✅ Не требует запущенного сервера

### Режим удаленного сервера:
- ✅ Тесты работают через HTTP API
- ✅ Тестируются реальные сценарии с сетью
- ✅ Можно тестировать production-like конфигурацию
- ⚠️ Не очищает БД между тестами (требует чистого состояния)
- ⚠️ Зависит от доступности сервера

---

## Проверка режима при запуске

Если посмотреть в лог тестов, можно увидеть информацию о режиме работы:

**Локальный режим:** Тесты используют WebApplicationFactory и создают БД в памяти

**Удаленный режим:** Все запросы идут на http://localhost:5000 (или заданный URL)
