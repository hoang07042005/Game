# GameHub — Kho Trò Chơi Web

Kho 8 trò chơi web chạy tĩnh (HTML/JS/Tailwind CSS) kèm tính năng tạo phòng chơi trực tiếp (`room.html`) và đồng bộ Cloud Save qua Supabase (`js/cloud-save.js`).

## Cấu trúc thư mục

```text
.
├── .github/workflows/deploy-pages.yml
├── index.html                  # Trang chủ GameHub
├── room.html                   # Tạo & chơi phòng trực tiếp (mã 8 ký tự, tối đa 20 người)
├── games/                      # 8 trò chơi web
│   ├── arrow-escape.html
│   ├── blockudoku.html
│   ├── candy-kingdom.html
│   ├── classic-animal-matching-game.html
│   ├── fruit-ninja.html
│   ├── parking-jam.html
│   ├── tower-defense.html
│   └── water-sort.html
├── js/
│   ├── cloud-save.js           # Đồng bộ tiến độ Supabase
│   └── ui-helpers.js           # Toast & confirm modal dùng chung
├── styles/
│   ├── input.css
│   └── tailwind.css
├── images/
│   ├── hub/                    # logo-gamehub.svg, banner-*, logo-*
│   ├── arrow-escape/           # lv01–lv30
│   ├── tower-defense/          # td-*
│   ├── fruit-ninja/            # bg-fruit-ninja-*
│   └── candy-kingdom/          # candy-kingdom-bg.webp
├── tests/smoke.test.mjs        # Kiểm thử tự động
├── package.json
├── tailwind.config.js
└── README.md
```

## Lệnh thường dùng

```bash
npm test         # Chạy node --test tests/smoke.test.mjs
npm run build:css # Build lại styles/tailwind.css (cần Tailwind CLI v3)
```
