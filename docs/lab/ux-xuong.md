# UX Xưởng dụng cụ và cách trình bày phòng lab

Ngày: 2026-12-04. Việc: nghiên cứu UI/UX cho Xưởng dụng cụ (mọi dụng cụ phòng lab mang ra ngoài cho người dùng tự chơi) và cách trình bày phòng lab cho người mới.

Luật áp dụng: không quiz (không câu hỏi – chọn đáp án) ở Xưởng; một lịch sử duy nhất; nguồn sách chỉ in ở bài, Xưởng chỉ link tới bài; mọi số trên màn lấy từ bài, không tự đặt.

Nguồn nghiên cứu đánh số [1]–[8], danh sách ở cuối. Đây là tài liệu thiết kế, không chứa số liệu ngọc học mới. Số ngọc học nhắc tới đều đã có trong bài `kiem-dinh-*` của site.

---

## 1. Rút ra từ nghiên cứu

| Bài học | Nguồn | Áp vào Xưởng |
|---|---|---|
| Hướng dẫn nằm trong thiết kế (affordance, ràng buộc, phản hồi, gợi ý), không nằm trong chữ hướng dẫn. Người học thấy mình tự khám phá mà vẫn đi đúng đường. | [1] | Núm chỉ cho chỉnh những gì dụng cụ thật chỉnh được. Không có bước "1, 2, 3" bắt buộc. |
| Người học chạm vào vật trong vùng chơi trước, rồi mới nhìn bảng điều khiển. Kéo-thả trực tiếp tự nhiên nhất; bảng chọn chế độ gây rối. | [2] | Đá và dụng cụ kéo/xoay được ngay trong vùng nhìn. Núm phụ đặt sát vùng nhìn. |
| Mở trang ở trạng thái đứng yên, không tự chạy hoạt cảnh: hoạt cảnh tự chạy khiến người xem đứng nhìn thụ động. Một gợi ý tĩnh, ngắn có thể chỉ vào vật cầm được. | [2] | Mặc định: đá đã đặt, dụng cụ tắt, một dòng gợi ý cạnh vật cầm được. |
| Thanh trượt có phản hồi tức thì khuyến khích thử; khi cần số chính xác người học thích gõ số. | [2] | Núm xoay/thanh trượt là chính; nơi cần số (cân) dùng nút "Ghi" và ô số đọc được. |
| Màu là tín hiệu mạnh hơn nhãn chữ; người học bối rối thì đọc nghĩa từ mọi chi tiết hình, kể cả chi tiết vô tình. Không vẽ gì không mang nghĩa. | [2] | Một quy ước màu cho cả Xưởng (mục 6). Không trang trí vùng nhìn. |
| Trợ giúp tốt: ngắn, giọng nói chuyện, đặt cạnh vật liên quan, hiện khi người dùng hỏi. Trợ giúp thường trực khiến người học làm theo thay vì khám phá. | [2] | "Điều nên thử" gập lại mặc định, mở khi bấm. Sơ đồ nguyên lý là hình, không là đoạn văn. |
| Vật quen thuộc mời tương tác đầu tiên; hình hơi hoạt hoạ, không đúng tỷ lệ vẫn được hiểu nếu làm nổi ý chính. Phải phản hồi có nghĩa ở giá trị cực. | [2] | Dụng cụ vẽ giống thật vừa đủ nhận ra. Xoay quá giới hạn thì dụng cụ dừng và nói vì sao. |
| Nhiều biểu diễn cùng lúc có ba vai: bổ sung nhau, ràng buộc cách hiểu của nhau, giúp dựng hiểu biết sâu hơn. Người học phải được giúp nối các biểu diễn. | [3] | Vùng nhìn (thấy gì) + sơ đồ tia (vì sao) đổi cùng lúc với một núm; tô cùng một phần tử ở cả hai. |
| Mô phỏng kính phân cực kinh điển: đá dị hướng giữa hai tấm lọc bắt chéo sáng tối theo chu kỳ khi xoay bàn, đá đẳng hướng tối suốt vòng; giữ đá đứng yên và xoay tấm lọc giúp thấy lưỡng chiết yếu. | [4] | Bố cục kính phân cực: vòng xoay bàn đá ở giữa, đồng hồ góc, đồ thị sáng/tối theo góc. Khớp bài `kiem-dinh-3`. |
| PhET làm truy cập bằng HTML gốc + WAI-ARIA, DOM song song cho mọi phần tử đồ hoạ, mô tả tương tác, phóng to/kéo màn. | [5], [6] | Mọi núm là `input`/`button` thật; vùng nhìn có câu mô tả cập nhật qua `aria-live`. |
| Mục tiêu chạm tối thiểu 24×24 px (AA); 44×44 px là mức AAA. Hoạt cảnh do tương tác phải tắt được. | [7], [8] | Núm ≥ 44 px như site đang làm. Tôn trọng `prefers-reduced-motion`. |

Không dùng: điểm số, sao, đồng hồ đếm ngược, câu hỏi chọn đáp án. PhET [1] coi cảm giác chủ động là mục tiêu ngang với nội dung; Xưởng giữ cảm giác đó bằng cách không chấm điểm.

---

## 2. Kiến trúc thông tin

### 2.1. Ba nơi, một vòng

```
           đọc nguyên lý                    tự tay thử
  ┌──────────────────────┐   ┌───────────────────────────────┐
  │ Bài kiem-dinh-N      │──▶│ Xưởng / một dụng cụ           │
  │ (có nguồn sách)      │◀──│ (không nguồn, link về bài)    │
  └──────────────────────┘   └───────────────────────────────┘
            ▲                          │  ▲
            │ "Đọc bài"                │  │ "Thử riêng dụng cụ này"
            │                          ▼  │
  ┌──────────────────────────────────────────────────────────┐
  │ Ca kiểm định (bàn thẩm định 3D): dùng mọi dụng cụ cùng lúc│
  └──────────────────────────────────────────────────────────┘
                    tất cả ghi vào ▼
              ┌──────────────────────────┐
              │ Sổ (một lịch sử duy nhất)│
              └──────────────────────────┘
```

Xưởng là nơi học một dụng cụ. Ca kiểm định là nơi dùng nhiều dụng cụ để ra kết luận. Bài là nơi có nguồn.

### 2.2. URL

| URL | Nội dung |
|---|---|
| `/phong-kiem-dinh/` | Trang vào phòng lab, có hai lối lớn: "Xưởng dụng cụ" và "Ca kiểm định", cộng "Sổ". |
| `/phong-kiem-dinh/xuong/` | Mục Xưởng: mọi dụng cụ xếp theo trình tự kiểm định. |
| `/phong-kiem-dinh/xuong/<ma>/` | Một dụng cụ. `?da=<slug>` mở sẵn đá; `?so=<slug>` mở sẵn đá thứ hai để so sánh. |
| `/phong-kiem-dinh/so/` | Sổ: một lịch sử cho mọi thứ đã làm (thay Sổ mẫu; URL cũ `/so-mau/` chuyển hướng qua `[...cu].astro`). |

`<ma>` dùng tiếng Việt không dấu, trùng mã dụng cụ trên bàn nếu đã có: `kinh-lup`, `khuc-xa-ke`, `phan-cuc`, `luong-sac`, `chat-long`, `can-thuy-tinh`, `uv`, `quang-pho`, `chelsea`, `hien-vi`.

### 2.3. Danh sách dụng cụ theo trình tự bài

Thứ tự theo `BUOC` trong `src/game/kiem-dinh.ts` (bước 1–7 của loạt bài Kiểm định).

| Bước | Dụng cụ | Bài | Trên bàn 3D hiện nay |
|---|---|---|---|
| 1 | Kính lúp | `kiem-dinh-1-kinh-lup-va-quan-sat` | có |
| 2 | Khúc xạ kế | `kiem-dinh-2-chiet-suat-khuc-xa-ke` | có |
| 3 | Kính phân cực | `kiem-dinh-3-kinh-phan-cuc-va-luong-sac` | có |
| 3 | Kính lưỡng sắc | như trên | có |
| 4 | Chất lỏng nặng | `kiem-dinh-4-ty-trong` | có |
| 4 | Cân thuỷ tĩnh | như trên | chưa (V16 C2 → chuyển thành dụng cụ) |
| 5 | Đèn UV (sóng dài, sóng ngắn) | `kiem-dinh-5-quang-pho-va-uv` | có |
| 5 | Kính quang phổ | như trên | chưa (V16 C1 → chuyển thành dụng cụ) |
| 5 | Kính lọc Chelsea | như trên | chưa |
| 6 | Kính hiển vi (bao thể) | `kiem-dinh-6-bao-the` | phần bao thể trong kính lúp |

Dụng cụ chỉ lên Xưởng khi bài tương ứng có đủ dữ liệu cho ít nhất 3 đá mẫu. Chưa đủ thì thẻ hiện "Sắp có", không link.

### 2.4. Liên kết hai chiều

| Từ | Tới | Dạng |
|---|---|---|
| Bài `kiem-dinh-N` | Xưởng/dụng cụ | Khối nổi cạnh mục "Cách làm": hình thu nhỏ vùng nhìn + "Thử kính phân cực". Đặt bằng thẻ Markdoc mới (vd. `{% thuDungCu ma="phan-cuc" da="spinel" %}`) để designer chèn qua Keystatic. |
| Trang đá `/da/<slug>/` | Xưởng/dụng cụ `?da=<slug>` | Trong bảng "Nhận biết & kiểm định": mỗi hàng có dụng cụ tương ứng thêm nút nhỏ "Thử". Chỉ hiện khi đá có dữ liệu cho dụng cụ đó. |
| Xưởng/dụng cụ | Bài | Một dòng dưới tiêu đề: "Nguyên lý và cách đo: [bài kiem-dinh-N]". Không in nguồn sách. |
| Xưởng/dụng cụ | Trang đá đang đặt | Tên đá trong thanh chọn đá là link tới `/da/<slug>/`. |
| Xưởng/dụng cụ | Ca kiểm định | Cuối trang: "Dùng cùng các dụng cụ khác trong một ca". |
| Ca kiểm định (khi cầm một dụng cụ) | Xưởng/dụng cụ | Link nhỏ trong bảng điều khiển dụng cụ: "Thử riêng", mở tab mới với đúng đá đang soi nếu ca đã kết thúc; trong ca chưa kết thì mở với đá khác cùng nhóm để khỏi lộ đáp án. |
| Màn kết của ca | Xưởng | Với phép đo người chơi bỏ qua hoặc đo sai, link "Luyện [dụng cụ]". Đây là đường quay lại học, không phải ôn bắt buộc. |

---

## 3. Trang mục Xưởng `/phong-kiem-dinh/xuong/`

Mục đích: người mới nhìn một lần thấy cả bộ dụng cụ, biết cái nào đo gì, thứ tự dùng.

Bố cục: dải ngang "bàn làm việc" với các dụng cụ vẽ bằng SVG cùng nét, xếp trái sang phải theo bước. Dưới mỗi dụng cụ: tên + một câu "cho biết gì". Không mô tả dài.

```
Desktop (≥ 52rem)
┌──────────────────────────────────────────────────────────────────────┐
│ Phòng kiểm định › Xưởng dụng cụ                                       │
│ Xưởng dụng cụ                                                        │
│ Từng dụng cụ trong phòng lab, thử với đá mẫu. Đọc kèm loạt bài       │
│ Kiểm định đá quý.                                                    │
├──────────────────────────────────────────────────────────────────────┤
│  Nhìn       │ Ánh sáng đi qua đá              │ Nặng nhẹ   │ Màu      │
│  ┌────┐     │ ┌────┐  ┌────┐  ┌────┐          │ ┌────┐     │ ┌────┐   │
│  │ ◎  │     │ │ ▭  │  │ ◐  │  │ ◑◑ │          │ │ ⚖  │ ... │ │ ▤  │.. │
│  └────┘     │ └────┘  └────┘  └────┘          │ └────┘     │ └────┘   │
│  Kính lúp   │ Khúc xạ  Kính    Kính           │ Cân thuỷ   │ Kính     │
│  Bề mặt,    │ kế       phân    lưỡng sắc      │ tĩnh       │ quang    │
│  bao thể    │ Chiết    cực     Hai màu theo   │ Tỷ trọng   │ phổ      │
│             │ suất     Đẳng/dị hai hướng      │            │ Vạch hấp │
│             │          hướng                  │            │ thụ      │
├──────────────────────────────────────────────────────────────────────┤
│ Thử theo đá:  [ Chọn một đá ▾ ]  → làm sáng dụng cụ có dữ liệu cho đá │
├──────────────────────────────────────────────────────────────────────┤
│ Gần đây (từ Sổ): Kính phân cực · spinel — 2 phút trước     Mở Sổ     │
└──────────────────────────────────────────────────────────────────────┘
```

- Nhóm theo "đo cái gì" (Nhìn / Ánh sáng đi qua đá / Nặng nhẹ / Màu và phát quang) thay vì theo số bước, vì người mới hiểu câu hỏi trước tên dụng cụ. Số bước hiện nhỏ ở góc thẻ để khớp loạt bài.
- Ô "Thử theo đá": chọn một đá thì các dụng cụ không có dữ liệu cho đá đó mờ đi, có chú "bài chưa có số đo". Đây là cách trung thực nói "chưa có nguồn" thay vì vẽ bừa.
- Dòng "Gần đây" đọc từ Sổ chung, không có lịch sử riêng của Xưởng.
- Trên 375px: thẻ thành danh sách một cột, mỗi hàng: icon 48px bên trái, tên + câu ngắn bên phải. Tiêu đề nhóm là `h2` nhỏ (không IN HOA).

Thẻ dùng hệ hiện có: nền `--nhan`, viền 1px `--ke`, bo 4px; rê chuột đổi nền, không gạch chân.

---

## 4. Trang một dụng cụ

### 4.1. Năm vùng

| Vùng | Vai trò | Ghi chú |
|---|---|---|
| A. Vùng nhìn | Cái mắt thấy qua thị kính hay trên bàn | Lớn nhất. Nền tối như sân khấu xem trước của Kho để màu đá nổi. Cầm/kéo/xoay trực tiếp được. |
| B. Núm chỉnh | Chỉ những gì dụng cụ thật chỉnh được | Đặt sát vùng A (dưới trên di động, phải trên desktop). Mỗi núm là `input range` hay nút thật. |
| C. Sơ đồ nguyên lý | Vì sao thấy như vậy | Nhỏ, mặt cắt 2D, đổi cùng lúc với núm. Mặc định mở trên desktop, gập trên di động. |
| D. Chọn đá mẫu | Đổi đá, bật "So với…" | Hàng chip có icon `GemSprite` + tên. Chỉ đá có dữ liệu trong bài cho dụng cụ này. |
| E. Điều nên thử | 3–5 gợi ý mở, không chấm | Gập mặc định. Mỗi gợi ý có nút "Đặt sẵn" đưa núm/đá về đúng trạng thái. |

Thêm hai dòng cố định: trên đầu "Nguyên lý và cách đo: [bài]"; dưới vùng A một dòng "Sổ tay" ghi số đọc (giống sổ ở bàn 3D, cùng chữ).

### 4.2. Desktop (≥ 64rem)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ Xưởng › Kính phân cực                                                    │
│ Kính phân cực                         Nguyên lý và cách đo: Kiểm định 3  │
├───────────────────────────────────────────────┬──────────────────────────┤
│ A. VÙNG NHÌN (nền tối)                        │ B. NÚM                   │
│                                               │ Tấm lọc trên   ◯──●── 90°│
│              ╭───────────╮                    │ Xoay bàn đá    ◯─●─── 45°│
│            ╱   ╭─────╮   ╲   ← kéo vòng để    │  [◀ 5°] [5° ▶]           │
│           │    │ đá  │    │    xoay bàn       │ ☐ Kính hội tụ (hình      │
│            ╲   ╰─────╯   ╱                    │   giao thoa)             │
│              ╰───────────╯                    ├──────────────────────────┤
│   Độ sáng theo góc xoay                       │ C. VÌ SAO                │
│   sáng ▕ ▁▃▇▃▁▁▃▇▃▁▁▃▇▃▁▁▃▇▃▁                 │  ↑ ánh sáng              │
│   tối  ▕─────────────────────── 0°…360°       │  ═══ tấm lọc dưới  ↕     │
│          ▲ vị trí hiện tại                    │   ◇  đá                  │
│                                               │  ═══ tấm lọc trên  ↔     │
│ Sổ tay: Sáng tối 4 lần mỗi vòng.              │  mắt: [tối / sáng]       │
├───────────────────────────────────────────────┴──────────────────────────┤
│ D. ĐÁ MẪU  (◆ spinel) (◆ hồng ngọc) (◆ garnet) (◆ thạch anh) [+ So với…]│
├──────────────────────────────────────────────────────────────────────────┤
│ E. ▸ Điều nên thử                                                        │
│    · Xoay hết một vòng với spinel, rồi với hồng ngọc.      [Đặt sẵn]     │
│    · Thử một đá đẳng hướng bị căng: xoay nhanh tấm lọc trên 90°. [Đặt sẵn]│
│    · Tháo tấm lọc trên ra. Còn thấy khác biệt không?       [Đặt sẵn]     │
├──────────────────────────────────────────────────────────────────────────┤
│ Dùng cùng các dụng cụ khác trong một ca →  Ca kiểm định                  │
└──────────────────────────────────────────────────────────────────────────┘
```

(Mũi tên trong phác thảo chỉ để chỉ chỗ; trên trang không đặt "→" sau link.)

Chữ trong "Điều nên thử" và "Sổ tay" lấy từ bài `kiem-dinh-3` (bảng "Đọc kết quả" và mục "Bẫy lớn nhất: căng nội tại"). Đồ thị sáng/tối theo góc thể hiện đúng hành vi bài và [4] mô tả: dị hướng sáng tối bốn lần mỗi vòng, đẳng hướng giữ tối.

### 4.3. Di động 375px

```
┌───────────────────────────────┐
│ ‹ Xưởng   Kính phân cực       │
│ Đọc: Kiểm định 3              │
├───────────────────────────────┤
│ A. VÙNG NHÌN (vuông, 343px)   │
│        ╭─────────╮            │
│       │  ╭───╮  │            │
│       │  ╰───╯  │            │
│        ╰─────────╯            │
│ sáng ▁▃▇▃▁▁▃▇▃▁▁▃▇▃▁ tối      │
│ Sổ tay: Sáng tối 4 lần/vòng   │
├───────────────────────────────┤
│ B. Xoay bàn đá        45°     │
│ ◯────────●──────────          │
│ Tấm lọc trên          90°     │
│ ◯──────────────●────          │
├───────────────────────────────┤
│ ◆spinel ◆hồng ngọc ◆garnet ›  │  ← chip cuộn ngang
├───────────────────────────────┤
│ ▸ Vì sao (sơ đồ)              │
│ ▸ Điều nên thử                │
└───────────────────────────────┘
```

- Vùng nhìn vuông, rộng hết khung trừ lề 16px. Núm ngay dưới để ngón cái với tới khi vùng nhìn vẫn trong màn.
- Kéo trong vùng nhìn chỉ xoay đá/dụng cụ, không cuộn trang: dùng `touch-action: none` riêng vùng đó, phần còn lại cuộn bình thường. Có thanh trượt tương đương cho người không kéo được.
- Sơ đồ và "Điều nên thử" gập (`<details>`), mở ra không đẩy vùng nhìn khỏi màn khi đang dùng: mở thì cuộn tới nó.
- Chế độ "So với…" trên 375px chuyển thành hai vùng nhìn chồng dọc, mỗi vùng cao 240px, núm chung ở dưới (mục 5.2).

### 4.4. Mặc định khi mở trang

- Đá mẫu đầu tiên: đá phổ biến, có dữ liệu chắc trong bài (vd. thạch anh cho khúc xạ kế vì bài có ví dụ 1,553 − 1,544 = 0,009).
- Dụng cụ ở trạng thái "chưa làm gì": kính phân cực đã bắt chéo nhưng bàn đứng yên; khúc xạ kế chưa có chất lỏng tiếp xúc; cân chưa đặt đá. Một gợi ý tĩnh cạnh vật cầm được: "Kéo vòng để xoay bàn đá" [2].
- Không tự chạy hoạt cảnh nào khi tải.

---

## 5. Hiện hiện tượng

### 5.1. Sơ đồ tia sáng (vùng C)

Nguyên tắc chung:
- Mặt cắt 2D, nét mảnh, tối đa 3 tia. Tia vẽ bằng nét liền + đầu mũi tên; tia bị chặn kết thúc bằng gạch ngang, không chỉ đổi màu.
- Đổi cùng lúc với núm (một nguồn trạng thái cho A và C). Khi rê/chạm vào một phần trong C, phần tương ứng trong A sáng viền và ngược lại: đây là cách nối hai biểu diễn mà [3] nói người học cần được giúp.
- Không có số nào trong sơ đồ ngoài số đã có trong bài.

Phác thảo theo dụng cụ:

```
Khúc xạ kế (bài Kiểm định 2)          Kính phân cực (bài Kiểm định 3)
   đá  ┌──────┐                         ↑ mắt
 ──────┴──────┴────── chất lỏng          ═══ tấm lọc trên (↔)
  ╲  bán cầu thuỷ tinh  ╱                 ◇  đá: tách 2 tia / giữ 1 tia
   ╲   tia vượt góc tới ╱                 ═══ tấm lọc dưới (↕)
    ╲  hạn → phản xạ   ╱                  ↑ đèn
     ╲_______________╱
          ↓ thang đọc: vạch bóng ở đây

Cân thuỷ tĩnh (bài Kiểm định 4)        Kính quang phổ (bài Kiểm định 5)
 cân A (trong không khí)               đèn ↘ 45°        ↗ 45° kính
 cân W (trong nước)                          ╲  ◇ đá  ╱
 SG = A ÷ (A − W)  (công thức trong bài)   ánh sáng đi quãng dài trong đá
 hình: mũi tên lực đẩy ↑ bằng nước         dải: 400 ───────── 700 nm
       bị chiếm chỗ                         ▮ vạch tối chỉ ở số bài ghi
```

### 5.2. So sánh hai đá cạnh nhau ("So với…")

Lý do: phần lớn kiểm định là tách hai đá dễ nhầm (`deNham` của mỗi đá). Đặt cạnh nhau với cùng núm thì khác biệt tự lộ ra, không cần câu hỏi.

- Bật bằng nút "So với…" ở vùng D. Đề xuất sẵn đá trong `deNham` của đá đang đặt (vd. spinel đỏ ↔ hồng ngọc, đúng cặp bài `kiem-dinh-3` nêu).
- Hai vùng nhìn cạnh nhau (desktop) hoặc chồng dọc (375px), **một bộ núm chung**: xoay bàn là xoay cả hai. Mỗi vùng có nhãn tên đá + dải màu `--gem` riêng (giống bảng so sánh của site: mỗi cột một dải màu đá).
- Đồ thị/thang đọc của hai đá vẽ chồng trên cùng trục, phân biệt bằng nét (liền/đứt) và nhãn, không chỉ bằng màu.
- Sổ tay hiện hai dòng song song.
- Link nhỏ "Bảng so sánh đầy đủ" tới `/so-sanh/?da=a,b` nếu trang so sánh nhận tham số đó (cần kiểm).

```
┌──────────── spinel ─────────┬────────── hồng ngọc ─────────┐
│  (vùng nhìn, viền đỏ nhạt)  │  (vùng nhìn, viền đỏ đậm)    │
│  tối suốt vòng              │  sáng tối 4 lần/vòng         │
├─────────────────────────────┴──────────────────────────────┤
│ sáng ▕ ─ ─ ─ ─ ─ ─ ─ ─ (spinel, nét đứt)                    │
│      ▕ ▁▃▇▃▁▁▃▇▃▁▁▃▇▃▁▁▃▇▃▁ (hồng ngọc, nét liền)           │
│ Xoay bàn đá  ◯──────●─────────  (núm chung)                 │
└─────────────────────────────────────────────────────────────┘
```

### 5.3. Từng dụng cụ: vùng nhìn, núm, điều nên thử

Mọi "điều nên thử" là câu mở ("Thử…", "So…", "Điều gì xảy ra khi…"), không có đáp án để chọn và không chấm. Chữ cụ thể phải trích ý từ bài; chỗ bài chưa có ghi "cần nguồn" và không làm.

| Dụng cụ | Vùng nhìn | Núm | Điều nên thử (nguồn ý: bài) |
|---|---|---|---|
| Kính lúp | Thị kính tròn, đá phóng to | Lấy nét, xoay đá, đèn trường sáng/tối | Đổi đèn trường sáng ↔ tối với cùng bao thể (KĐ 1, 6) |
| Khúc xạ kế | Thang đọc với vạch bóng | Đèn natri / trắng, xoay đá 0–135°, tấm phân cực | Đọc với đèn trắng rồi đèn natri; xoay 4 vị trí và xem vạch đứng yên hay chạy (KĐ 2) |
| Kính phân cực | Như 4.2 | Xoay bàn, xoay tấm lọc trên, kính hội tụ | Như 4.2 (KĐ 3) |
| Kính lưỡng sắc | Hai ô màu cạnh nhau | Xoay đá/kính | So một đá đẳng hướng với một đá có đa sắc mạnh (KĐ 3) |
| Chất lỏng nặng | Cốc nhìn ngang, đá nổi/lơ lửng/chìm | Chọn chất lỏng theo bảng bài | Thả cùng đá vào hai chất lỏng (KĐ 4) |
| Cân thuỷ tĩnh | Cân + giỏ + cốc | Ghi A, nhúng, Ghi W, gạt bọt | Ghi W khi còn bọt rồi so (KĐ 4 mục Lỗi hay gặp) |
| Đèn UV | Hộp tối, đá phát quang hay không | Sóng dài / sóng ngắn | Cùng đá dưới hai bước sóng (KĐ 5) |
| Kính quang phổ | Dải 400–700 nm, vạch tối | Góc đèn, khe | Chỉnh góc tới khi phổ sáng nhất (KĐ 5, 45°) |
| Kính lọc Chelsea | Đá nhìn qua kính lọc | Bật/tắt kính lọc | Cần nguồn cho từng đá trước khi làm |
| Kính hiển vi | Trường nhìn sâu, lấy nét theo lớp | Lấy nét, độ phóng, kiểu chiếu sáng | So bao thể đá tự nhiên và tổng hợp (KĐ 6, KĐ 7) |

Đá mẫu và số đo trên mỗi dụng cụ lấy từ cùng dữ liệu bàn 3D đã đọc từ bài (`src/game/kiem-dinh.ts`, `bang-kiem-dinh.ts`, chỉ đọc). Xưởng không có bảng số riêng.

---

## 6. Hệ hình và màu

- Theo hệ thiết kế ở `CLAUDE.md`: Literata cho tiêu đề, Be Vietnam Pro cho thân, không đậm 700, không IN HOA, link không gạch chân.
- Vùng nhìn: nền `#2b3a46` (như lưới tệp Kho) để màu đá và vùng sáng/tối đọc rõ. Viền vùng nhìn dùng `--gem` của đá đang đặt.
- Quy ước màu cố định cho cả Xưởng (vì màu là tín hiệu mạnh [2]):
  - tia sáng: trắng ngà; tia bị chặn: xám + gạch ngang cuối tia;
  - phần người dùng đang kéo: viền vàng `--vang` (chỉ trên nền tối, đúng luật site);
  - số đọc chính: chữ trắng, chữ số `tabular-nums`.
- Dụng cụ vẽ SVG cùng một nét với `GemSprite`, đủ giống thật để nhận ra [2], không chép ảnh dụng cụ thương mại.

---

## 7. Bàn phím, đọc màn hình, giảm chuyển động

### 7.1. Bàn phím

- Thứ tự Tab: chọn đá → vùng nhìn → núm → sơ đồ → điều nên thử.
- Vùng nhìn là một phần tử nhận focus (`role="application"` chỉ khi thật cần; ưu tiên `role="group"` với các `input range` ẩn hình nhưng thật):
  - ←/→: xoay chính (bàn đá, núm khe); Shift + mũi tên: bước lớn.
  - ↑/↓: núm phụ (tấm lọc trên, góc đèn, lấy nét).
  - Home/End: về 0° / 360°. Enter: ghi số (cân, quang phổ).
  - Giống phím của bàn 3D (V16 C4) để chuyển qua lại không phải học lại [2: công cụ nhất quán giữa các mô phỏng].
- Esc: thả thao tác kéo đang dở (như bàn 3D V14).
- Focus thấy rõ: viền 2px `--lien-ket` trên nền sáng, `--vang` trên nền tối.

### 7.2. Đọc màn hình

- Mỗi núm có nhãn chữ và giá trị đọc được ("Xoay bàn đá, 45 độ").
- Một câu mô tả vùng nhìn, `aria-live="polite"`, chỉ cập nhật khi trạng thái đổi bậc, không mỗi độ: "Đá tối" → "Đá sáng lên". Theo hướng mô tả tương tác của PhET [5], [6].
- Sổ tay là danh sách thật (`<ol>`), đọc được.
- Đồ thị sáng/tối có bản chữ: "Sáng ở 45°, 135°, 225°, 315°" chỉ khi bài nêu chu kỳ đó; với mô phỏng góc cụ thể, mức tham chiếu là [4].

### 7.3. Giảm chuyển động

- Với `prefers-reduced-motion: reduce` [8]: không quay tự động, không lướt máy quay, không hiệu ứng loé; đổi trạng thái tức thì (cắt, không chuyển mượt). Vẫn giữ được mọi thông tin: sáng/tối, vạch, số đọc.
- Không có gì nhấp nháy quá 3 lần mỗi giây [8]. Hiện tượng "sáng tối bốn lần mỗi vòng" chỉ xảy ra khi người dùng xoay, không tự lặp.
- Công tắc "Giảm chuyển động" trên trang để người không đặt ở hệ điều hành vẫn bật được; lưu cùng khoá cài đặt chung của phòng lab.

### 7.4. Kích thước chạm

- Núm, chip, nút ≥ 44×44 px [7] (site đang dùng 44px).
- Thanh trượt: rãnh dài tối thiểu 200px trên 375px để chỉnh được tới bậc 5°.

### 7.5. Bản không 3D

Mỗi dụng cụ phải chạy được bằng 2D (SVG/canvas) trước; 3D là lớp thêm khi máy đủ mạnh, như bàn thẩm định đã có `?canh=2d`. Trên di động yếu, Xưởng vẫn đủ ý.

---

## 8. Một lịch sử duy nhất ("Sổ")

Yêu cầu: một danh sách cho mọi trò và ca đã làm, không tách theo chế độ.

- Một dòng thời gian, mới nhất trên cùng, gom theo ngày. Không tab, không trang con theo chế độ.
- Mỗi dòng: loại (nhãn chữ nhỏ: Ca kiểm định / Xưởng / tên trò), đá, kết quả ngắn, thời điểm, nút hành động:
  - ca kiểm định: "Làm lại đúng ca" (`?ca=<mã>&da=<slug>`), "Ca mới cùng đá";
  - Xưởng: "Mở lại" (`/xuong/<ma>/?da=<slug>&so=<slug>`), trạng thái núm không cần lưu.
- Xưởng chỉ ghi khi người dùng thật sự thao tác (đổi núm hoặc ghi số), gộp nhiều lần thử cùng dụng cụ cùng đá trong 30 phút thành một dòng, để sổ không bị ngập.
- Lọc là ô tìm theo tên đá + một bộ lọc "Kết quả" như hiện có; không có bộ lọc chế độ để khỏi thành nhiều sổ.
- Phần đầu Sổ giữ "Đã thẩm định N/… loại đá" và lưới đá (đang có ở Sổ mẫu), vì đó là tóm tắt của cùng lịch sử.

```
┌──────────────────────────────────────────────────────────────┐
│ Sổ                                                           │
│ Đã thẩm định 12/40 loại đá.   [ Tìm đá…        ]  Kết quả [▾] │
├──────────────────────────────────────────────────────────────┤
│ Hôm nay                                                      │
│  Ca kiểm định · spinel · Đúng · 14:02   [Làm lại đúng ca]    │
│  Xưởng · Kính phân cực · spinel / hồng ngọc · 13:50 [Mở lại] │
│  Xưởng · Khúc xạ kế · thạch anh · 13:41             [Mở lại] │
│ Hôm qua                                                      │
│  Ca kiểm định · peridot · Trả mẫu · 21:10 [Làm lại đúng ca]  │
└──────────────────────────────────────────────────────────────┘
```

(Dấu "·" trong phác thảo chỉ để tách cột; trên trang dùng cột/khoảng trắng, không dùng chuỗi "A · B · C".)

Kỹ thuật (cho agent làm `luu.ts`, ngoài phạm vi file này): một mảng sự kiện `{loai, da, so?, ketQua?, ma?, luc}` thay cho nhiều khoá theo chế độ; đọc dữ liệu cũ một lần rồi gộp vào.

---

## 9. Trang vào phòng lab `/phong-kiem-dinh/`

Người mới cần hiểu ngay: có dụng cụ để thử, có ca để làm, có bài để đọc.

```
┌──────────────────────────────────────────────────────────────┐
│ Phòng kiểm định                                              │
│ Phòng lab ảo. Thử từng dụng cụ, rồi kiểm định một viên đá.    │
├────────────────────────────┬─────────────────────────────────┤
│ [hình dải dụng cụ SVG]     │ [hình bàn thẩm định]            │
│ Xưởng dụng cụ              │ Ca kiểm định                    │
│ 10 dụng cụ, thử với đá mẫu │ Khách đưa đá và nói tên. Đo rồi │
│                            │ kết luận.                       │
│ [Vào Xưởng]                │ [Chơi ca tập]                   │
├────────────────────────────┴─────────────────────────────────┤
│ Đọc trước: loạt bài Kiểm định đá quý (7 bài)  · Sổ           │
└──────────────────────────────────────────────────────────────┘
```

- Hai lối lớn ngang hàng. Người chưa chơi ca tập lần nào: nút chính vẫn là "Chơi ca tập", Xưởng là lối thứ hai.
- Các trò hỏi–đáp hiện có không được thêm mới (luật chủ dự án); quyết định giữ hay bỏ chúng thuộc agent khác.

---

## 10. Việc còn treo

- Kính lọc Chelsea: cần nguồn hành vi từng đá trước khi làm (bài KĐ 5 có mô tả chung, chưa đủ bảng theo đá).
- Kính hiển vi tách khỏi kính lúp hay gộp: phụ thuộc dữ liệu bao thể theo lớp sâu trong `src/3d/da/lop-bao-the.ts` (đợt 3D đang giữ).
- `/so-sanh/` có nhận tham số hai đá không: cần kiểm trước khi đặt link ở 5.2.
- Thẻ Markdoc `thuDungCu` (2.4): phải thêm cả `keystatic.config.ts` (khoiChen) và `markdoc.config.mjs` cùng tên thẻ.
- Đổi Sổ mẫu thành Sổ chung: cần agent sửa `src/game/luu.ts` và chuyển hướng URL cũ.

---

## Nguồn

1. Podolefsky, N. S., Moore, E. B., Perkins, K. K. (2013, sửa 2014). *Implicit scaffolding in interactive simulations: Design strategies to support multiple educational goals.* arXiv:1306.6544. https://arxiv.org/abs/1306.6544
2. Adams, W. K. và cộng sự (2008). *A Study of Educational Simulations Part II – Interface Design.* Journal of Interactive Learning Research. Bản trên PhET: https://phet.colorado.edu/publications/archive/PhET%20Interview%20Paper%20Part%20II.htm
3. Ainsworth, S. (2006). *DeFT: A conceptual framework for considering learning with multiple representations.* Learning and Instruction. https://nottingham-repository.worktribe.com/output/23577631/deft-a-conceptual-framework-for-considering-learning-with-multiple-representations
4. Molecular Expressions Microscopy Primer (Florida State University / NHMFL), các bài mô phỏng ánh sáng phân cực: xoay tinh thể giữa hai tấm lọc bắt chéo, xoay tấm lọc. https://micro.magnet.fsu.edu/primer/virtual/polarizing/index.html ; https://micro.magnet.fsu.edu/primer/java/polarizedlight/polarizerrotation/
5. PhET Interactive Simulations, *Accessibility – Research and Design.* https://phet.colorado.edu/en/accessibility/research
6. Purdue Online Teaching Hub, *PhET* (danh sách tính năng truy cập: bàn phím, mô tả tương tác, phóng to/kéo, đọc to). https://onlineteachinghub.education.purdue.edu/phet/
7. W3C, WCAG 2.2: 2.5.8 Target Size (Minimum) 24×24 px, 2.5.5 Target Size (Enhanced) 44×44 px. https://www.w3.org/TR/WCAG22/
8. W3C, WCAG 2.2: 2.3.1 Three Flashes or Below Threshold, 2.3.3 Animation from Interactions; MDN `prefers-reduced-motion`. https://www.w3.org/TR/WCAG22/ ; https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion

Hành vi ngọc học nhắc trong tài liệu (sáng tối bốn lần mỗi vòng, căng nội tại, 4 vị trí đọc khúc xạ kế, đèn natri, SG = A ÷ (A − W), chiếu 45° cho kính quang phổ) lấy từ bài `src/content/chu-de/kiem-dinh-2…5`, nơi có nguồn sách.
