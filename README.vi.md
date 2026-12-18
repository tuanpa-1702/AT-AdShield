# AT AdShield – Chrome extension chặn quảng cáo (Manifest V3)

[English](README.md) | **Tiếng Việt**

## Cài đặt (chế độ nhà phát triển)
1. Mở `chrome://extensions`, bật **Developer mode** (góc phải).
2. Bấm **Load unpacked** → chọn thư mục này (thư mục chứa `manifest.json`).
3. Ghim biểu tượng khiên đỏ lên thanh công cụ, mở popup để chỉnh cấp độ.

## 4 cấp độ
| Cấp | Chặn mạng (DNR) | Ẩn phần tử (CSS) | Rủi ro lỗi trang |
|---|---|---|---|
| 1 Nhẹ | QC YouTube + mạng QC Google | QC YouTube, khung AdSense/GPT | Rất thấp |
| 2 Cân bằng (mặc định) | + ~60 mạng QC phổ biến | + khung QC thường gặp | Thấp |
| 3 Mạnh | + tracker/analytics, IMA SDK, mạng QC VN | + merch, quảng bá, banner dính | Trung bình |
| 4 Tối đa | + widget MXH, push notification | + selector rộng (.ad, .ads…), banner cookie, hộp cảnh báo chặn QC của YouTube | Cao |

Các cấp cộng dồn: cấp N = cấp 1..N.

## YouTube được xử lý 3 lớp
1. **`content/yt-main.js`** (MAIN world, chạy trước script YouTube): gỡ `adPlacements`, `adSlots`, `playerAds` khỏi `ytInitialPlayerResponse`, `JSON.parse`, `fetch` và XHR của `/youtubei/v1/*`; bỏ ô quảng cáo khỏi lưới trang chủ/tìm kiếm.
2. **`rules/level1.json`**: chặn các endpoint quảng cáo / đo lường quảng cáo.
3. **`content/yt-isolated.js`** (dự phòng): nếu QC vẫn phát, tự bấm Bỏ qua, tắt tiếng, tua tới cuối.

## Sửa danh sách chặn
Sửa `tools/build_rules.py` rồi chạy `python3 tools/build_rules.py`, sau đó bấm **Reload** trên `chrome://extensions`.
Selector ẩn phần tử nằm trong `content/cosmetic.js`.

## Giới hạn
- YouTube thay đổi cấu trúc thường xuyên; khi QC lọt lại cần cập nhật key/selector.
- Nếu YouTube áp dụng quảng cáo ghép phía máy chủ (SSAI) cho tài khoản/khu vực của bạn, lớp 1–2 không có tác dụng, chỉ còn lớp 3 (tua nhanh).
- Danh sách chặn tự soạn, nhỏ hơn nhiều so với EasyList/uBlock filters.

## Quyền trình duyệt
`declarativeNetRequest` (chặn request), `declarativeNetRequestFeedback` (đếm số request bị chặn trong tab, hiển thị ở popup), `storage` (lưu cài đặt), `scripting` (đăng ký script YouTube), `tabs` (tạm dừng theo trang), `<all_urls>` (áp dụng mọi trang).

## Quyền riêng tư
Extension không gửi dữ liệu ra ngoài, không có máy chủ riêng, không phân tích hay theo dõi. Cài đặt (bật/tắt, cấp độ, danh sách trang tạm dừng, bộ đếm) chỉ lưu cục bộ bằng `chrome.storage.local`. Xem [PRIVACY.md](PRIVACY.md).

## Giấy phép
[MIT](LICENSE)
