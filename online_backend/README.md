# online-web — бекенд для лічильника гравців на сайті

Віддає JSON на `/api/online` у форматі, який вже очікує фронт
ghostgta.netlify.app (Netlify `_redirects` вже проксіює
`/api/online` сюди — нічого міняти в самому сайті не треба).

## Локальний запуск
```
npm install
npm start
```
Відкрити http://localhost:3000/api/online

## Деплой на Render

Якщо у вас вже є сервіс `online-web-zriw` на Render — просто замініть
його код цими файлами (через підключений GitHub-репозиторій або
"Manual Deploy" → завантажити архів), і додайте/перевірте змінні
оточення нижче в Render → ваш сервіс → **Environment**.

Якщо сервісу ще нема — створіть новий **Web Service**:
- Build Command: `npm install`
- Start Command: `npm start`

### Environment Variables
| Ключ                | Значення              | Опис                                    |
|----------------------|------------------------|------------------------------------------|
| `MTA_HOST`           | `g1.ketrix.cloud`     | хост ігрового сервера                    |
| `MTA_PORT`           | `20032`               | ігровий порт                             |
| `MTA_QUERY_OFFSET`   | `123`                 | ASE query-порт = MTA_PORT + це значення  |
| `MTA_HTTP_PORT`      | `22106`               | httpport з mtaserver.conf (fallback)     |
| `SERVER_NAME`        | `Центральна Україна`  | назва сервера, як показується на сайті   |

`PORT` виставляє сам Render автоматично — його чіпати не треба.

## Важливо: ASE-порт має бути відкритий назовні

Render — це чужий хмарний сервер, він так само стукається до вашого
MTA ззовні, як і будь-який гравець. Тобто UDP-порт
`MTA_PORT + MTA_QUERY_OFFSET` (у вас зараз `20032 + 123 = 20155`)
має бути відкритий на файрволі/хостинг-панелі, інакше спрацює лише
HTTP-fallback через `MTA_HTTP_PORT` (тільки кількість гравців, без
maxPlayers).
