# AT AdShield

[English](README.md) | **Tiếng Việt**

Extension chặn quảng cáo và trình theo dõi gọn nhẹ, tôn trọng quyền riêng tư, chạy trên **Chrome, Edge, Cốc Cốc và Firefox** (Manifest V3). Một thanh trượt chọn mức chặn từ *Light* đến *Max*, popup hiển thị số quảng cáo đã chặn theo thời gian thực.

<p align="center">
  <img src="docs/images/popup-dark.png" alt="Popup AT AdShield – giao diện tối" width="300">
  &nbsp;&nbsp;
  <img src="docs/images/popup-light.png" alt="Popup AT AdShield – giao diện sáng" width="300">
</p>

## Kết quả kiểm tra

**100 % – 130 / 130** trên [adblock.turtlecute.org](https://adblock.turtlecute.org/) (Chrome, cấp *Max*, ngày 18/12/2026).

<p align="center">
  <img src="docs/images/test-result.png" alt="Kết quả adblock.turtlecute.org: chặn 130/130" width="640">
</p>

> Trang test kiểm tra 126 tên miền quảng cáo/theo dõi cố định cùng 4 bài kiểm tra ẩn phần tử và script. Điểm tuyệt đối ở đây không có nghĩa mọi quảng cáo trên mọi trang đều bị chặn – độ phủ thực tế phụ thuộc vào danh sách chặn (xem [Giới hạn](#giới-hạn)).

## Tính năng
- **4 cấp độ chặn** trên thanh trượt ngang – đổi là có hiệu lực ngay.
- **~215 tên miền quảng cáo, theo dõi, telemetry** chia theo mức rủi ro, cùng mẫu chặn script quảng cáo và ~100 bộ chọn ẩn phần tử.
- **Quảng cáo video** bị gỡ khỏi dữ liệu trình phát trước khi phát; nếu vẫn lọt sẽ tự bỏ qua, tắt tiếng và tua hết.
- **Bộ đếm realtime**: số quảng cáo bị chặn trên trang hiện tại và tổng cộng, hiển thị cả trên biểu tượng.
- **Tạm dừng theo trang** chỉ với một cú bấm.
- **Phân biệt bên thứ ba**: tên miền theo dõi chỉ bị chặn khi trang khác gọi tới, nên trang quản trị của chính dịch vụ đó vẫn dùng được.
- **Giao diện sáng/tối** theo hệ thống.
- **Không thu thập dữ liệu** – không máy chủ, không analytics ([PRIVACY.md](PRIVACY.md)).

## Các cấp độ chặn
Các cấp cộng dồn: cấp N áp dụng toàn bộ cấp 1..N.

| Cấp | Bổ sung | Rủi ro lỗi trang |
|---|---|---|
| 1 Light | Địa chỉ quảng cáo video, mạng quảng cáo Google, ô quảng cáo phổ biến | Rất thấp |
| 2 Balanced *(mặc định)* | ~80 mạng quảng cáo, trình theo dõi & đo lường, pixel mạng xã hội, telemetry của hãng thiết bị, class/script quảng cáo kinh điển – tương đương mặc định của uBlock Origin | Thấp |
| 3 Strong | Dịch vụ báo lỗi (Sentry, Bugsnag…), SDK quảng cáo video, mạng quảng cáo Việt Nam, `/ads.js`, khu vực tài trợ | Trung bình |
| 4 Max | Widget mạng xã hội, thông báo đẩy, banner cookie, hộp cảnh báo chặn quảng cáo, CSS diện rộng (`.ad`, `.ads`…) | Cao |

## Cài đặt

### Từ mã nguồn (mọi trình duyệt)
```bash
git clone https://github.com/tuanpa-1702/AT-AdShield.git
cd AT-AdShield
python3 tools/build.py
```
Lệnh này tạo `dist/chromium/`, `dist/firefox/` cùng gói `.zip` / `.xpi` cho từng bản.

| Trình duyệt | Các bước |
|---|---|
| **Chrome** | `chrome://extensions` → bật **Developer mode** → **Load unpacked** → chọn `dist/chromium` (hoặc thư mục gốc của repo) |
| **Edge** | `edge://extensions` → **Developer mode** → **Load unpacked** → `dist/chromium` |
| **Cốc Cốc** | `coccoc://extensions` → **Developer mode** → **Load unpacked** → `dist/chromium` |
| **Firefox** (tạm thời) | `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → `dist/firefox/manifest.json` – tự gỡ khi đóng Firefox |
| **Firefox** (lâu dài) | Ký file `dist/AT-AdShield-firefox-*.xpi` trên [addons.mozilla.org](https://addons.mozilla.org/developers/) ở chế độ *unlisted* (tự phân phối), rồi mở file đã ký bằng Firefox |

Yêu cầu: Chrome/Edge/Cốc Cốc 111 trở lên, Firefox 128 trở lên.
Trên Firefox, nếu popup báo *"Site access is off"*, bấm **Allow on all sites**.

### Cập nhật
Sau khi kéo code mới, chạy `python3 tools/build.py` và **Reload extension**. Popup tự nhận biết khi file trên ổ đĩa mới hơn bản đang chạy và hiện nút **Reload extension**.

## Cách xử lý quảng cáo video
1. `content/yt-main.js` chạy trước script của trang, gỡ dữ liệu quảng cáo (`adPlacements`, `adSlots`, `playerAds`) khỏi phản hồi trình phát, `JSON.parse`, `fetch` và XHR, đồng thời bỏ ô quảng cáo khỏi danh sách video.
2. `rules/level1.json` chặn các địa chỉ phát và đo lường quảng cáo.
3. `content/yt-isolated.js` là lớp dự phòng: nếu quảng cáo vẫn phát, tự bấm *Bỏ qua*, tắt tiếng và tua tới cuối.

## Cấu trúc dự án
```
manifest.json          Manifest (bản Chromium; build.py tự tạo bản Firefox)
background.js          Bộ quy tắc, trang tạm dừng, đăng ký script video, bộ đếm
content/cosmetic.js    Ẩn phần tử theo cấp độ
content/yt-main.js     Gỡ dữ liệu quảng cáo của trình phát (ngữ cảnh trang)
content/yt-isolated.js Dự phòng: bỏ qua / tua nhanh
popup/                 Popup trên thanh công cụ (thanh trượt, tạm dừng, bộ đếm)
rules/level1-4.json    Bộ quy tắc declarativeNetRequest được sinh tự động
tools/build_rules.py   Danh sách chặn → rules/*.json
tools/build.py         Đóng gói dist/chromium và dist/firefox
docs/images/           Ảnh chụp màn hình
```

## Sửa danh sách chặn
- Danh sách tên miền: sửa `tools/build_rules.py`.
- Ẩn phần tử: sửa `content/cosmetic.js`.
- Chạy `python3 tools/build.py` rồi reload extension.

## Khác biệt giữa các trình duyệt
| | Chrome / Edge / Cốc Cốc | Firefox |
|---|---|---|
| Phần chạy nền | Service worker | Event page (`background.scripts`) |
| Bộ đếm | Realtime theo từng yêu cầu (cài dạng unpacked) | Cập nhật khi trang tải xong và mỗi giây khi mở popup; có thể đếm thiếu một chút |
| Cài không qua store | Load unpacked | Chỉ tạm thời, trừ khi được Mozilla ký |

## Giới hạn
- Danh sách tự chọn lọc (~215 tên miền), nhỏ hơn nhiều so với EasyList / bộ lọc uBlock Origin, nên một số quảng cáo trên trang ít phổ biến vẫn có thể lọt. Hãy mở issue kèm địa chỉ trang.
- Quảng cáo được ghép thẳng vào luồng video phía máy chủ (SSAI) chỉ có thể tua nhanh, không gỡ được.
- Các trang thay đổi cấu trúc thường xuyên; khi quảng cáo quay lại cần cập nhật key và selector.
- Trên Chromium, bộ đếm realtime dùng API gỡ lỗi chỉ có ở extension cài dạng unpacked. Bản phát hành qua store cần cách đếm khác.
- Cấp 3–4 có thể làm hỏng một số trang. Dùng **Pause here** hoặc hạ cấp.
- Chặn quảng cáo có thể trái điều khoản sử dụng của một số trang. Hãy tự cân nhắc khi sử dụng.

## Quyền truy cập
| Quyền | Lý do |
|---|---|
| `declarativeNetRequest` | Chặn yêu cầu quảng cáo và theo dõi |
| `declarativeNetRequestFeedback` | Đếm số yêu cầu bị chặn cho bộ đếm |
| `storage` | Lưu cài đặt và bộ đếm trên máy |
| `scripting` | Đăng ký script video phải chạy trước script của trang |
| `tabs`, `webNavigation` | Biết trang hiện tại, đặt lại bộ đếm khi chuyển trang |
| `<all_urls>` | Áp dụng chặn và ẩn phần tử trên mọi trang |

## Nhật ký thay đổi
### 1.1.0 – 18/12/2026
- Hỗ trợ Firefox, Edge và Cốc Cốc; `tools/build.py` đóng gói bản Chromium và Firefox.
- Cấp Balanced chặn thêm trình theo dõi, đo lường, pixel mạng xã hội và telemetry thiết bị (đạt 100 % trên adblock.turtlecute.org ở cấp Strong/Max).
- Dịch vụ báo lỗi chuyển lên cấp Strong; thêm bộ lọc class mồi và script quảng cáo.
- Bộ đếm realtime (trang hiện tại + tổng) đồng bộ với số trên biểu tượng.
- Giao diện tiếng Anh, thiết kế lại popup, tự phát hiện bản chưa nạp và reload bằng một cú bấm.

### 1.0.0
- Bản đầu tiên: Chrome, thanh trượt 4 cấp, xử lý quảng cáo video.

## Giấy phép
[MIT](LICENSE) © 2026 Tuan PA
