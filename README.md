# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `oxlint-tsgolint` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## Статус присутствия в Firestore

Каждая вкладка авторизованного пользователя обновляет поле lastSeen в собственном документе каждые 30 секунд. Интерфейс читает только самую свежую запись пользователя и считает её действительной 90 секунд. Закрытие вкладки и выход инициируют удаление записи. При аварийном закрытии документ может остаться в базе, но после тайм-аута не влияет на статус.

Вставьте следующий блок внутрь существующего match /databases/{database}/documents в правилах Firestore. Сохраните правила других коллекций. Проверьте, что более широкие правила не разрешают запись за других пользователей. Чтение времени активности доступно гостям для публичного каталога. Если оно должно быть доступно только после входа, замените true на request.auth != null.

```text
match /presence/{uid}/sessions/{sessionId} {
  allow read: if true;
  allow create, update: if request.auth != null
    && request.auth.uid == uid
    && request.resource.data.keys().hasOnly(['lastSeen'])
    && request.resource.data.lastSeen == request.time;
  allow delete: if request.auth != null && request.auth.uid == uid;
}
```
