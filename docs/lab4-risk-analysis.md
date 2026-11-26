# Bài 4 - Phân tích rủi ro bảo mật ứng dụng đám mây

## 1. Thông tin sinh viên

- Họ và tên: Phan Nhật Đăng
- MSSV: 2324802010017
- Nhóm: C
- Ngày thực hành: 26/11/2026

## 2. Cấu hình MongoDB Atlas

- Project: cloud-lab
- Cluster: Cluster0
- Database: notes
- Database User: notes_app
- Database Role: readWrite@notes
- Network Access: 0.0.0.0/0

## 3. Phân tích quyết định rủi ro

Cấu hình 0.0.0.0/0 cho phép mọi địa chỉ IPv4
tiếp cận điểm kết nối MongoDB Atlas.

Cấu hình này thuận tiện cho GitHub Codespaces
vì địa chỉ IP có thể thay đổi. Tuy nhiên,
nó làm tăng bề mặt tấn công từ Internet.

Việc mở Network Access không đồng nghĩa
người ngoài được phép đọc dữ liệu.
MongoDB vẫn yêu cầu xác thực và phân quyền.

## 4. Bảng phân tích rủi ro

| Rủi ro | Biện pháp bù trừ | Hạn chế |
|---|---|---|
| Mở IP 0.0.0.0/0 | Xác thực MongoDB và TLS | Database có thể được tiếp cận từ Internet |
| Dò mật khẩu database | Sử dụng mật khẩu mạnh, ngẫu nhiên | Cần luân chuyển mật khẩu |
| Lộ thông tin kết nối | Codespaces Secrets, Gitignore, Push protection | Phải thu hồi secret đã lộ |
| Chiếm quyền database | Chỉ cấp readWrite trên database notes | Database notes vẫn có thể bị ảnh hưởng |
| Nghe lén dữ liệu | TLS của MongoDB Atlas | Không ngăn được việc sử dụng thông tin đăng nhập bị đánh cắp |
| Truy cập ghi chú trái phép | JWT và kiểm tra owner | JWT bị lộ có thể sử dụng đến khi hết hạn |
| Dò mật khẩu API | Rate Limit 20 yêu cầu/15 phút | Bộ đếm lưu trong bộ nhớ một instance |
| Lỗ hổng phần mềm | npm audit, Trivy, Dependabot | Không phát hiện được mọi lỗ hổng |
| Supabase Public Bucket | Kiểm tra owner khi upload qua API | URL tệp vẫn có thể được đọc công khai |

## 5. Kết quả kiểm thử bảo mật

- Không có JWT: HTTP 401.
- JWT hợp lệ: HTTP 200.
- NoSQL Injection thử nghiệm: HTTP 401.
- JWT lifetime: 3600 giây.
- Kiểm thử phân quyền owner: 16/16 PASS.
- Người dùng B truy cập ghi chú A: HTTP 404.
- Rate Limit: 25/25 PASS.
- 20 yêu cầu đầu tiên: HTTP 401.
- Từ yêu cầu thứ 21: HTTP 429.
- npm audit: 0 vulnerabilities.

## 6. Kết quả so sánh Docker image

| Image | Kích thước (MB) | HIGH | CRITICAL |
|---|---:|---:|---:|
| node:22-alpine | 288.81 | 10 | 0 |
| node:22 | 1673.66 | 479 | 20 |

Alpine giảm 82.74% kích thước so với Full.
Image Full lớn gấp khoảng 5.80 lần Alpine.

Alpine có 10 phát hiện HIGH và 0 CRITICAL.
Full có 479 phát hiện HIGH và 20 CRITICAL.

Các số liệu trên là số phát hiện của Trivy
tại thời điểm thực hiện, không phải số CVE
duy nhất và không chứng minh an toàn tuyệt đối.

Cần ưu tiên đánh giá 20 phát hiện CRITICAL
của Full và 10 phát hiện HIGH của Alpine.

## 7. Phương án cải thiện nếu có ngân sách

- Sử dụng máy chủ ứng dụng có IP tĩnh.
- Chỉ cấp quyền Network Access cho IP cần thiết.
- Sử dụng Private Endpoint hoặc VPC Peering
  khi hạ tầng và gói dịch vụ hỗ trợ.
- Quản lý và luân chuyển secret tập trung.
- Sử dụng Redis để chia sẻ Rate Limit.
- Chuyển Supabase bucket sang Private.
- Sử dụng Signed URL có thời hạn sau khi
  kiểm tra quyền sở hữu.
- Cập nhật dependency và base image định kỳ.
- Quét lại bằng Trivy sau mỗi lần cập nhật.

## 8. Phân biệt phạm vi bảo mật

JWT và Rate Limit bảo vệ API Express.
Hai cơ chế này không thay thế kiểm soát
truy cập mạng trực tiếp vào MongoDB Atlas.

TLS, xác thực database và phân quyền
readWrite@notes là các lớp bảo vệ database.

Codespaces Secrets và Push protection
giúp giảm nguy cơ lộ thông tin đăng nhập.

Cần xác nhận việc thu hồi các secret
từng bị hiển thị trong ảnh thực hành.

## 9. Kết luận

Cấu hình 0.0.0.0/0 thuận tiện trong
môi trường học tập nhưng có rủi ro bảo mật.

Các lớp bảo vệ đã triển khai giúp giảm
nguy cơ truy cập trái phép và lộ bí mật.

Tuy nhiên, không thể loại bỏ hoàn toàn
rủi ro chỉ bằng các biện pháp trên.

Đối với production, nên ưu tiên IP tĩnh
hoặc kết nối mạng riêng, giới hạn quyền,
luân chuyển secret và giám sát thường xuyên.
