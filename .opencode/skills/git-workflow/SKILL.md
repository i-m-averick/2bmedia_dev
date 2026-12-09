---
name: Git Workflow
description: Безопасный Git-процесс 2BMedia — ветки, проверка diff, коммиты, push рабочей ветки и защита пользовательских изменений.
---

# Git Workflow

## Перед началом
```powershell
git status --short --branch
git remote -v
git log -1 --oneline
git fetch origin
```
- Работай в корне текущего клона репозитория 2B Media School.
- Remote: `https://github.com/i-m-averick/2bmedia_dev.git`.
- Default branch: `main`.

## Ветка
- Новая независимая задача: `agent/<short-task-slug>` от актуальной `main`.
- Продолжение уже начатой агентской ветки: используй её, не создавай лишнюю.
- Не переключай ветки поверх незакоммиченных изменений. Чужие изменения сохраняй.

## Изменения и проверка
```powershell
git diff
git status --short
```
- Stage только файлы своей задачи. Не используй `git add .` без проверки.
- Проверь `git diff --cached` на секреты, `.env`, токены, приватные ключи, дампы, БД, build output и временные файлы.
- Перед коммитом: `npm run lint` и `npm run build`.

## Коммит и push
```powershell
git add <files>
git commit -m "<type>: <short description>"
git push -u origin <branch>
```
- Коммит должен содержать только изменения этой задачи.
- После push проверь `git status` и `git log -1`.
- При отклонённом push сделай `git fetch`, изучи расхождение и интегрируй безопасно. Force push запрещён.

## Запрещено
- `git reset --hard`, `git clean -fd`, force push, destructive checkout.
- Прямой push в `main`, автоматическое слияние PR.
- Удаление пользовательских веток, stash и worktree.
- Публикация секретов, персональных данных, реальных заявок и production-дампов.

## Блокер авторизации
- Если GitHub не авторизован, инициируй официальный browser/device flow (`gh auth login` или Git Credential Manager).
- Не проси пароль, PAT или токен в чате. После авторизации продолжай push.
