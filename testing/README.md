# UI тесты с Playwright

Инструкция по запуску UI тестов для проекта.

Требования:
- Node.js 16+
- Запущенный фронтенд: по умолчанию `http://localhost:3000` (React dev server). Можно переопределить через `BASE_URL`.

Установка и запуск:

```bash
cd testing
npm install
npx playwright install
npm test
```

Реализация:
- Используется Playwright Test + паттерн Page Object в папке `pages/`.
- Тесты — `tests/products.spec.js` и `tests/dishes.spec.js`.
//локаторы пейдж обжект