export const TRIGRAMS: Record<number, { name: string; nature: string; element: string; lines: number[]; symbol: string }> = {
  1: { name: "乾", nature: "天", element: "金", lines: [1, 1, 1], symbol: "☰" },
  2: { name: "兑", nature: "泽", element: "金", lines: [1, 1, 0], symbol: "☱" },
  3: { name: "离", nature: "火", element: "火", lines: [1, 0, 1], symbol: "☲" },
  4: { name: "震", nature: "雷", element: "木", lines: [1, 0, 0], symbol: "☳" },
  5: { name: "巽", nature: "风", element: "木", lines: [0, 1, 1], symbol: "☴" },
  6: { name: "坎", nature: "水", element: "水", lines: [0, 1, 0], symbol: "☵" },
  7: { name: "艮", nature: "山", element: "土", lines: [0, 0, 1], symbol: "☶" },
  8: { name: "坤", nature: "地", element: "土", lines: [0, 0, 0], symbol: "☷" },
};

export const HEXAGRAMS: Record<number, string[]> = {
  1: ["乾为天", "天泽履", "天火同人", "天雷无妄", "天风姤", "天水讼", "天山遁", "天地否"],
  2: ["泽天夬", "兑为泽", "泽火革", "泽雷随", "泽风大过", "泽水困", "泽山咸", "泽地萃"],
  3: ["火天大有", "火泽睽", "离为火", "火雷噬嗑", "火风鼎", "火水未济", "火山旅", "火地晋"],
  4: ["雷天大壮", "雷泽归妹", "雷火丰", "震为雷", "雷风恒", "雷水解", "雷山小过", "雷地豫"],
  5: ["风天小畜", "风泽中孚", "风火家人", "风雷益", "巽为风", "风水涣", "风山渐", "风地观"],
  6: ["水天需", "水泽节", "水火既济", "水雷屯", "水风井", "坎为水", "水山蹇", "水地比"],
  7: ["山天大畜", "山泽损", "山火贲", "山雷颐", "山风蛊", "山水蒙", "艮为山", "山地剥"],
  8: ["地天泰", "地泽临", "地火明夷", "地雷复", "地风升", "地水师", "地山谦", "坤为地"],
};

export const TERMS: Record<string, string> = {
  体用: "梅花易数中，不动之卦为体（代表自己），动爻所在之卦为用（代表事情/外界）。",
  互卦: "由本卦中间四爻重新组合成的卦，揭示事情发展的中间过程与内在原因。",
  变卦: "动爻阴阳变化后形成的新卦，代表事情最终趋势与结果。",
  动爻: "卦中发生阴阳变化的爻，指示变化的关键位置。",
  十神: "八字中以日干为核心，与其他干支五行生克关系得出的比肩、食神、财、官、印等标签。",
  世应: "六爻中世爻代表自己，应爻代表对方或所测之事，看二者生克定关系。",
};

export function numToTrigram(n: number) {
  const r = Math.abs(Math.floor(n)) % 8;
  return r === 0 ? 8 : r;
}
export function linesToTrigram(lines: number[]) {
  const s = lines.join("");
  const map: Record<string, number> = { "111": 1, "110": 2, "101": 3, "100": 4, "011": 5, "010": 6, "001": 7, "000": 8 };
  return map[s] || 8;
}
const SHENG: Record<string, string> = { 木: "火", 火: "土", 土: "金", 金: "水", 水: "木" };
const KE: Record<string, string> = { 木: "土", 土: "水", 水: "火", 火: "金", 金: "木" };
export function tiYongRelation(tiEl: string, yongEl: string) {
  if (tiEl === yongEl) return { label: "体用比和", level: "平稳顺遂", desc: "内外同气相求，事情较易协调推进。" };
  if (SHENG[yongEl] === tiEl) return { label: "用生体", level: "得助有利", desc: "外界或时机对你形成助力，宜顺势承接。" };
  if (SHENG[tiEl] === yongEl) return { label: "体生用", level: "付出消耗", desc: "你需要投入较多精力，注意量力而行、控制成本。" };
  if (KE[tiEl] === yongEl) return { label: "体克用", level: "可控小吉", desc: "局面虽然需要费心，但主导权仍在你手，稳步处理即可。" };
  return { label: "用克体", level: "受制谨慎", desc: "外部压力偏大，宜先收缩防线、避免正面硬碰，待时调整。" };
}

export function calcMeihua(n1: number, n2: number, n3: number) {
  const a = Math.max(1, Math.floor(n1)), b = Math.max(1, Math.floor(n2)), c = Math.max(1, Math.floor(n3));
  const top = numToTrigram(a), bottom = numToTrigram(b), moving = ((c % 6) || 6);
  const topLines = [...TRIGRAMS[top].lines], bottomLines = [...TRIGRAMS[bottom].lines];
  const ben = HEXAGRAMS[top][bottom - 1];
  // 互卦
  const all = [...bottomLines, ...topLines]; // 初到上
  const huBottom = linesToTrigram([all[1], all[2], all[3]]);
  const huTop = linesToTrigram([all[2], all[3], all[4]]);
  const hu = HEXAGRAMS[huTop][huBottom - 1];
  // 变卦
  const bt = [...topLines], bb = [...bottomLines];
  if (moving <= 3) bb[moving - 1] = bb[moving - 1] ? 0 : 1; else bt[moving - 4] = bt[moving - 4] ? 0 : 1;
  const btNum = linesToTrigram(bt), bbNum = linesToTrigram(bb);
  const bian = HEXAGRAMS[btNum][bbNum - 1];
  // 体用
  const isBottomMoving = moving <= 3;
  const tiTri = isBottomMoving ? top : bottom;
  const yongTri = isBottomMoving ? bottom : top;
  const relation = tiYongRelation(TRIGRAMS[tiTri].element, TRIGRAMS[yongTri].element);
  const toneMap: Record<string, string> = {
    "用生体": "当前外部条件对你偏友好，适合主动沟通、争取支持。",
    "体克用": "你有能力把事情控制住，但过程需要耐心与细致。",
    "体用比和": "局势整体平稳，按既定节奏推进即可。",
    "体生用": "近期容易为他人或目标消耗较多精力，记得给自己留余地。",
    "用克体": "环境阻力偏强，先稳住基本盘，暂缓冒进决策。"
  };
  return {
    top, bottom, moving, ben, hu, bian, topLines, bottomLines, bt, bb, relation,
    tiName: `${TRIGRAMS[tiTri].name}${TRIGRAMS[tiTri].nature}(${TRIGRAMS[tiTri].element})`,
    yongName: `${TRIGRAMS[yongTri].name}${TRIGRAMS[yongTri].nature}(${TRIGRAMS[yongTri].element})`,
    summary: `本卦【${ben}】，互卦【${hu}】，变卦【${bian}】；动爻在第${moving}爻，${relation.label}（${relation.level}）。${toneMap[relation.label]}`,
    yaoText: `《易》理提示：第${moving}爻发动，代表变化的切入点。${relation.desc}`
  };
}

export type TarotCard = { id: number; name: string; arcana: string; upright: string[]; reversed: string[]; desc: string };
const MAJOR_LIST = [
  ["愚者", "新开始·自由·冒险", "犹豫·准备不足·鲁莽"], ["魔术师", "创造力·行动·资源", "分散·空想·拖延"],
  ["女祭司", "直觉·静观·内在", "焦虑·忽略感受·闭塞"], ["皇后", "滋养·丰盛·美感", "过度付出·忽略自己"],
  ["皇帝", "秩序·边界·责任", "控制·僵化·压力"], ["教皇", "学习·传统·指引", "教条·盲从·束缚"],
  ["恋人", "选择·共鸣·关系", "摇摆·价值冲突"], ["战车", "推进·意志·方向", "急躁·失控·受阻"],
  ["力量", "耐心·柔韧·自信", "自我怀疑·疲惫"], ["隐士", "独处·内省·梳理", "孤立·逃避·迷茫"],
  ["命运之轮", "转机·周期·变化", "反复·等待·波动"], ["正义", "平衡·公平·理性", "失衡·偏见·逃避"],
  ["倒吊人", "换位·暂停·觉察", "拖延·内耗·抗拒"], ["死神", "结束·转化·重启", "抗拒·留恋·停滞"],
  ["节制", "调和·节奏·平衡", "过载·失衡·急躁"], ["恶魔", "执念·束缚·欲望", "松绑·觉察·挣脱"],
  ["高塔", "突变·打破·重建", "延迟改变·隐患"], ["星星", "希望·修复·灵感", "低落·迷茫·泄气"],
  ["月亮", "潜意识·敏感·模糊", "澄清·不安·多虑"], ["太阳", "明朗·活力·成果", "过度乐观·延迟"],
  ["审判", "复盘·觉醒·召唤", "自责·迟疑·逃避"], ["世界", "完成·整合·圆满", "收尾拖延·缺口"]
];
const SUITS = [
  { name: "权杖", element: "火", up: ["行动", "热情", "推进"], rev: ["急躁", "动力不足", "受阻"] },
  { name: "圣杯", element: "水", up: ["情感", "关系", "共鸣"], rev: ["情绪波动", "压抑", "敏感"] },
  { name: "宝剑", element: "风", up: ["思考", "沟通", "决断"], rev: ["思虑过多", "误会", "焦虑"] },
  { name: "星币", element: "土", up: ["现实", "积累", "务实"], rev: ["节奏偏慢", "忽略细节", "保守"] },
];
const RANKS = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "侍从", "骑士", "王后", "国王"];

export function getFullTarot(): TarotCard[] {
  const major: TarotCard[] = MAJOR_LIST.map((m, i) => ({
    id: i + 1, name: m[0], arcana: "大阿卡纳", upright: m[1].split("·"), reversed: m[2].split("·"),
    desc: `大阿卡纳第${i + 1}号，反映重要的人生课题与阶段能量。`
  }));
  const minor: TarotCard[] = [];
  SUITS.forEach((s, si) => {
    RANKS.forEach((r, ri) => {
      minor.push({
        id: 100 + si * 14 + ri, name: `${s.name}${r}`, arcana: `小阿卡纳·${s.element}`,
        upright: s.up, reversed: s.rev,
        desc: `属于${s.name}牌组（${s.element}元素），侧重${s.up[0]}与${s.up[1]}的现实展开。`
      });
    });
  });
  return [...major, ...minor];
}

export type DrawnTarot = { card: TarotCard; isReversed: boolean; revealed: boolean; posName?: string };

export function drawTarotCards(count: number, spreadType: "single" | "three"): DrawnTarot[] {
  const deck = getFullTarot().sort(() => Math.random() - 0.5).slice(0, count);
  const pos = spreadType === "single" ? ["今日指引"] : ["过去", "现在", "未来"];
  return deck.map((card, i) => ({
    card, isReversed: Math.random() < 0.35, revealed: false, posName: pos[i]
  }));
}

// 六爻：传入6次摇卦结果(每次3枚铜钱正反：1为背/阳，0为字/阴)
export type LiuyaoLine = { coins: number[]; sum: number; yinYang: number; moving: boolean; symbol: string };
export function calcLiuyao(allCoins: number[][]) {
  const lines: LiuyaoLine[] = allCoins.map((coins) => {
    const backs = coins.filter((c) => c === 1).length;
    // 三背=老阳(9动), 两背=少阴(8), 一背=少阳(7), 无背=老阴(6动)
    let sum = 7, moving = false, yinYang = 1, symbol = "—";
    if (backs === 3) { sum = 9; moving = true; yinYang = 1; symbol = "○"; }
    else if (backs === 2) { sum = 8; moving = false; yinYang = 0; symbol = "--"; }
    else if (backs === 1) { sum = 7; moving = false; yinYang = 1; symbol = "—"; }
    else { sum = 6; moving = true; yinYang = 0; symbol = "×"; }
    return { coins, sum, yinYang, moving, symbol };
  });
  const bottomLines = lines.slice(0, 3).map((l) => l.yinYang);
  const topLines = lines.slice(3, 6).map((l) => l.yinYang);
  const topNum = linesToTrigram(topLines), bottomNum = linesToTrigram(bottomLines);
  const ben = HEXAGRAMS[topNum][bottomNum - 1];
  // 变卦
  const bt = [...topLines], bb = [...bottomLines];
  lines.forEach((l, idx) => {
    if (l.moving) {
      if (idx < 3) bb[idx] = bb[idx] ? 0 : 1; else bt[idx - 3] = bt[idx - 3] ? 0 : 1;
    }
  });
  const bian = HEXAGRAMS[linesToTrigram(bt)][linesToTrigram(bb) - 1];
  const movingCount = lines.filter((l) => l.moving).length;
  const trend = movingCount === 0 ? "六爻安静，事态相对稳定，宜守成观察。" :
    movingCount <= 2 ? "有动爻生变，事情正在调整中，适合顺势沟通。" :
    "动爻较多，变化较明显，宜先稳住核心目标、避免频繁改主意。";
  return { lines, topNum, bottomNum, ben, bian, movingCount, trend };
}

// 八字基础排盘（零依赖公开历法近似，强调自我觉察）
const GAN = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
const ZHI = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
const GAN_WX = ["木", "木", "火", "火", "土", "土", "金", "金", "水", "水"];
const ZHI_WX = ["水", "土", "木", "木", "土", "火", "火", "土", "金", "金", "土", "水"];
export function calcBazi(y: number, m: number, d: number, hour: number, gender: string) {
  const yearIdx = ((y - 4) % 60 + 60) % 60;
  const yGan = yearIdx % 10, yZhi = yearIdx % 12;
  // 日柱：以 1900-01-01 甲戌(10) 为基准
  const base = Date.UTC(1900, 0, 1);
  const target = Date.UTC(y, m - 1, d);
  const days = Math.floor((target - base) / 86400000);
  const dayIdx = ((10 + days) % 60 + 60) % 60;
  const dGan = dayIdx % 10, dZhi = dayIdx % 12;
  // 月柱简化（按公历月近似，标注节气分界）
  const mZhi = (m + 1) % 12;
  const mGan = (yGan * 2 + m + 1) % 10;
  // 时柱五鼠遁
  const hZhi = Math.floor(((hour + 1) % 24) / 2);
  const hGan = (dGan * 2 + hZhi) % 10;
  const pillars = [
    { label: "年柱", gan: GAN[yGan], zhi: ZHI[yZhi] },
    { label: "月柱", gan: GAN[mGan], zhi: ZHI[mZhi] },
    { label: "日柱", gan: GAN[dGan], zhi: ZHI[dZhi] },
    { label: "时柱", gan: GAN[hGan], zhi: ZHI[hZhi] },
  ];
  const wxCount: Record<string, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 };
  [yGan, mGan, dGan, hGan].forEach((g) => (wxCount[GAN_WX[g]] += 1));
  [yZhi, mZhi, dZhi, hZhi].forEach((z) => (wxCount[ZHI_WX[z]] += 1));
  const dayMaster = GAN[dGan] + GAN_WX[dGan];
  const shiShen = ["比肩", "食神", "偏财", "正官", "偏印"];
  const tenGods = [yGan, mGan, hGan].map((g, i) => `${GAN[g]}:${shiShen[(g - dGan + 10) % 5]}`);
  const strongEl = Object.entries(wxCount).sort((a, b) => b[1] - a[1])[0][0];
  const weakEl = Object.entries(wxCount).sort((a, b) => a[1] - b[1])[0][0];
  return {
    pillars, wxCount, dayMaster, tenGods, gender,
    summary: `日主为【${dayMaster}】，五行中「${strongEl}」偏旺、「${weakEl}」偏弱。十神简示：${tenGods.join("，")}。`,
    advice: `日常可多接触与「${weakEl}」相关的平衡习惯（如作息、情绪表达或环境调整），避免单一能量过度消耗。`,
    note: "注：本排盘为课堂演示简化算法，未含真太阳时与精确节气分界，正式命理排盘需结合出生地经度校正。"
  };
}

// 星座
const ZODIACS = [
  { name: "摩羯座", start: [12, 22], end: [1, 19], el: "土", trait: "务实坚韧" },
  { name: "水瓶座", start: [1, 20], end: [2, 18], el: "风", trait: "独立创新" },
  { name: "双鱼座", start: [2, 19], end: [3, 20], el: "水", trait: "共情浪漫" },
  { name: "白羊座", start: [3, 21], end: [4, 19], el: "火", trait: "直接勇敢" },
  { name: "金牛座", start: [4, 20], end: [5, 20], el: "土", trait: "稳健专一" },
  { name: "双子座", start: [5, 21], end: [6, 21], el: "风", trait: "灵活好奇" },
  { name: "巨蟹座", start: [6, 22], end: [7, 22], el: "水", trait: "细腻重情" },
  { name: "狮子座", start: [7, 23], end: [8, 22], el: "火", trait: "自信热情" },
  { name: "处女座", start: [8, 23], end: [9, 22], el: "土", trait: "细致理性" },
  { name: "天秤座", start: [9, 23], end: [10, 23], el: "风", trait: "平衡优雅" },
  { name: "天蝎座", start: [10, 24], end: [11, 22], el: "水", trait: "专注深刻" },
  { name: "射手座", start: [11, 23], end: [12, 21], el: "火", trait: "自由乐观" },
];
export function getZodiacInfo(month: number, day: number) {
  const idx = ZODIACS.findIndex((z) => {
    const [sm, sd] = z.start, [em, ed] = z.end;
    return (month === sm && day >= sd) || (month === em && day <= ed);
  });
  const z = ZODIACS[idx === -1 ? 0 : idx];
  const zi = idx === -1 ? 0 : idx;
  const seed = (month * 31 + day) % 10;
  return {
    ...z, index: zi,
    scores: {
      爱情: 70 + ((seed * 7 + zi * 3) % 28),
      事业: 68 + ((seed * 5 + zi * 5) % 30),
      财运: 65 + ((seed * 3 + zi * 7) % 32),
      健康: 72 + ((seed * 4 + zi * 2) % 26),
    },
    luckyColor: ["鎏金", "黛青", "月白", "绛紫", "松石绿"][seed % 5],
    luckyNum: (seed + 3) % 9 + 1,
    match: ZODIACS[(zi + 4) % 12].name + "、" + ZODIACS[(zi + 8) % 12].name,
    desc: `${z.name}（${z.el}象，${z.trait}）。今日整体节奏平稳，宜把注意力放在一件最重要的小事上，避免多线消耗。`,
    note: "上升星座与月亮星座需精确出生时间与出生地经纬度计算，完整星盘可后续接入专业天文历法库。"
  };
}

// 紫微十二宫演示盘
export function getZiweiPalaces() {
  const names = ["命宫", "兄弟", "夫妻", "子女", "财帛", "疾厄", "迁移", "交友", "官禄", "田宅", "福德", "父母"];
  const stars = ["紫微·天府", "天机·太阴", "太阳·巨门", "武曲·贪狼", "天同·天梁", "七杀·破军"];
  return names.map((n, i) => ({
    palace: n, branch: ZHI[(i + 2) % 12],
    star: stars[i % stars.length],
    text: `【${n}宫】见${stars[i % stars.length]}：此处能量提示你在相关领域保持节奏，先稳后进，避免情绪化判断。`
  }));
}

// 奇门九宫演示
export function getQimenGrid() {
  const doors = ["休门", "生门", "伤门", "杜门", "景门", "死门", "惊门", "开门", "中宫"];
  const stars = ["天蓬", "天任", "天冲", "天辅", "天英", "天芮", "天柱", "天心", "天禽"];
  const gods = ["值符", "腾蛇", "太阴", "六合", "白虎", "玄武", "九地", "九天", "中"];
  return doors.map((d, i) => ({
    gong: i + 1, door: d, star: stars[i], god: gods[i],
    advice: `${d}临${stars[i]}、${gods[i]}：宜根据当下事项观察节奏，${i % 2 === 0 ? "适合主动沟通、理清边界" : "适合先观察求证、避免仓促拍板"}。`
  }));
}

// 每日一签
const SIGNS = [
  { level: "上上签", poem: "云开月出照前程，静水行舟自得风。", read: "当前阻碍正在消散，适合稳步推进心中所愿，切忌急躁炫耀。" },
  { level: "上签", poem: "枝头春意渐分明，一步一阶自有成。", read: "运势平稳向上，小步累积比一次冲刺更可靠。" },
  { level: "中签", poem: "风过竹林声未歇，且将心事付从容。", read: "近期信息偏多，先分辨真假再做决定，以静制动。" },
  { level: "中吉签", poem: "山高自有行人路，水阔终逢渡客舟。", read: "遇到难题不必独自硬扛，向外借力会有转机。" },
  { level: "平签", poem: "半窗明月一杯茶，且守本心待物华。", read: "今日适合整理与复盘，减少无效社交与冲动消费。" }
];
export function getDailySign(seed: number) {
  const s = SIGNS[Math.abs(seed) % SIGNS.length];
  const num = Math.abs(seed) % 99 + 1;
  return { num, ...s, yi: "整理计划、温和沟通、学习充电", ji: "情绪化决策、熬夜内耗、轻信承诺" };
}

// AI 追问本地情境引擎
export function localAiReply(question: string, contextSummary: string, followUp: string) {
  return `【结合本次盘面的追问解读】\n你问：「${followUp}」\n对应盘面：${contextSummary}\n\n1. 核心结论：这件事更适合分阶段处理，先抓住你能直接控制的一小步，不必一次性解决全部。\n2. 注意点：原问题「${question || "未填写"}」里如果夹杂对他人的期待，建议把关注点收回到自己的边界与行动上。\n3. 行动建议：今天先写下1个可在10分钟内启动的动作，做完后再评估下一步，避免被焦虑推着走。\n（当前为本地情境解读引擎，零成本运行；后续可接入大模型API获得更丰富对话。）`;
}