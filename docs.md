# NutriScan – chức năng theo màn hình

Tài liệu này liệt kê các chức năng hiện có trên giao diện để nhóm chia phần viết báo cáo. Một số chức năng cần API backend và cấu hình dịch vụ AI hoạt động.

## 1. Đăng nhập – `/login`

- Đăng nhập bằng email và mật khẩu.
- Đăng nhập Google.
- Hiện lỗi khi thông tin đăng nhập không hợp lệ; có nút xem/ẩn mật khẩu.

## 2. Đăng ký – `/register`

- Tạo tài khoản với họ tên, email và mật khẩu.
- Kiểm tra dữ liệu nhập và độ mạnh mật khẩu.
- Xác nhận đồng ý điều khoản, chính sách bảo mật.
- Hỗ trợ đăng ký Google.

## 3. Trang chủ – `/`

- Hiển thị lời chào và lối tắt hồ sơ.
- Tóm tắt dinh dưỡng trong ngày: calo, protein, carbohydrate và chất béo.
- Hiển thị công thức gần đây/đã lưu, thời gian nấu và calo ước tính; bấm món để mở chi tiết.
- Hiển thị số nguyên liệu gần hết và thông báo trong ứng dụng; điều hướng đến Tủ đồ hoặc Quét.

## 4. Quét nguyên liệu – `/scan`

- Chụp ảnh bằng camera hoặc chọn ảnh từ thiết bị.
- Gửi ảnh để AI nhận diện nguyên liệu và ước lượng số lượng khi có thể.
- Cho phép sửa tên, loại, số lượng, đơn vị và hạn sử dụng; có thể bỏ chọn hoặc thêm thủ công.
- Lưu các nguyên liệu đã xác nhận vào Tủ đồ. Nguyên liệu trùng tên và đơn vị được gửi để cộng vào lượng đang có.

## 5. Tủ đồ – `/pantry`

- Xem, tìm kiếm, lọc và quản lý nguyên liệu theo danh mục/trạng thái hạn dùng.
- Thêm, sửa, xóa nguyên liệu; cập nhật số lượng và hạn sử dụng.
- Cảnh báo nguyên liệu sắp hết hạn, đã hết hạn và gần hết.
- Quản lý danh sách cần mua, đánh dấu món đã mua.
- Quản lý dụng cụ bếp.

## 6. Công thức – `/recipes`

- Khám phá công thức tham khảo và xem chi tiết nguyên liệu, cách làm.
- Tạo món bằng AI từ nguyên liệu trong tủ; chọn các nguyên liệu muốn dùng.
- Tìm món bằng câu mô tả tự nhiên, ví dụ món nhanh hoặc món nhẹ bụng.
- Xem trạng thái đủ/thiếu nguyên liệu và lượng còn thiếu; xem lý do AI gợi ý.
- Xem món của người dùng, đánh dấu yêu thích, xóa món.
- Điều chỉnh khẩu phần để tính lại lượng nguyên liệu.
- Thêm nguyên liệu thiếu vào danh sách cần mua; chọn hai món để so sánh thời gian, chi phí và mức sẵn có.
- Gửi phản hồi món ngon/khó nấu/không thích để hỗ trợ gợi ý về sau.
- Ảnh món được hiển thị từ URL ảnh do backend trả về; món chưa có ảnh dùng biểu tượng thay thế.

## 7. Nấu món

- Mở từ chi tiết một công thức đã lưu bằng nút bắt đầu nấu từng bước.
- Xem từng bước, lượng nguyên liệu và thời gian; dùng đồng hồ khi bước nấu có thời lượng.
- Hỏi Bếp Nhỏ trong lúc nấu; chụp ảnh bước nấu để AI nhận xét và gợi ý xử lý.
- Điều chỉnh công thức theo tình huống như thiếu thiết bị hoặc giới hạn thời gian.
- Khi hoàn tất, xác nhận lượng nguyên liệu cần trừ khỏi tủ; sau đó chọn có ghi bữa ăn vào Dinh dưỡng hay không.

## 8. Dinh dưỡng – `/nutrition`

- Xem tổng calo và các chất dinh dưỡng theo ngày.
- Chuyển ngày trước/sau; xem biểu đồ tổng quan 7 ngày.
- Xem mục tiêu calo, lượng đã ăn/còn lại và các chất dinh dưỡng theo từng bữa.
- Thêm bữa ăn thủ công hoặc từ công thức; sửa và xóa nhật ký bữa ăn.
- Phân tích ảnh món ăn để ước lượng khẩu phần và dinh dưỡng, cho phép chỉnh kết quả trước khi lưu.

## 9. Thực đơn – `/meal-plan`

- Tạo thực đơn nhiều ngày theo số bữa, khẩu phần, thời gian và ngân sách.
- Xem món theo từng ngày, calo ước tính, mức nguyên liệu đủ/thiếu.
- Lưu món vào mục Món đã lưu; đổi món trong kế hoạch.
- Tạo kế hoạch sơ chế gồm rửa, cắt, ướp và nấu; đánh dấu từng việc hoàn thành.
- Gộp nguyên liệu cần mua cho thực đơn và thêm vào danh sách cần mua.
- Tạo lại các bữa trong kế hoạch hoặc xóa kế hoạch.

## 10. Hồ sơ – `/profile`

- Xem và cập nhật thông tin cá nhân.
- Cấu hình mục tiêu sức khỏe, vận động, cân nặng, ngân sách và các tùy chọn ăn uống.
- Khai báo dị ứng, thực phẩm không thích, chế độ ăn và ẩm thực yêu thích để cá nhân hóa gợi ý.
- Đăng xuất khỏi tài khoản.

## 11. Chat ẩm thực Bếp Nhỏ

- Nút chat nổi xuất hiện trên các trang chính.
- Hỏi về món ăn, cách nấu, thay thế nguyên liệu và bảo quản thực phẩm.
- Hỗ trợ trả lời theo lịch sử chat trong phiên hiện tại.
