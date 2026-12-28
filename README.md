# NutriScan frontend

Giao diện NutriScan dùng React 18, TypeScript, React Router và Vite. Source được tổ chức theo tính năng trong `src/features`; mã dùng chung nằm trong `src/shared`.

## Chạy dự án

Yêu cầu Node.js 22.13 trở lên. Cài dependency bằng `npm ci`, sao chép `.env.example` thành `.env` nếu cần cấu hình API, sau đó chạy `npm run dev`.

Các lệnh kiểm tra:

- `npm run lint`: kiểm tra quy tắc code.
- `npm run typecheck`: kiểm tra TypeScript.
- `npm run build`: tạo bản production trong `dist`.

## Cấu trúc

- `src/features/auth`, `home`, `nutrition`, `pantry`, `profile`, `scan`, `user`: trang, component, API và kiểu dữ liệu theo từng tính năng.
- `src/shared/api/httpClient.ts`: HTTP client duy nhất, xử lý lỗi, token và refresh phiên.
- `src/shared/auth`: trạng thái đăng nhập và lưu token.
- `src/shared/components`: điều hướng, dialog và thành phần dùng chung.
- `src/index.css`: màu sắc, typography, focus và motion token toàn ứng dụng.

Khi thêm tính năng, đặt API, types, component và page trong thư mục feature tương ứng. Dùng token CSS hiện có và giữ tên có thể truy cập bằng bàn phím/đọc màn hình cho mọi điều khiển tương tác.

