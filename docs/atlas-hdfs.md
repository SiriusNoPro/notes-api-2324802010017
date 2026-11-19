
# LAB 3 – So sánh MongoDB Atlas và HDFS

## 1. Sơ đồ kiến trúc

```mermaid
flowchart TB
    subgraph ATLAS["MongoDB Atlas - Replica Set"]
      direction LR
      APP["Node.js API"] --> P["PRIMARY"]
      P -->|"Nhân bản dữ liệu"| S1["SECONDARY 1"]
      P -->|"Nhân bản dữ liệu"| S2["SECONDARY 2"]
    end

    subgraph HDFS["HDFS - Hệ thống tệp phân tán"]
      direction TB
      C["HDFS Client"] --> NN["NameNode: Metadata"]
      NN -.-> D1["DataNode 1: Block B"]
      NN -.-> D2["DataNode 2: Block B"]
      NN -.-> D3["DataNode 3: Block B"]
      C --> D1
      D1 --> D2
      D2 --> D3
    end
```

## 2. Điểm giống nhau

- Đều sử dụng nhân bản để tăng khả năng chịu lỗi.
- Có thể duy trì nhiều bản sao dữ liệu trên các nút khác nhau.
- Giảm nguy cơ mất dữ liệu khi một nút gặp sự cố.

## 3. Điểm khác nhau

### MongoDB Atlas

- Hệ quản trị cơ sở dữ liệu NoSQL dạng document.
- Nhân bản dữ liệu giữa các thành viên replica set.
- Primary xử lý ghi; Secondary duy trì bản sao.
- Quản lý dữ liệu thông qua database và collection.

### HDFS

- Hệ thống tệp phân tán.
- Chia tệp thành các block và nhân bản block.
- NameNode quản lý metadata.
- DataNode lưu trữ các block dữ liệu.

## 4. Kết luận

Atlas và HDFS đều sử dụng nhân bản nhằm tăng khả năng
sẵn sàng và chịu lỗi, nhưng đơn vị nhân bản khác nhau:
dữ liệu cơ sở dữ liệu trong Atlas và các block tệp trong HDFS.


## 5. Kết quả thực nghiệm hiệu quả chỉ mục

### 5.1. Môi trường đo

- Database: notes
- Collection: notes
- Tổng số document: 2001
- Dữ liệu mẫu: 2000 document
- Truy vấn: `{ tags: "docker" }`
- Chỉ mục sử dụng: `tags_1`
- Công cụ đo: MongoDB explain("executionStats")

### 5.2. Bảng kết quả

| Phương án | docsExamined | keysExamined | nReturned | ms |
|---|---:|---:|---:|---:|
| Quét toàn bộ | 2001 | 0 | 571 | 1 |
| Dùng chỉ mục | 571 | 571 | 571 | 1 |
| MongoDB tự chọn | 571 | 571 | 571 | 0 |

### 5.3. Phân tích

Tỷ số giảm khối lượng quét:

R = 2001 / 571 = 3,50 lần.

Tỷ lệ giảm:

G = (1 - 571 / 2001) × 100% = 71,46%.

Kết quả cho thấy chỉ mục tags_1 giúp giảm
71,46% số document phải kiểm tra đối với
truy vấn được khảo sát.

MongoDB cũng tự lựa chọn phương án sử dụng
chỉ mục trong lần thực nghiệm này.

Thời gian thực thi chỉ dao động khoảng 0–1 ms,
nên chưa đủ cơ sở kết luận truy vấn nhanh hơn
3,50 lần về thời gian.

### 5.4. Giới hạn

- Dữ liệu thử nghiệm có quy mô nhỏ.
- Truy vấn được khảo sát chưa có sort và limit
  như endpoint GET /notes.
- Thời gian đo chịu ảnh hưởng của cache và tải hệ thống.
- Chưa thực hiện benchmark trên 2 triệu document.

## 6. Quan sát nhân bản MongoDB Atlas

Cluster0 sử dụng MongoDB 8.0.37, gói Free,
triển khai trên AWS Singapore.

Quan sát trực tiếp tại trang Atlas Overview:

- shard-00-00: Secondary
- shard-00-01: Secondary
- shard-00-02: Primary

Ba thành viên tạo thành một replica set,
cung cấp cơ chế nhân bản và hỗ trợ khả năng
chịu lỗi của hệ thống.

Lưu ý: Vai trò Primary có thể thay đổi sau
khi replica set tổ chức bầu chọn lại.
