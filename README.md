# Tam Quốc Thủ Thành

Game thủ thành trên web theo cốt truyện Tam Quốc. Bốn phe Ngụy, Thục, Ngô, Quần Hùng, mỗi phe có 25 trận chia làm 5 hồi, đội hình và liên kết riêng. Phe Quần Hùng đi qua năm thế lực: Đổng Trác, Lã Bố, họ Viên, Mã Siêu và Mạnh Hoạch. Phe thứ năm, Hậu Thế, kể chuyện sau khi Khổng Minh mất: 20 trận chia 4 hồi, chỉ dùng tướng đời sau, do Thủy Kính tiên sinh dẫn đầu. Trận cuối mỗi hồi có chủ tướng địch đổi cách đánh khi còn nửa máu. Bản đồ nào đã thắng thì mở thêm bản Khó và chế độ vô tận. Viễn chinh là mười trận liền nhau trên bản đồ của bốn phe đầu, đi theo một trong mười kịch bản, với tướng, bảo vật, chuyện dọc đường và ngã rẽ. Tụ nghĩa cho người chơi tự lập đội từ tướng của bốn phe đầu, trong hạn mức điểm, rồi đi qua 30 ải, và mỗi tuần có thêm năm ải mới với cùng 16 tướng cho mọi người. Mỗi ngày có một thử thách chung cho mọi người.

```bash
npm install
npm run dev      # chạy thử, tự nạp lại khi sửa mã
npm test         # luật chơi, dữ liệu và độ khó
npm run build    # ra thư mục dist/, đặt lên hosting tĩnh nào cũng được
```

## Sửa nội dung ở đâu

| Muốn sửa | Tệp |
| --- | --- |
| Phe: tướng khởi đầu, màu cờ, tên các hồi, thứ tự trùm vô tận | `src/data/factions.ts` |
| Số tướng mang vào trận, liên kết gợi ý, bước chọn đội hình | `src/data/squad.ts`, `src/ui/squadDialog.ts`, `src/ui/squadPicker.ts` |
| Nâng cấp bằng sao: giá, mức tăng | `src/data/upgrades.ts`, `src/ui/upgradeDialog.ts` |
| Rẽ nhánh khi nâng cấp tướng: hai hướng của từng người | `src/data/branches.ts` (Thục), `branches-nguy.ts`, `branches-ngo.ts`, `branches-quan.ts`, `branches-hau.ts` |
| Tướng Thục, lính, liên kết của mọi phe | `src/data/units.ts` |
| Tướng và lính tinh nhuệ của Ngụy, Ngô, Quần Hùng, tướng mới của Hậu Thế | `src/data/units-nguy.ts`, `units-ngo.ts`, `units-quan.ts`, `units-hau.ts` |
| Ngoại hình người vừa là tướng nhà vừa là địch | `src/data/looks.ts` |
| Lính địch, chủ tướng địch và chiêu của họ | `src/data/enemies.ts`, `src/data/commanders.ts` |
| Bản đồ, đường đi, đợt quân, lời thoại, tướng mở khóa | `src/data/chapters-nguy.ts`, `chapters-thuc.ts`, `chapters-ngo.ts`, `chapters-quan.ts`, `chapters-hau.ts`, `chapters-hau-2.ts` |
| Hiệu ứng tuyệt kỹ | `src/sim/skills.ts` |
| Bản Khó: địch mạnh hơn bao nhiêu ở từng trận, số tướng | `src/data/hard.ts` |
| Chế độ vô tận: đợt quân, tốc độ mạnh lên | `src/sim/endless.ts` |
| Trùm nhiều giai đoạn: lời thoại, thay đổi khi còn nửa máu, theo mã bản đồ | `src/data/phases.ts` |
| Viễn chinh: bảo vật, các mức khó, sức địch ở từng chặng | `src/data/trek.ts` |
| Viễn chinh: kịch bản, người dẫn đầu, luật riêng, lời kể | `src/data/scenarios.ts` |
| Viễn chinh: chuyện dọc đường và lối hiểm ở ngã rẽ | `src/data/events.ts` |
| Viễn chinh: cách bốc bản đồ, tướng, phần thưởng | `src/sim/trek.ts`, `src/ui/trekDialog.ts` |
| Tụ nghĩa: 30 ải, luật từng ải, sức địch, giá tướng, hạn mức điểm, liên kết khác phe | `src/data/league.ts` |
| Tụ nghĩa: luật lập đội, nút "Xếp giúp", các hộp | `src/sim/league.ts`, `src/ui/leagueDialog.ts` |
| Tụ nghĩa tuần: đề của từng tuần, hạn mức, cách tính tuần | `src/data/weeks.ts`, `src/data/week.ts`, `src/sim/week.ts` |
| Thử thách ngày: các luật lạ, số tướng trà quán mời, chung cờ | `src/sim/daily.ts`, `src/ui/dailyDialog.ts` |
| Cách tính ngày, điểm trong ngày, chuỗi ngày | `src/data/day.ts` |
| Thành tựu | `src/data/feats.ts`, `src/ui/featDialog.ts` |
| Bảng tổng kết sau trận | `src/sim/report.ts`, `src/ui/report.ts` |
| Luật giao tranh | `src/sim/battle.ts` |
| Mô hình 3D: mũ, râu, giáp, vũ khí, ngựa, tư thế | `src/render/model.ts` |
| Mặt đất 3D: cỏ, sông, đường, cầu | `src/render/ground.ts` |
| Trận nào mùa nào | `src/data/seasons.ts` |
| Cảnh của bốn mùa: màu cỏ, hoa, loại cây, tuyết | `SEASONS` trong `src/render/ground.ts` |
| Thành trì, cây, núi 3D | `src/render/scenery.ts` |
| Tranh nền màn chọn phe | `src/render/backdrop.ts` |
| Khối cơ bản và chất liệu dùng chung | `src/render/clay.ts` |
| Mắt và hóa trang trên mặt | `src/render/face.ts` |
| Ánh sáng và viền mực của nhân vật | `src/render/studio.ts` |
| Nhạc nền: giai điệu, nhịp độ | `src/data/tunes.ts` |
| Nhạc cụ tổng hợp, chuyển khúc, âm lượng nhạc | `src/music.ts` |
| Tiếng trận đánh | `src/audio.ts` |
| Kho ảnh nhân vật cho trận đánh, chân dung | `src/render/figures.ts` (`flat.ts` là nét vẽ phẳng dự phòng khi máy không có WebGL) |
| Chuẩn bị hình của trận từng chút lúc còn ở bản đồ | `src/ui/prepare.ts`, `src/render/ahead.ts` |
| Bảng xếp hạng | `src/cloud/board.ts`, `src/cloud/rank.ts`, `src/ui/boardDialog.ts` |
| Lưu tiến độ theo tài khoản, mã tiến độ | `src/cloud/progress.ts`, `src/cloud/code.ts`, `src/ui/progressDialog.ts` |
| Mã đội hình của Tụ nghĩa | `src/cloud/code.ts`, `src/ui/teamDialog.ts` |

`src/sim` không phụ thuộc trình duyệt nên chạy được trong test. `tests/bot.ts` là một bot tự chơi: mỗi chương, bot phải thắng từ 2 sao trở lên (từ hồi 3 thì tính cả nâng cấp bằng sao), còn không đặt tướng nào thì phải thua. Sau khi chỉnh số, chạy `npm test` để biết chương nào đã thành quá khó hay quá dễ.

Nhân vật là mô hình 3D dựng bằng three.js từ `look` của từng tướng, không có tệp mô hình hay ảnh nào. Mỗi tư thế được chụp thành ảnh một lần rồi dán vào trận, nên trận đông quân vẫn nhẹ.

## Thêm một tướng

1. Thêm một mục vào tệp tướng của phe đó (`src/data/units*.ts`).
2. Thêm hàm cùng `id` trong `SKILLS` (`src/sim/skills.ts`).
3. Đưa `id` vào `unlocks` của một chương, hoặc vào `starters` của phe trong `factions.ts`.
4. Thêm `id` vào `line` của phe: thứ tự xếp đội hình giúp người chơi, cũng là thứ tự bot dùng khi đo độ khó.
5. Tướng của bốn phe đầu thì thêm giá chiêu mộ vào `RANKS` trong `src/data/league.ts`, và thêm `id` vào **cuối** `HERO_ORDER` trong `src/cloud/code.ts`. Đổi thứ tự ở đó sẽ làm hỏng các mã đội người chơi đã gửi cho nhau.

Mã chương là khóa lưu tiến độ của người chơi, nên đừng đổi `id` của chương đã phát hành.

Mỗi hồi gồm 5 trận liên tiếp (`ACT_SIZE`), nên số trận của một phe phải bằng số tên trong `acts` nhân 5. Trận mới có thể chen vào giữa: người đã thắng trận sau đó vẫn giữ được chỗ đang chơi.

Thêm chương mới thì thêm `id` vào **cuối** `CODE_ORDER` trong `src/cloud/code.ts`. Đổi thứ tự ở đó sẽ làm hỏng các mã tiến độ người chơi đang giữ. Thêm luôn hệ số bản Khó của chương đó vào `POWER` trong `src/data/hard.ts`, và mùa của nó vào `src/data/seasons.ts`.

Hậu Thế được đánh dấu `apart` trong `factions.ts`: tướng, liên kết và bản đồ riêng của phe này không vào viễn chinh hay thử thách ngày, vì Thủy Kính cố ý mạnh hơn mọi người. Hai chế độ đó, cùng với Tụ nghĩa, chỉ đọc `HOUSES`, `HOUSE_UNITS`, `HOUSE_BONDS`.

Tướng nào cũng phải có hai hướng trong `src/data/branches*.ts`, nên thêm tướng mới thì viết luôn hai hướng cho người đó. Viễn chinh và thử thách ngày không có rẽ nhánh.

## Lưu tiến độ và bảng xếp hạng

Tiến độ luôn được lưu trong `localStorage` của trình duyệt. Ngoài ra:

- **Mã tiến độ** chạy ở mọi nơi, không cần máy chủ. Mã là bản chụp lúc lấy, chơi thêm thì phải lấy mã mới.
- **Lưu theo tài khoản và bảng xếp hạng** dùng kho dữ liệu của trang trên claude.ai (`window.claude`), nên chỉ có trên bản đó. Ở `npm run dev` hay hosting khác, game tự ẩn hai phần này.

| Tài liệu | Nội dung | Quyền |
| --- | --- | --- |
| `data/users/<id>/progress` | `{ stars, best, hard, daily, marks, trek, league, leagueLow, weekly, teams, faction, squads, hardSquads, upgrades, chosen }` | chỉ chính người đó đọc và ghi |
| `endless/<id>` | `{ best, daily, league, weekly }`, có tài liệu là đã ghi danh | ai cũng đọc, chính người đó và chủ trang ghi |

Thử thách ngày tính ra từ ngày (`dailyOf`), không cần máy chủ: cùng ngày thì cùng bản đồ, luật, tướng và đợt quân. Ngày đổi lúc 0 giờ Việt Nam. Vì vậy, sửa luật, danh sách tướng hay bản đồ rồi phát hành giữa ngày sẽ đổi luôn trận của hôm đó, còn điểm đã ghi vẫn giữ. `daily` chỉ giữ ngày chơi gần nhất: `{ day, score, streak }`, và không nằm trong mã tiến độ.

`marks` ghi thành tựu đã đạt, cùng tướng và liên kết đã dùng để đếm. Đừng đổi `id` của thành tựu đã phát hành. `marks` không nằm trong mã tiến độ, nhưng nạp mã xong thì các thành tựu tính theo sao và kỷ lục tự có lại.

`trek` là mức viễn chinh cao nhất đã đi trọn. Chuyến đang đi (`trekRun`) chỉ nằm trên máy đang chơi. Cả hai không có trong mã tiến độ. Mọi thứ của một chuyến bốc ra từ hạt giống của nó, nên mở lại trang không bốc lại được phần thưởng; đừng đổi `id` của bảo vật, kịch bản hay chuyện dọc đường đã phát hành, vì chuyến đang đi có món đó sẽ bị bỏ. Kịch bản đã đi trọn được ghi trong `marks` là `vc:<id>`. `tune` của kịch bản là hệ số sức địch đo bằng bot, để các kịch bản khó gần ngang nhau; đổi luật hay người dẫn đầu thì phải đo lại. Viễn chinh cũng không tính nâng cấp bằng sao.

`league` là số ải Tụ nghĩa đã qua, `leagueLow` là điểm của đội rẻ nhất từng thắng mỗi ải, hai máy lệch nhau thì lấy số nhỏ hơn. Trên bảng xếp hạng, `league` là `{ no, points }`: ai qua nhiều ải hơn thì đứng trên, bằng nhau thì tổng điểm ít hơn đứng trên, ải chưa ghi điểm tính bằng hạn mức. `teams` là năm đội người chơi tự lập: `{ at, list: [{ name, ids }] }`, hai máy lệch nhau thì lấy lần sửa sau. Cả ba theo tài khoản nhưng không nằm trong mã tiến độ. Liên kết khác phe để riêng trong `CROSS_BONDS`, không vào `BONDS`, để các chế độ khác không bị đổi độ khó. Tụ nghĩa không tính nâng cấp bằng sao, nhưng có rẽ nhánh. Số cuối của mỗi ải trong `STAGES` là hệ số sức địch đo bằng bot với nhiều kiểu đội: ải đầu bot thắng khoảng 85%, ải cuối khoảng 45%. Đổi luật, giá tướng hay thứ tự ải thì phải đo lại.

Tụ nghĩa tuần có đề soạn sẵn cho 26 tuần trong `WEEKS`, hết thì quay vòng. Tuần đổi lúc 0 giờ thứ Hai, giờ Việt Nam. Mỗi đề có 16 tướng, ai cũng dùng được kể cả khi chưa mở, và 5 ải với hệ số sức địch đo bằng bot chỉ dùng 16 tướng đó: ải 1 bot thắng khoảng 85%, ải 5 khoảng 50%. Đổi giá tướng, luật hay sức của tướng thì `tests/balance-week-*.test.ts` báo ải nào không còn qua được. Đừng sửa đề của tuần đang chơi, vì điểm đã lên bảng tính theo đề cũ. `weekly` giữ tuần chơi gần nhất: trong tiến độ là `{ week, lows }`, trên bảng xếp hạng là `{ week, no, points }`. Nó không nằm trong mã tiến độ.

Nâng cấp mua bằng sao không nằm trong mã tiến độ: nạp mã xong thì có đủ sao để chọn lại. Vô tận không tính nâng cấp, để kỷ lục của mọi người so được với nhau. Bot đo độ khó chơi không nâng cấp ở hai hồi đầu. Từ hồi 3, trận được cân cho người có dùng sao: bot có nâng cấp phải được từ 2 sao, bot chưa nâng cấp gì vẫn phải thắng (riêng hồi 5 của Quần Hùng thì bot dùng một nửa số sao phải thắng).

Khi hai nơi lệch nhau, sao và kỷ lục luôn giữ mốc cao hơn, còn đội hình và nâng cấp thì lấy lần chọn sau cùng (`chosen`). Điểm do trình duyệt của người chơi gửi lên nên có thể bị làm giả; chủ trang xóa tài liệu `endless/<id>` để gỡ.
