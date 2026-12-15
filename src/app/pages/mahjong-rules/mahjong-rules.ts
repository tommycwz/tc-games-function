import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

type TileKind = 'image' | 'hidden' | 'text';

interface Tile {
  kind: TileKind;
  asset?: string;
  char?: string;
  winning?: boolean;
}

interface TileGroup {
  tiles: Tile[];
  label?: string;
}

type TilesRow = (TileGroup | 'plus')[];

interface RuleEntry {
  key: string;
  title: string;
  score: string;
  badge: 'red' | 'gold';
  rule: string;
  tiles?: TilesRow;
  note?: string;
}

interface TableRow {
  key: string;
  name: string;
  value: string | number;
}

const NUM_ZH = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

function img(name: string, winning = false): Tile {
  return { kind: 'image', asset: name, winning };
}
function wan(n: number, win = false) {
  return img(`${NUM_ZH[n]}万`, win);
}
function tong(n: number, win = false) {
  return img(`${NUM_ZH[n]}桐`, win);
}
function tiao(n: number, win = false) {
  return img(`${NUM_ZH[n]}条`, win);
}
function dong(win = false) {
  return img('东风', win);
}
function nan(win = false) {
  return img('南风', win);
}
function xi(win = false) {
  return img('西风', win);
}
function bei(win = false) {
  return img('北风', win);
}
function zhong(win = false) {
  return img('红中', win);
}
function fa(win = false) {
  return img('青发', win);
}
function bai(win = false) {
  return img('白板', win);
}
function hidden(): Tile {
  return { kind: 'hidden' };
}
function text(char: string, winning = false): Tile {
  return { kind: 'text', char, winning };
}
function grp(tiles: Tile[], label = ''): TileGroup {
  return { tiles, label };
}

const DATA: RuleEntry[] = [
  {
    key: 'pihu',
    title: '屁胡 / 该胡',
    score: '1 番',
    badge: 'gold',
    rule: '最基本的胡牌形式。满足四面子加一对将的基本结构，没有任何特殊番型时计1番。是所有胡牌的最低起点。',
    tiles: [
      grp([wan(1), wan(2), wan(3)], '顺子'),
      grp([tiao(4), tiao(5), tiao(6)], '顺子'),
      grp([tong(8), tong(8), tong(8)], '刻子'),
      grp([wan(6), wan(7), wan(8)], '顺子'),
      grp([dong(), dong()], '将对'),
    ],
    note: '任意满足四面子一将的基本结构即可，无需特殊牌型。',
  },
  {
    key: 'pinghu',
    title: '平胡',
    score: '3 番',
    badge: 'gold',
    rule: '四组面子全部为顺子（非刻子非杠），加一对将牌。通常需要双面听牌（两张牌均可胡）才算平胡，是常见的基础番型。',
    tiles: [
      grp([wan(1), wan(2), wan(3)], '顺子'),
      grp([wan(4), wan(5), wan(6)], '顺子'),
      grp([tiao(2), tiao(3), tiao(4)], '顺子'),
      grp([tong(5), tong(6), tong(7)], '顺子'),
      grp([tiao(8), tiao(8)], '将（双面听）'),
    ],
    note: '四面子全为顺子，将牌为数字对，双面听牌胡。',
  },
  {
    key: 'pengpenghu',
    title: '碰碰胡',
    score: '5 番',
    badge: 'red',
    rule: '手牌中四组面子全部为刻子（三张相同的牌），加一对将牌，没有任何顺子。每一组都是碰出的或暗刻。',
    tiles: [
      grp([wan(3), wan(3), wan(3)], '刻子'),
      grp([tong(7), tong(7), tong(7)], '刻子'),
      grp([tiao(2), tiao(2), tiao(2)], '刻子'),
      grp([fa(), fa(), fa()], '刻子'),
      grp([wan(8), wan(8)], '将'),
    ],
    note: '四组全为刻子（碰），无任何顺子，俗称"碰碰和"。',
  },
  {
    key: 'shisanyao',
    title: '十三幺',
    score: '30 番',
    badge: 'red',
    rule: '手牌须包含所有幺九牌（一九万、一九条、一九桐）及全部七张字牌（东南西北中发白），共13种各一张，再加任意一张凑成将牌对子，共14张。',
    tiles: [
      grp([wan(1), wan(9)], '万'),
      grp([tiao(1), tiao(9)], '条'),
      grp([tong(1), tong(9)], '桐'),
      grp([dong(), nan(), xi(), bei()], '风牌'),
      grp([zhong(), fa(), bai()], '三元'),
      'plus',
      grp([zhong()], '任何一张重复牌当将'),
    ],
    note: '极为稀有——需集齐13种不同幺九字牌，再加一张重复牌作将。',
  },
  {
    key: 'shisiyao',
    title: '十四幺',
    score: '50 番',
    badge: 'red',
    rule: '手牌须包含所有幺九牌（一九万、一九条、一九桐）及全部七张字牌（东南西北中发白）加上一张人头，共14种各一张。 人头不可以代替其他牌。',
    tiles: [
      grp([wan(1), wan(9)], '万'),
      grp([tiao(1), tiao(9)], '条'),
      grp([tong(1), tong(9)], '桐'),
      grp([dong(), nan(), xi(), bei()], '风牌'),
      grp([zhong(), fa(), bai()], '三元'),
      'plus',
      grp([text('🤡')], '人头'),
    ],
    note: '极为稀有——需集齐13种不同幺九字牌，再加一张重复牌作将。',
  },
  {
    key: 'dianpao',
    title: '点炮',
    score: '收费 ×2',
    badge: 'red',
    rule: '某玩家打出的牌被他人胡牌，该打牌者称为「点炮」。点炮者须独自支付胡牌番数的双倍，相当于替代三家各付一份的总和，损失惨重。',
    tiles: [grp([wan(5)], '他家打出 💥'), 'plus', grp([wan(3), wan(4)], '你的手牌（听5万）')],
    note: '点炮者单独赔付番数×2，相当于一人承担全桌损失。',
  },
  {
    key: 'animal_open',
    title: '动物光明正大结婚',
    score: '收费 +1',
    badge: 'gold',
    rule: '两张成对的动物牌在公开状态下配对，摆在桌面上让所有人看见。公开透明地「结婚」，额外加收1收费。',
    tiles: [grp([text('🐱')], '动物A'), grp([text('🐭')], '动物B（配对）')],
    note: '动物牌公开配对，明码标价，额外+1收费。',
  },
  {
    key: 'animal_secret',
    title: '动物偷偷结婚',
    score: '收费 +2',
    badge: 'red',
    rule: '两张成对的动物牌偷偷藏在手中，隐瞒所有人，直到最后结算时才揭晓。因为惊喜感加倍，收费也加倍——额外+2收费。',
    tiles: [grp([hidden(), hidden()], '隐藏中……'), 'plus', grp([text('🐱'), text('🐭')], '结算揭晓！')],
    note: '藏匿配对直到结算，惊喜感双倍，收费+2（比公开更贵）。',
  },
  {
    key: 'minggang',
    title: '明杠',
    score: '收费 +1',
    badge: 'gold',
    rule: '手中已有三张相同牌（已碰），再摸到或他人打出第四张时可宣告明杠。杠牌公开摆放，杠后须补摸一张牌。每次明杠其他三家各付1收费。',
    tiles: [
      grp([wan(5), wan(5), wan(5)], '已碰'),
      'plus',
      grp([wan(5)], '第四张'),
      grp([text('→')], ''),
      grp([wan(5), wan(5), wan(5), wan(5)], '明杠完成'),
    ],
    note: '明杠公开，每次杠后补摸一张牌，三家各付+1收费。',
  },
  {
    key: 'angang',
    title: '暗杠',
    score: '收费 +2',
    badge: 'red',
    rule: '手中自己摸到四张完全相同的牌，无须他人打出，自行宣告暗杠。两端牌面朝下，不公开具体牌面。因为神秘性，收费是明杠的两倍。',
    tiles: [grp([hidden(), wan(7), wan(7), hidden()], '暗杠（两端朝下）')],
    note: '暗杠两端不翻开，神秘且强力，收费×2高于明杠。',
  },
  {
    key: 'chou_hua',
    title: '筹一花色',
    score: '收费 +1',
    badge: 'gold',
    rule: '每持有并补到一张花牌（梅、兰、菊、竹、春、夏、秋、冬，共8张），每张额外加收1收费。花牌不算入手牌14张，补牌后继续摸牌。',
    tiles: [
      grp([text('梅')], '花牌（梅）'),
      grp([text('兰')], '花牌（兰）'),
      grp([text('菊')], '花牌（菊）'),
      grp([text('竹')], '花牌（竹）'),
    ],
    note: '每张花牌各加+1收费，可累计至最多+8收费（全8张花牌）。',
  },
  {
    key: 'chou_rou',
    title: '筹一肉油',
    score: '收费 +1',
    badge: 'gold',
    rule: '每持有一张肉油牌，补到后额外加收1收费。肉油牌与花牌功能相似，属于特殊加成牌，两者可同时叠加计算。',
    tiles: [grp([text('')], '肉油牌')],
    note: '每张肉油牌独立+1收费，可与花牌同时叠加。',
  },
  {
    key: 'sirentou',
    title: '四人头',
    score: '20 收费',
    badge: 'red',
    rule: '极为罕见——四位玩家同时宣告胡牌。此时触发四人头规则，收费高达20，通常该局作废重打。',
    tiles: [
      grp([text('🤡')], '人头'),
      grp([text('🤡')], '人头'),
      grp([text('🤡')], '人头'),
      grp([text('🤡')], '人头'),
    ],
    note: '四人同时胡，极为罕见。触发此规则该局通常重新开局。',
  },
  {
    key: 'zhuangjia',
    title: '庄家加番',
    score: '+1 块',
    badge: 'gold',
    rule: '本局的庄家（坐庄者）若胡牌，额外获得+1块的奖励。庄家连续坐庄时每局均可享有此加成。',
    note: '庄家每局胡牌+1块；连庄时每局均累计。',
  },
  {
    key: 'animal',
    title: '动物牌加番',
    score: '+1 番/只',
    badge: 'gold',
    rule: '每持有一只动物牌（如猫🐱、鼠🐭、鸡🐔、虫🐛等），每只独立加+1番。动物牌越多，番数越高，无上限叠加。',
    tiles: [
      grp([text('🐱')], '动物1 (+1番)'),
      grp([text('🐭')], '动物2 (+1番)'),
      grp([text('🐔')], '动物3 (+1番)'),
      grp([text('🐛')], '动物3 (+1番)'),
    ],
    note: '每只动物牌各+1番，持有越多越有利，无上限。',
  },
  {
    key: 'huapai',
    title: '花牌加番',
    score: '+1 番/张',
    badge: 'gold',
    rule: '每持有一张花牌（梅兰菊竹春夏秋冬，共8张），每张加+1番。若集齐全套8张花牌则共加+8番，极为丰厚。',
    tiles: [
      grp([text('梅')], '梅'),
      grp([text('兰')], '兰'),
      grp([text('菊')], '菊'),
      grp([text('竹')], '竹'),
      grp([text('春')], '春'),
      grp([text('夏')], '夏'),
      grp([text('秋')], '秋'),
      grp([text('冬')], '冬'),
    ],
    note: '每张花牌+1番；全8张合计+8番，非常可观。',
  },
  {
    key: 'rouyu',
    title: '肉油加番',
    score: '+1 番/张',
    badge: 'gold',
    rule: '每持有一张肉油牌，额外加+1番。性质与花牌相同，两类加成牌可同时叠加计算。',
    tiles: [grp([text('')], '肉油牌')],
    note: '每张肉油牌+1番，与花牌、动物牌均可叠加。',
  },
  {
    key: 'zhongfabai',
    title: '中发白加番',
    score: '+1 番/刻',
    badge: 'gold',
    rule: '持有红中、青发、白板的刻子，各加+1番。三组齐全则+3番。若达成小三元或大三元，则改为按三元特殊规则计算，不再另外叠加。',
    tiles: [
      grp([zhong(), zhong(), zhong()], '红中 刻子 (+1)'),
      grp([fa(), fa(), fa()], '青发 刻子 (+1)'),
      grp([bai(), bai(), bai()], '白板 刻子 (+1)'),
    ],
    note: '中发白各一刻+1番，合计最多+3番（三元另计）。',
  },
  {
    key: 'fengpai',
    title: '风牌加番',
    score: '+1番（双风×2）',
    badge: 'gold',
    rule: '东南西北风牌刻子各加+1番。若该风牌恰好是本局的圈风或门风（双风位），则该刻子加番乘以2，计+2番。',
    tiles: [grp([dong(), dong(), dong()], '普通风 (+1番)'), grp([nan(), nan(), nan()], '双风位 (+2番)')],
    note: '普通风牌刻子+1；若同时是圈风或门风则+2番（双风位）。',
  },
  {
    key: 'zimo',
    title: '自摸',
    score: '+2 番',
    badge: 'gold',
    rule: '自己从牌堆摸到胡牌的那张牌，无需他人打出，称为自摸胡。自摸时三家玩家各自独立支付胡家的全部番数，同时加收+2番奖励。',
    tiles: [grp([wan(7)], '自己摸到！'), 'plus', grp([wan(5), wan(6)], '手牌（听7万）')],
    note: '自摸三家各付，无点炮；胡牌番数基础上额外+2番。',
  },
  {
    key: 'xiaosanyuan',
    title: '小三元',
    score: '15 番',
    badge: 'red',
    rule: '持有中、发、白三元牌中的两组刻子，加一组三元牌对子作将牌，三元牌占据两刻一将。此时中发白刻子不另外单独加番，以小三元15番整体计算。',
    tiles: [
      grp([zhong(), zhong(), zhong()], '中 刻子'),
      grp([fa(), fa(), fa()], '发 刻子'),
      grp([bai(), bai()], '白 将（对子）'),
      grp([wan(3), wan(4), wan(5)], '顺子'),
    ],
    note: '两刻一将（三元牌）= 小三元；中发白不另外加番。',
  },
  {
    key: 'xiaosixin',
    title: '小四喜',
    score: '35 番',
    badge: 'red',
    rule: '东南西北四风中，三组为刻子，一组为将牌对子，四风占据三刻一将。风牌不另外叠加加番，以小四喜25番整体计算。',
    tiles: [
      grp([dong(), dong(), dong()], '东 刻'),
      grp([nan(), nan(), nan()], '南 刻'),
      grp([xi(), xi(), xi()], '西 刻'),
      grp([bei(), bei()], '北 将'),
      grp([wan(9), wan(9)], '任何牌'),
    ],
    note: '三风刻一风将 = 小四喜；风牌不另外叠加加番。',
  },
  {
    key: 'dasanyuan',
    title: '大三元',
    score: '20 番',
    badge: 'red',
    rule: '中、发、白三组全部为刻子，三元牌全部齐全且均成刻。将牌为其他牌的对子。此时中发白三刻不另外单独+3番，以大三元20番整体计算。',
    tiles: [
      grp([zhong(), zhong(), zhong()], '中 刻'),
      grp([fa(), fa(), fa()], '发 刻'),
      grp([bai(), bai(), bai()], '白 刻'),
      grp([wan(5), wan(5)], '将'),
    ],
    note: '中发白三组全刻 = 大三元；三元牌不另外加番。',
  },
  {
    key: 'dasixin',
    title: '大四喜',
    score: '50 番',
    badge: 'red',
    rule: '东南西北四风全部为刻子，将牌为任意其他对子。四风齐全且均成刻，是全场最高番型之一，极为罕见。风牌不另外叠加加番，以大四喜40番整体计算。',
    tiles: [
      grp([dong(), dong(), dong()], '东 刻'),
      grp([nan(), nan(), nan()], '南 刻'),
      grp([xi(), xi(), xi()], '西 刻'),
      grp([bei(), bei(), bei()], '北 刻'),
      grp([wan(9), wan(9)], '将'),
    ],
    note: '四风全刻 = 大四喜 40番；极为稀有，风牌不另外加番。',
  },
  {
    key: 'banqing',
    title: '半清',
    score: '6 番',
    badge: 'gold',
    rule: '手牌只包含单一花色（万、条或桐）加上字牌（风牌或三元牌），没有混入第二种数字花色。比清一色少了「纯净」的条件，因为混入了字牌。',
    tiles: [
      grp([wan(2), wan(3), wan(4)], '万顺'),
      grp([wan(5), wan(5), wan(5)], '万刻'),
      grp([wan(7), wan(8), wan(9)], '万顺'),
      grp([dong(), dong(), dong()], '字牌刻'),
      grp([wan(1), wan(1)], '将'),
    ],
    note: '单一数字花色+字牌，无其他花色混入 = 半清。',
  },
  {
    key: 'qingyise',
    title: '清一色',
    score: '12 番',
    badge: 'red',
    rule: '手牌14张完全由同一种数字花色组成（全万、全条或全桐），完全不含字牌（风牌、三元牌）。是纯粹单一花色的高番型。',
    tiles: [
      grp([tong(1), tong(2), tong(3)], '桐顺'),
      grp([tong(4), tong(5), tong(6)], '桐顺'),
      grp([tong(7), tong(8), tong(9)], '桐顺'),
      grp([tong(3), tong(4), tong(5)], '桐顺'),
      grp([tong(5), tong(5)], '将'),
    ],
    note: '全14张同一数字花色，零字牌 = 清一色。',
  },
  {
    key: 'qingyaojiu',
    title: '清幺九',
    score: '15 番',
    badge: 'red',
    rule: '手牌全部由幺九牌（1和9）组成，且全部为同一花色，每组均为刻子或将牌对子。既是清一色（单一花色），每张也都是幺九牌。',
    tiles: [
      grp([wan(1), wan(1), wan(1)], '一万刻'),
      grp([wan(9), wan(9), wan(9)], '九万刻'),
      grp([tong(1), tong(1), tong(1)], '一桐刻'),
      grp([tong(9), tong(9), tong(9)], '九桐刻'),
      grp([tiao(1), tiao(1)], '将'),
    ],
    note: '全同花色幺九牌（只有1和9），无字牌 = 清幺九。',
  },
  {
    key: 'hunyaojiu',
    title: '混幺九',
    score: '10 番',
    badge: 'red',
    rule: '手牌全部由幺九牌（1和9）和字牌（风牌、三元牌）组成，每组均为刻子。花色可以混合，但每一张牌必须是幺九或字牌，不可有2-8的中间数字牌。',
    tiles: [
      grp([wan(1), wan(1), wan(1)], '一万刻'),
      grp([tiao(9), tiao(9), tiao(9)], '九条刻'),
      grp([tong(9), tong(9), tong(9)], '九桐刻'),
      grp([dong(), dong(), dong()], '东刻'),
      grp([zhong(), zhong()], '将'),
    ],
    note: '幺九牌+字牌（无2-8数字牌），花色可混 = 混幺九。',
  },
  {
    key: 'ziyise',
    title: '字一色',
    score: '20 番',
    badge: 'red',
    rule: '手牌14张全部由字牌组成（东南西北中发白，共7种），完全没有任何数字花色牌（万条桐）。每组均为字牌刻子，将牌也是字牌对子。极难达成。',
    tiles: [
      grp([dong(), dong(), dong()], '东刻'),
      grp([nan(), nan(), nan()], '南刻'),
      grp([zhong(), zhong(), zhong()], '中刻'),
      grp([fa(), fa(), fa()], '发刻'),
      grp([bai(), bai()], '将'),
    ],
    note: '全14张字牌，零数字花色牌 = 字一色，极稀有。',
  },
];

const DATA_BY_KEY = new Map(DATA.map((d) => [d.key, d]));

@Component({
  selector: 'app-mahjong-rules',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './mahjong-rules.html',
  styleUrl: './mahjong-rules.css',
})
export class MahjongRules {
  readonly huPai: TableRow[] = [
    { key: 'pihu', name: '屁胡 / 该胡', value: 1 },
    { key: 'pinghu', name: '平胡', value: 3 },
    { key: 'pengpenghu', name: '碰碰胡', value: 5 },
    { key: 'shisanyao', name: '十三幺', value: 30 },
    { key: 'shisiyao', name: '十四幺', value: 50 },
  ];

  readonly extraFees: TableRow[] = [
    { key: 'dianpao', name: '点炮', value: 3 },
    { key: 'animal_open', name: '动物光明正大结婚', value: 1 },
    { key: 'animal_secret', name: '动物偷偷结婚', value: 2 },
    { key: 'minggang', name: '明杠', value: 1 },
    { key: 'angang', name: '暗杠', value: 2 },
    { key: 'chou_hua', name: '筹一花色', value: 1 },
    { key: 'chou_rou', name: '筹一肉油', value: 1 },
    { key: 'sirentou', name: '四人头', value: 20 },
  ];

  readonly stackable: TableRow[] = [
    { key: 'zhuangjia', name: '庄家', value: 1 },
    { key: 'animal', name: '动物 (以单位)', value: 1 },
    { key: 'huapai', name: '花牌 (以单位)', value: 1 },
    { key: 'rouyu', name: '肉油 (以单位)', value: 1 },
    { key: 'zhongfabai', name: '中发白 (以刻子)', value: 1 },
    { key: 'fengpai', name: '风牌 (以刻子，双风位乘二)', value: 1 },
    { key: 'zimo', name: '自摸', value: 2 },
    { key: 'xiaosanyuan', name: '小三元 (中发白不可另外加番)', value: 15 },
    { key: 'xiaosixin', name: '小四喜 (风牌不可另外加番)', value: 35 },
    { key: 'dasanyuan', name: '大三元 (中发白不可另外加番)', value: 20 },
    { key: 'dasixin', name: '大四喜 (风牌不可另外加番)', value: 50 },
    { key: 'banqing', name: '半清', value: 6 },
    { key: 'qingyise', name: '清一色', value: 12 },
    { key: 'qingyaojiu', name: '清幺九', value: 15 },
    { key: 'hunyaojiu', name: '混幺九', value: 10 },
    { key: 'ziyise', name: '字一色', value: 20 },
  ];

  readonly active = signal<RuleEntry | null>(null);

  show(key: string): void {
    const d = DATA_BY_KEY.get(key);
    if (d) this.active.set(d);
  }

  close(): void {
    this.active.set(null);
  }

  isGroup(item: TileGroup | 'plus'): item is TileGroup {
    return item !== 'plus';
  }
}
