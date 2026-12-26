/** Các kịch bản viễn chinh. Mỗi kịch bản có người dẫn đầu, luật riêng và lời kể, còn đường đi và phần thưởng thì mỗi chuyến một khác. */
import type { FactionId } from './factions';
import type { Perks } from './upgrades';

export interface Scenario {
  id: string;
  name: string;
  /** Tướng vẽ trên thẻ chọn kịch bản. */
  face: string;
  /** Vài câu mở truyện, hiện trên thẻ. */
  story: string;
  /** Luật riêng, viết cho người chơi đọc. */
  rule: string;
  /** Lời kể ở trận đầu, trận thứ năm, trận cuối, và khi đi trọn. */
  lines: [start: string, middle: string, last: string, end: string];
  /** Những người luôn có trong đội lúc lên đường, tính vào ba tướng đầu. */
  lead: string[];
  perks?: Partial<Perks>;
  /** Số tướng tối đa mỗi trận, nếu khác thường lệ. */
  size?: number;
  noSoldiers?: boolean;
  /** Bảo vật có sẵn lúc lên đường. */
  relics?: string[];
  /** Độ bền thành đã mất sẵn lúc lên đường. */
  worn?: number;
  /** Thắng mỗi trận thì thành tự sửa bấy nhiêu. */
  mend?: number;
  /** Số phần thưởng được chọn thêm sau mỗi trận. */
  picks?: number;
  /** Ba phần thưởng gồm những gì. Bỏ trống: tướng, bảo vật, sửa thành. */
  rewards?: 'noRepair' | 'heroes';
  /** Chỉ đánh trên bản đồ của những phe này. */
  maps?: FactionId[];
  /** Địch mạnh thêm bấy nhiêu phần, là một phần của luật. */
  foe?: number;
  /** Máu và sức đánh của địch nhân thêm bấy nhiêu lần, để các kịch bản khó ngang nhau. Đo bằng bot. */
  tune: number;
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'bonphuong', name: 'Bốn phương tám hướng', face: 'luubi', lead: [], tune: 1.05,
    story: 'Thiên hạ chia năm xẻ bảy. Bạn dựng cờ, ai cùng chí thì theo.',
    rule: 'Tự chọn cả ba tướng, không có luật riêng.',
    lines: ['Ba người, một lá cờ, mười chặng đường trước mặt.', 'Tiếng lành đồn xa, dọc đường đã có người đứng đợi để xin theo.', 'Chặng cuối. Qua được chỗ này thì thiên hạ đều biết tên bạn.', 'Mười trận, một thành, cờ vẫn còn bay. Người đời sẽ còn kể mãi.'],
  },
  {
    id: 'nghindam', name: 'Nghìn dặm tìm anh', face: 'quanvu', lead: ['quanvu'], size: 5, perks: { atk: 0.25, hp: 0.25 }, tune: 1.1,
    story: 'Hay tin Lưu Bị còn sống, Quan Vũ treo ấn gói vàng, từ biệt Tào Tháo mà đi.',
    rule: 'Quan Vũ dẫn đầu. Mỗi trận chỉ mang tối đa 5 tướng, nhưng quân mình tăng 25% sát thương và máu.',
    lines: ['Ấn treo trên xà, vàng bạc niêm phong. Quan Vũ lên ngựa, không ngoái lại.', 'Năm ải đã ở sau lưng. Phía trước có người nói thấy cờ của Lưu Bị.', 'Bên kia trận này là Cổ Thành. Trương Phi đang đứng trên mặt thành nhìn xuống.', 'Ba anh em lại ngồi chung một mâm. Nghìn dặm đường, đi thế là đáng.'],
  },
  {
    id: 'kyson', name: 'Sáu lần ra Kỳ Sơn', face: 'giacatluong', lead: ['giacatluong', 'trieuvan'], perks: { haste: 0.3, gold: -60 }, maps: ['thuc', 'nguy'], tune: 1.35,
    story: 'Gia Cát Lượng dâng biểu xuất sư. Đường Thục hiểm trở, lương thảo khó theo kịp quân.',
    rule: 'Gia Cát Lượng và Triệu Vân dẫn đầu. Tuyệt kỹ hồi nhanh hơn 30%, nhưng đầu mỗi trận ít hơn 60 quân lương.',
    lines: ['Biểu đã dâng, quân đã ra khỏi Hán Trung. Trời vừa hửng sáng.', 'Lại hết lương. Khổng Minh sai người đóng thêm trâu gỗ ngựa máy.', 'Gió thu thổi qua Ngũ Trượng Nguyên. Ngọn đèn trong trướng vẫn chưa tắt.', 'Lần này quân Thục không phải quay về nữa.'],
  },
  {
    id: 'phituong', name: 'Phi tướng không nhà', face: 'lubu', lead: ['lubu', 'dieuthuyen'], relics: ['xichtho'], rewards: 'noRepair', tune: 1.2,
    story: 'Trường An thất thủ. Lã Bố đưa Điêu Thuyền lên ngựa, chẳng nơi nào chịu mở cổng.',
    rule: 'Lã Bố và Điêu Thuyền dẫn đầu, có sẵn Ngựa Xích Thố. Phần thưởng không bao giờ có sửa thành.',
    lines: ['Cổng thành đóng lại phía sau. Từ nay đi đến đâu thì nhà ở đến đó.', 'Viên Thuật không nhận, Viên Thiệu muốn giết. Lại lên ngựa thôi.', 'Hạ Phì ở ngay trước mặt. Lần này Lã Bố không muốn đi đâu nữa.', 'Cuối cùng cũng có một mái nhà cho Phi tướng.'],
  },
  {
    id: 'giangdong', name: 'Dựng lại nghiệp cha', face: 'tonsach', lead: ['tonsach', 'chudu'], worn: 8, mend: 2, maps: ['ngo', 'quan'], tune: 1.12,
    story: 'Tôn Sách đem ngọc tỷ đổi lấy ba nghìn quân của Viên Thuật. Bên bờ sông, Chu Du đã chờ sẵn thuyền.',
    rule: 'Tôn Sách và Chu Du dẫn đầu. Lúc lên đường thành chỉ có 12 độ bền, nhưng thắng mỗi trận thì tự sửa 2.',
    lines: ['Ba nghìn quân mượn và một tòa thành nứt. Tôn Sách cười: thế là đủ.', 'Người Giang Đông bắt đầu gọi Tôn Sách là Tiểu Bá Vương.', 'Chỉ còn một trận là sông Trường Giang về một mối.', 'Tòa thành nứt ngày nào giờ là cơ nghiệp của cả một nhà.'],
  },
  {
    id: 'chieuhien', name: 'Duy tài thị cử', face: 'taothao', lead: ['taothao'], rewards: 'heroes', mend: 1, tune: 1.1,
    story: 'Tào Tháo ban lệnh cầu hiền: chỉ cần có tài, không hỏi xuất thân.',
    rule: 'Tào Tháo dẫn đầu. Sau mỗi trận cả ba phần thưởng đều là tướng, và thành tự sửa 1 độ bền.',
    lines: ['Lệnh cầu hiền vừa dán lên, trước cổng đã đông người.', 'Tướng nhiều hơn chỗ ngồi. Chọn ai ra trận mới là việc khó.', 'Tào Tháo nâng chén: người tài trong thiên hạ đã ngồi cả ở đây.', 'Nước không chê sông nhỏ nên mới thành biển lớn.'],
  },
  {
    id: 'namman', name: 'Bảy lần chưa phục', face: 'manhhoach', lead: ['manhhoach', 'chucdung', 'mocloc'], perks: { retreat: 5, hp: 0.15 }, tune: 1.24,
    story: 'Mạnh Hoạch được thả về lần thứ bảy, bèn dẫn người Nam Trung ra ngoài xem thiên hạ rộng chừng nào.',
    rule: 'Mạnh Hoạch, Chúc Dung và Mộc Lộc lên đường. Người rút lui trở lại sớm hơn 5 giây, quân mình tăng 15% máu.',
    lines: ['Voi đi trước, trống đồng theo sau. Dân dọc đường đóng cửa nhìn qua khe.', 'Chúc Dung bảo: thua thì đánh lại, có gì mà phải nghĩ.', 'Mạnh Hoạch đã thua nhiều nên không sợ thua. Người như vậy khó đánh nhất.', 'Mạnh Hoạch về kể rằng thiên hạ cũng rộng, nhưng không bằng rừng nhà mình.'],
  },
  {
    id: 'khongquan', name: 'Kế không thành', face: 'tumay', lead: [], noSoldiers: true, relics: ['quatlong', 'osao'], tune: 1.15,
    story: 'Quân đã điều đi hết, trong thành chỉ còn vài vị tướng. Cổng cứ mở, đàn cứ gảy.',
    rule: 'Tự chọn cả ba tướng. Không có lính, nhưng có sẵn Quạt lông vũ và Kho lương Ô Sào.',
    lines: ['Trên mặt thành không có một bóng lính nào. Địch dừng lại, ngờ vực.', 'Tin đồn thành trống đã lan ra. Lần này chúng không dừng lại nữa.', 'Vài người giữ một tòa thành, và đây là lần cuối.', 'Đến phút cuối địch vẫn tin là trong thành có phục binh.'],
  },
  {
    id: 'tranhba', name: 'Quần hùng tranh bá', face: 'dongtrac', lead: [], picks: 1, foe: 0.2, tune: 1.05,
    story: 'Mười tám lộ chư hầu trở mặt với nhau. Đánh càng mạnh thì phần chia càng nhiều.',
    rule: 'Tự chọn cả ba tướng. Sau mỗi trận được chọn hai phần thưởng, nhưng địch mạnh hơn 20%.',
    lines: ['Hôm qua còn chung mâm thề nguyền, hôm nay đã bày trận trước cổng.', 'Chư hầu rụng dần. Ai còn lại thì đều không dễ chơi.', 'Trên bàn cờ chỉ còn hai người.', 'Mười tám lộ chư hầu, giờ chỉ còn một lá cờ.'],
  },
  {
    id: 'cothanh', name: 'Tám trăm người giữ Hợp Phì', face: 'truonglieu', lead: ['truonglieu', 'nhactien'], perks: { fury: 0.3, city: -8 }, tune: 0.95,
    story: 'Tôn Quyền kéo mười vạn quân tới. Trong thành, Trương Liêu mổ trâu đãi tám trăm người.',
    rule: 'Trương Liêu và Nhạc Tiến dẫn đầu. Thành tối đa chỉ 12 độ bền, nhưng tướng và lính cận chiến đánh nhanh hơn 30%.',
    lines: ['Trâu đã mổ, rượu đã uống. Trời sáng thì mở cổng xông ra.', 'Trẻ con bên kia sông nghe tên Trương Liêu là nín khóc.', 'Thành nhỏ, tường mỏng. Nhưng người giữ thành thì chưa lùi bước nào.', 'Mười vạn quân đến, mười vạn quân về. Hợp Phì vẫn đó.'],
  },
];
export const SCENARIO_BY_ID: Record<string, Scenario> = Object.fromEntries(SCENARIOS.map((s) => [s.id, s]));
/** Dấu ghi trong `marks` khi đi trọn một kịch bản. */
export const scenarioMark = (id: string): string => `vc:${id}`;
