# GameHub

Kho **13 trò chơi web tĩnh** (HTML/JS/Tailwind CSS), hỗ trợ **phòng chơi trực tiếp**, **Cloud Save / đánh giá / bình luận** qua Supabase và **tải app Android (APK) trực tiếp** (đóng gói bằng Capacitor).

## Trang chính

- `index.html` — Trang chủ (tìm kiếm, lọc danh mục, bảng xếp hạng theo lượt chơi & sao, chi tiết game, đánh giá 1–5★, bình luận).
- `room.html` — Phòng chơi trực tiếp (mã 8 ký tự, tối đa 20 người).
- `profile.html` — Hồ sơ người chơi, đăng nhập Cloud Save, bật/tắt giao diện Sáng / Tối.
- `game-health.html` — Kiểm tra sức khỏe 13 game & thống kê trực tiếp (Admin).

## Danh sách 13 trò chơi (`games/`)

`arrow-escape.html` · `blockudoku.html` · `candy-kingdom.html` · `classic-animal-matching-game.html` · `evoclash.html` · `fruit-ninja.html` · `knife-hit.html` · `mini-auto-chess.html` · `parking-jam.html` · `suika-merge.html` · `tower-defense.html` · `vua-tu-vung.html` · `water-sort.html`

## Cấu trúc dự án

```text
├── index.html, room.html, profile.html, game-health.html
├── games/                  # 13 trò chơi web
├── js/
│   ├── cloud-save.js       # Supabase Auth, Cloud Save, rating, comment & realtime
│   ├── game-health.js      # Kiểm tra sức khỏe & chấm điểm game
│   ├── mac-assets.js       # Procedural PBR texture & Web Audio SFX (Cờ Nhân Phẩm Mini 3D)
│   ├── mac-models.js       # Mô hình 3D Three.js điêu khắc (Cờ Nhân Phẩm Mini 3D)
│   ├── ui-helpers.js       # Toast & confirm modal dùng chung
│   └── vi-dict.js          # Từ điển tiếng Việt (Vua Từ Vựng)
├── database/gamehub-full.sql
├── styles/                 # input.css, tailwind.css
├── images/                 # hub, arrow-escape, candy-kingdom, fruit-ninja, parking-jam, tower-defense
├── scripts/prepare-www.mjs # Chuẩn bị www/ cho Capacitor
├── android/                # Dự án Android (Capacitor)
├── tests/smoke.test.mjs    # Kiểm thử tự động
└── .github/workflows/deploy-pages.yml
```

## Lệnh thường dùng

```bash
npm test             # Chạy tests/smoke.test.mjs
npm run build:css    # Build styles/tailwind.css (Tailwind CLI v3)
npm run cap:prepare  # Tạo thư mục www/ cho Capacitor
npm run cap:sync     # Prepare www/ + npx cap sync android
npm run apk:debug    # Sync Android + build APK debug (android/app/build/outputs/apk/debug/app-debug.apk)
```

## Tải app Android (APK)

- **Tải bản APK mới nhất:** [GameHub APK (Google Drive)](https://drive.google.com/file/d/1WgEE9suw-X5Mixv-lYskLfTZnUUyvOT7/view?usp=drive_link)
- Có thể tải và cài đặt trực tiếp file **APK** trên thiết bị Android (bật *Cài đặt từ nguồn không xác định* nếu được hỏi), hoặc tự build bằng lệnh `npm run apk:debug`.
